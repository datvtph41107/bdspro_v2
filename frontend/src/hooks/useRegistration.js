import { useState } from 'react';
import { authService } from '../services/authService.js';
import { decodeRegistrationTiming } from '../services/contracts/auth.contract.js';
import { pendingRegistration, savePendingRegistration } from '../core/security/registration-proof.js';
import { message } from '../core/i18n/index.js';

// One registration attempt. Proofs stay within the existing browser-proof policy.
// The caller owns navigation and the exclusive action/error boundary.
export function useRegistration({ initialToken, seconds, cooldown, perform, onBegin, onVerified, onNotice }) {
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState(null);
  const [linkToken, setLinkToken] = useState(initialToken || '');

  function clear() {
    setCode('');
    setChallenge(null);
    setLinkToken('');
  }

  function applyTiming(data, pending) {
    const timing = decodeRegistrationTiming(data);
    const next = { email: pending.email, browserToken: pending.browserToken, ...timing };
    savePendingRegistration(next);
    setChallenge(next);
    cooldown(Number.isFinite(data.retryAfter) ? Math.max(0, data.retryAfter) : 60);
  }

  function proof() {
    if (!challenge) throw new Error('invalid_challenge');
    return { email: challenge.email, browserToken: challenge.browserToken };
  }

  function begin(data, address) {
    if (typeof data?.browserToken !== 'string' || !data.browserToken) throw new Error('unexpected_response');
    applyTiming(data, { email: address, browserToken: data.browserToken });
    setCode('');
    onBegin();
    onNotice(message('feedback.registration.deliveryRequested'));
  }

  function finish(address) {
    setCode('');
    setLinkToken('');
    onVerified(address);
    onNotice(message('feedback.registration.verified'));
  }

  async function submitCode() {
    if(!challenge||Date.now()>=challenge.expiresAt||!/^[0-9]{6}$/.test(code))return;
    await authService.verifyRegistration({ ...proof(), code });
    finish(challenge.email);
  }

  function check() {
    return perform(async () => {
      const result = await authService.registrationStatus(proof());
      if (result.status === 'account_verified') finish(challenge.email);
      else {
        applyTiming(result, challenge);
        onNotice(message(result.status === 'verification_expired'
          ? 'feedback.registration.verificationExpired'
          : 'feedback.registration.notVerified'));
      }
    });
  }

  function verifyLink(email) {
    return perform(async () => {
      const pending = pendingRegistration(email);
      if (!pending || !linkToken) throw new Error('invalid_or_expired_verification_link');
      const payload = { email: pending.email, browserToken: pending.browserToken };
      // A completed attempt may show success; it never issues a session.
      const status = await authService.registrationStatus(payload);
      if (status.status !== 'account_verified') {
        await authService.verifyRegistrationLink({ ...payload, linkToken });
      }
      finish(pending.email);
    });
  }

  function resend() {
    return perform(async () => {
      if (seconds > 0 || !challenge) return;
      try {
        const result = await authService.resendRegistration(proof());
        applyTiming(result, challenge);
        setCode('');
        onNotice(message('feedback.registration.codeResent'));
      } catch (error) {
        if (error.status === 429 || error.status === 503) cooldown(error.retryAfter || 60);
        if (error.status === 503) {
          setCode('');
          if (error.body?.expiresAt && error.body?.resendUntil) applyTiming(error.body, challenge);
        }
        throw error;
      }
    });
  }

  return { code, setCode, challenge, clear, begin, submitCode, check, verifyLink, resend };
}
