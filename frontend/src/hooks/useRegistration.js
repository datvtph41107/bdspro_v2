import { useLayoutEffect, useRef, useState } from 'react';
import { useStore } from 'react-redux';
import { routePublic } from '../config/routes.config.js';
import { selectCooldown } from '../redux/slices/authentication.slice.ts';
import { captureVerificationRequest } from './verification-request.js';
import { staleOperation } from './useAction.js';
import { decodeRegistrationDelivery } from '../services/contracts/auth.contract.js';
import { pendingRegistration, savePendingRegistration } from '../core/security/registration-proof.js';
import { isValidFactorCode } from '../core/security/mfa-factor.js';
import { message } from '../core/i18n/index.js';

// One registration attempt. Proofs stay within the existing browser-proof policy.
// The caller owns navigation and the exclusive action/error boundary.
export function useRegistration({ initialToken, pageRef, routeRevision, revisionRef, selectedRef, cooldown, perform, onBegin, onVerified, onNotice }) {
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState(null);
  const [linkToken, setLinkToken] = useState(initialToken || '');
  const revision = useRef(0);
  const store = useStore();
  useLayoutEffect(() => () => { revision.current++; }, []);

  function capture(page) {
    const { current } = captureVerificationRequest({ revision, revisionRef, pageRef, selectedRef, page });
    return () => revisionRef.current === routeRevision && current();
  }

  function clear() {
    revision.current++;
    setCode('');
    setChallenge(null);
    setLinkToken('');
  }

  function applyTiming(data, pending, allowedStatuses) {
    const timing = decodeRegistrationDelivery(data,allowedStatuses);
    const next = { email: pending.email, browserToken: pending.browserToken, ...timing };
    savePendingRegistration(next);
    setChallenge(next);
    cooldown(data.retryAfter);
  }

  function proof() {
    if (!challenge) throw new Error('invalid_challenge');
    return { email: challenge.email, browserToken: challenge.browserToken };
  }

  function begin(data, address) {
    if (typeof data?.browserToken !== 'string' || !data.browserToken) throw new Error('unexpected_response');
    revision.current++;
    applyTiming(data, { email: address, browserToken: data.browserToken },['verification_required','delivery_failed']);
    setCode('');
    onBegin();
    if(data.status==='verification_required')onNotice(message('feedback.registration.deliveryRequested'));
  }

  function finish(address) {
    revision.current++;
    setChallenge(null);
    setCode('');
    setLinkToken('');
    onVerified(address);
    onNotice(message('feedback.registration.verified'));
  }

  function submitCode() {
    if (!challenge || !isValidFactorCode('totp', code)) return;
    const current = capture(routePublic.registrationCode.id);
    const ready = () => current() && Date.now() < challenge.expiresAt;
    const payload = { ...proof(), code };
    return perform(async () => {
      try {
        const { authService } = await import('../services/authService.js');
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
    const current = capture(routePublic.registrationCode.id);
    return perform(async () => {
      const payload = proof();
      try {
        const { authService } = await import('../services/authService.js');
        if (!current()) return staleOperation;
        const result = await authService.registrationStatus(payload);
        if (!current()) return staleOperation;
        if (result.status === 'account_verified') finish(payload.email);
        else {
          applyTiming(result, challenge,['verification_required','verification_expired']);
          onNotice(message(result.status === 'verification_expired'
            ? 'feedback.registration.verificationExpired'
            : 'feedback.registration.notVerified'));
        }
      } catch (error) {
        if (current()) throw error;
        return staleOperation;
      }
    }, undefined, { isCurrent: current });
  }

  function verifyLink(email) {
    const current = capture(routePublic.registrationLink.id);
    return perform(async () => {
      const pending = pendingRegistration(email);
      if (!pending || !linkToken) throw new Error('invalid_or_expired_verification_link');
      const payload = { email: pending.email, browserToken: pending.browserToken };
      try {
        const { authService } = await import('../services/authService.js');
        if (!current()) return staleOperation;
        // A completed attempt may show success; it never issues a session.
        const status = await authService.registrationStatus(payload);
        if (!current()) return staleOperation;
        if (status.status !== 'account_verified') {
          await authService.verifyRegistrationLink({ ...payload, linkToken });
        }
        if (!current()) return staleOperation;
        finish(pending.email);
      } catch (error) {
        if (current()) throw error;
        return staleOperation;
      }
    }, undefined, { isCurrent: current });
  }

  function resend() {
    if (!challenge) return;
    const current = capture(routePublic.registrationCode.id);
    const ready = () => {
      const now = Date.now();
      return current() && now < challenge.until && now >= selectCooldown(store.getState());
    };
    const payload = proof();
    return perform(async () => {
      try {
        const { authService } = await import('../services/authService.js');
        if (!ready()) return staleOperation;
        const result = await authService.resendRegistration(payload);
        if (!current()) return staleOperation;
        applyTiming(result, challenge,['verification_required']);
        setCode('');
        onNotice(message('feedback.registration.codeResent'));
      } catch (error) {
        if (!current()) return staleOperation;
        if (error.status === 503) setCode('');
        if (error.status === 503 && error.body?.status === 'delivery_failed') {
          applyTiming(error.body, challenge, ['delivery_failed']);
        } else if ((error.status === 429 || error.status === 503) && !error.retryAfter) {
          // Valid Retry-After headers are handled once by operation feedback.
          cooldown(60);
        }
        throw error;
      }
    }, undefined, { isCurrent: ready });
  }

  return { code, setCode, challenge, clear, begin, submitCode, check, verifyLink, resend };
}
