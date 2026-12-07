import { useLayoutEffect, useRef, useState } from 'react';
import { useStore } from 'react-redux';
import { routePublic } from '../config/routes.config.ts';
import { selectCooldown } from '../redux/slices/authentication.slice.ts';
import { captureVerificationRequest } from './verification-request.js';
import { staleOperation } from './useAction.ts';
import { decodeRegistrationDelivery } from '../schemas/auth.schema.ts';
import { pendingRegistration, savePendingRegistration } from '../core/security/registrationProof.ts';
import { isValidFactorCode } from '../core/security/mfaFactor.ts';
import { message } from '../core/i18n/index.js';

// One registration attempt. Proofs stay within the existing browser-proof policy.
// The feature owns registration stages; the caller owns the exclusive action/error boundary.
export function useRegistration({ initialToken, pageRef, routeRevision, revisionRef, selectedRef, restoreRevision, cooldown, perform, onVerified, onNotice }) {
  const [stage, setStage] = useState(/** @type {'form' | 'code' | 'verified'} */ ('form'));
  const stageRef = useRef(/** @type {'form' | 'code' | 'verified'} */ ('form'));
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState(null);
  const activeChallenge = useRef(null);
  const linkToken = useRef(initialToken || '');
  const revision = useRef(0);
  const store = useStore();
  useLayoutEffect(() => () => { revision.current++; }, []);

  /** @param {'form' | 'code' | 'verified'} next */
  function transition(next) {
    stageRef.current = next;
    setStage(next);
  }

  function canRegister() { return stageRef.current === 'form'; }

  function capture(page, expected) {
    const { current } = captureVerificationRequest({ revision, revisionRef, pageRef, selectedRef, page, routeRevision, restoreRevision });
    return () => stageRef.current === expected && revisionRef.current === routeRevision && current();
  }

  function clear() {
    revision.current++;
    transition('form');
    setCode('');
    activeChallenge.current = null;
    setChallenge(null);
    linkToken.current = '';
  }

  function applyTiming(data, pending) {
    const next = {
      email: pending.email,
      browserToken: pending.browserToken,
      expiresAt: data.expiresAt,
      until: data.until,
    };
    savePendingRegistration(next);
    activeChallenge.current = next;
    setChallenge(next);
    cooldown(data.retryAfter);
  }

  function proof() {
    if (!challenge || activeChallenge.current !== challenge) throw new Error('invalid_challenge');
    return { email: challenge.email, browserToken: challenge.browserToken };
  }

  function begin(data, address) {
    revision.current++;
    applyTiming(data, { email: address, browserToken: data.browserToken });
    setCode('');
    transition('code');
    if(data.status==='verification_required')onNotice(message('feedback.registration.deliveryRequested'));
  }

  function finish(address) {
    revision.current++;
    transition('verified');
    activeChallenge.current = null;
    setChallenge(null);
    setCode('');
    linkToken.current = '';
    onVerified(address);
    onNotice(message('feedback.registration.verified'));
  }

  function submitCode() {
    if (!challenge || activeChallenge.current !== challenge || !isValidFactorCode('totp', code)) return;
    const current = capture(routePublic.signUp.id, 'code');
    const ready = () => current() && activeChallenge.current === challenge && Date.now() < challenge.expiresAt;
    const payload = { ...proof(), code };
    return perform(async () => {
      try {
        const { authService } = await import('../services/authService.ts');
        if (!ready()) return staleOperation;
        await authService.verifyRegistration(payload);
        if (!current()) return staleOperation;
        finish(payload.email);
      } catch (error) {
        if (current()) throw error;
        return staleOperation;
      }
    }, undefined, { isCurrent: ready });
  }

  function check() {
    const current = capture(routePublic.signUp.id, 'code');
    const ready = () => current() && Boolean(challenge) && activeChallenge.current === challenge;
    return perform(async () => {
      if (!ready()) return staleOperation;
      const payload = proof();
      try {
        const { authService } = await import('../services/authService.ts');
        if (!ready()) return staleOperation;
        const result = await authService.registrationStatus(payload);
        if (!current()) return staleOperation;
        if (result.status === 'account_verified') finish(payload.email);
        else {
          applyTiming(result, challenge);
          onNotice(message(result.status === 'verification_expired'
            ? 'feedback.registration.verificationExpired'
            : 'feedback.registration.notVerified'));
        }
      } catch (error) {
        if (current()) throw error;
        return staleOperation;
      }
    }, undefined, { isCurrent: ready });
  }

  function verifyLink(email) {
    const current = capture(routePublic.registrationLink.id, 'form');
    const token = linkToken.current;
    const ready = () => current() && linkToken.current === token;
    return perform(async () => {
      const pending = pendingRegistration(email);
      if (!pending || !token) throw new Error('invalid_or_expired_verification_link');
      const payload = { email: pending.email, browserToken: pending.browserToken };
      try {
        const { authService } = await import('../services/authService.ts');
        if (!ready()) return staleOperation;
        // A completed attempt may show success; it never issues a session.
        const status = await authService.registrationStatus(payload);
        if (!ready()) return staleOperation;
        if (status.status !== 'account_verified') {
          await authService.verifyRegistrationLink({ ...payload, linkToken: token });
        }
        if (!current()) return staleOperation;
        finish(pending.email);
      } catch (error) {
        if (current()) throw error;
        return staleOperation;
      }
    }, undefined, { isCurrent: ready });
  }

  function resend() {
    if (!challenge || activeChallenge.current !== challenge) return;
    const current = capture(routePublic.signUp.id, 'code');
    const ready = () => {
      const now = Date.now();
      return current() && activeChallenge.current === challenge && now < challenge.until && now >= selectCooldown(store.getState());
    };
    const payload = proof();
    return perform(async () => {
      try {
        const { authService } = await import('../services/authService.ts');
        if (!ready()) return staleOperation;
        const result = await authService.resendRegistration(payload);
        if (!current()) return staleOperation;
        applyTiming(result, challenge);
        setCode('');
        onNotice(message('feedback.registration.codeResent'));
      } catch (error) {
        if (!current()) return staleOperation;
        if (error.status === 503) setCode('');
        if (error.status === 503 && error.body?.status === 'delivery_failed') {
          applyTiming(decodeRegistrationDelivery(error.body, ['delivery_failed']), challenge);
        } else if ((error.status === 429 || error.status === 503) && !error.retryAfter) {
          // Valid Retry-After headers are handled once by operation feedback.
          cooldown(60);
        }
        throw error;
      }
    }, undefined, { isCurrent: ready });
  }

  return { stage, canRegister, code, setCode, challenge, clear, begin, submitCode, check, verifyLink, resend };
}
