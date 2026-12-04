import { routePublic } from '~/config/routes.config.js';
import { useEffect, useRef, useState } from 'react';
import { captureVerificationRevision } from './verification-request.js';
import { staleOperation } from './useAction.js';
import { message,requestErrorMessage } from '../core/i18n/index.js';

// Own the transient password recovery proof and its read/mutation lifecycle.
// The caller owns navigation, session reconciliation and the exclusive action.
export function usePasswordRecovery({
  initialLink, page, pageRef, routeRevision, revisionRef, email, perform, cooldown,
  onSent, onNotice, onFailure, onReset,
}) {
  const [proof, setProof] = useState(initialLink || null);
  const [validation, setValidation] = useState(initialLink ? 'loading' : 'invalid');
  const [attempt, setAttempt] = useState(0);
  const revision = useRef(0);
  useEffect(() => () => { revision.current++; }, []);

  function clear() {
    revision.current++;
    setProof(null);
    setValidation('invalid');
  }

  function retry() {
    if (!proof || pageRef.current !== routePublic.resetPassword.id) return;
    revision.current++;
    onFailure('');
    setValidation('loading');
    setAttempt(value => value + 1);
  }

  useEffect(() => {
    if (page !== routePublic.resetPassword.id || !proof?.token) return;
    const controller = new AbortController();
    const currentRevision = captureVerificationRevision({ revision, revisionRef });
    const current = () => !controller.signal.aborted && currentRevision() && pageRef.current === routePublic.resetPassword.id;
    setValidation('loading');
    async function validate() {
      try {
        const { authService } = await import('../services/authService.js');
        if (!current()) return;
        await authService.validateResetLink(
          { email: proof.email, resetToken: proof.token },
          { signal: controller.signal },
        );
        if (current()) setValidation('valid');
      } catch (error) {
        if (!current()) return;
        setValidation(error.status === 400 ? 'invalid' : 'unavailable');
        onFailure(requestErrorMessage(error));
      }
    }
    void validate();
    return () => controller.abort();
  }, [page, proof, attempt, routeRevision]);

  function send(origin, address) {
    return perform(async () => {
      const currentRevision = captureVerificationRevision({ revision, revisionRef });
      const current = () => currentRevision() && pageRef.current === origin;
      try {
        const { authService } = await import('../services/authService.js');
        if (!current()) return staleOperation;
        const result = await authService.forgotLink({ email: address });
        if (!current()) return staleOperation;
        cooldown(result.retryAfter);
        if (origin === routePublic.forgotPassword.id) onSent(address);
        else onNotice(message('auth.RecoverySent.if_the_account_exists_a'));
      } catch (error) {
        if (current()) throw error;
        return staleOperation;
      }
    });
  }

  function request(event) {
    event.preventDefault();
    return send(routePublic.forgotPassword.id, email.trim().toLowerCase());
  }

  function resend() {
    return send(routePublic.recoverySent.id, email);
  }

  function reset(password) {
    return perform(async () => {
      if (!proof?.token || validation !== 'valid') return;
      const currentRevision = captureVerificationRevision({ revision, revisionRef });
      const current = () => currentRevision() && pageRef.current === routePublic.resetPassword.id;
      try {
        const { submitPasswordReset } = await import('../app/actions/auth-actions.js');
        if (!current()) return staleOperation;
        await submitPasswordReset({ email: proof.email, resetToken: proof.token, password });
        // The server consumed the proof. Never offer another submission if
        // subsequent local session reconciliation fails.
        if (current()) {
          setProof(null);
          setValidation('invalid');
        }
        await onReset(proof.email, current);
      } catch (error) {
        if (current()) throw error;
        return staleOperation;
      }
    }, 'reset-password');
  }

  return { validation, retry, clear, request, resend, reset };
}
