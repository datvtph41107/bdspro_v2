import { useEffect, useRef, useState } from 'react';
import { decodeRegistrationDelivery } from '../services/contracts/auth.contract.js';
import { pendingRegistration, savePendingRegistration } from '../core/security/registration-proof.js';
import { isValidFactorCode } from '../core/security/mfa-factor.js';
import { message } from '../core/i18n/index.js';

// One registration attempt. Proofs stay within the existing browser-proof policy.
// The caller owns navigation and the exclusive action/error boundary.
export function useRegistration({ initialToken, revisionRef, seconds, cooldown, perform, onBegin, onVerified, onNotice }) {
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState(null);
  const [linkToken, setLinkToken] = useState(initialToken || '');
  const revision = useRef(0);
  useEffect(() => () => { revision.current++; }, []);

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

  async function submitCode() {
    if(!challenge||Date.now()>=challenge.expiresAt||!isValidFactorCode('totp', code))return;
    const attempt = revision.current;
    const routeRevision = revisionRef.current;
    const current = () => revision.current === attempt && revisionRef.current === routeRevision;
    const payload = { ...proof(), code };
    try {
      const { authService } = await import('../services/authService.js');
      if (!current()) return;
      await authService.verifyRegistration(payload);
      if (current()) finish(payload.email);
    } catch (error) {
      if (current()) throw error;
    }
  }

  function check() {
    return perform(async () => {
      const attempt = revision.current;
      const routeRevision = revisionRef.current;
      const current = () => revision.current === attempt && revisionRef.current === routeRevision;
      const payload = proof();
      try {
        const { authService } = await import('../services/authService.js');
        if (!current()) return;
        const result = await authService.registrationStatus(payload);
        if (!current()) return;
        if (result.status === 'account_verified') finish(payload.email);
        else {
          applyTiming(result, challenge,['verification_required','verification_expired']);
          onNotice(message(result.status === 'verification_expired'
            ? 'feedback.registration.verificationExpired'
            : 'feedback.registration.notVerified'));
        }
      } catch (error) {
        if (current()) throw error;
      }
    });
  }

  function verifyLink(email) {
    return perform(async () => {
      const pending = pendingRegistration(email);
      if (!pending || !linkToken) throw new Error('invalid_or_expired_verification_link');
      const payload = { email: pending.email, browserToken: pending.browserToken };
      const attempt = revision.current;
      const routeRevision = revisionRef.current;
      const current = () => revision.current === attempt && revisionRef.current === routeRevision;
      try {
        const { authService } = await import('../services/authService.js');
        if (!current()) return;
        // A completed attempt may show success; it never issues a session.
        const status = await authService.registrationStatus(payload);
        if (!current()) return;
        if (status.status !== 'account_verified') {
          await authService.verifyRegistrationLink({ ...payload, linkToken });
        }
        if (current()) finish(pending.email);
      } catch (error) {
        if (current()) throw error;
      }
    });
  }

  function resend() {
    return perform(async () => {
      if (seconds > 0 || !challenge || Date.now()>=challenge.until) return;
      const attempt = revision.current;
      const routeRevision = revisionRef.current;
      const current = () => revision.current === attempt && revisionRef.current === routeRevision;
      const payload = proof();
      try {
        const { authService } = await import('../services/authService.js');
        if (!current()) return;
        const result = await authService.resendRegistration(payload);
        if (!current()) return;
        applyTiming(result, challenge,['verification_required']);
        setCode('');
        onNotice(message('feedback.registration.codeResent'));
      } catch (error) {
        if (!current()) return;
        if (error.status === 429 || error.status === 503) cooldown(error.retryAfter || 60);
        if (error.status === 503) {
          setCode('');
          if (error.body?.expiresAt && error.body?.resendUntil) applyTiming(error.body, challenge,['delivery_failed']);
        }
        throw error;
      }
    });
  }

  return { code, setCode, challenge, clear, begin, submitCode, check, verifyLink, resend };
}
