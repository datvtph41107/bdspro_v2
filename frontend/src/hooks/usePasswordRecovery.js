import { routePublic } from '~/config/routes.config.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useStore } from 'react-redux';
import { selectCooldown } from '../redux/slices/authentication.slice.js';
import { captureVerificationRequest } from './verification-request.js';
import { staleOperation } from './useAction.js';
import { message,requestErrorMessage } from '../core/i18n/index.js';

// Own the transient password recovery proof and its read/mutation lifecycle.
// The caller owns navigation, session reconciliation and the exclusive action.
export function usePasswordRecovery({
  initialLink, page, pageRef, routeRevision, revisionRef, selectedRef, email, perform, cooldown,
  onSent, onNotice, onFailure, onReset,
}) {
  const [proof, setProof] = useState(initialLink || null);
  const [validation, setValidation] = useState(initialLink ? 'loading' : 'invalid');
  const [attempt, setAttempt] = useState(0);
  const revision = useRef(0);
  const store = useStore();
  useLayoutEffect(() => () => { revision.current++; }, []);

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
    const scope = captureVerificationRequest({ revision, revisionRef, pageRef, selectedRef, page: routePublic.resetPassword.id });
    const current = () => !controller.signal.aborted && scope.current();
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
        setValidation(error.status === 400 && error.code === 'invalid_or_expired_reset_token'
          ? 'invalid' : 'unavailable');
        onFailure(requestErrorMessage(error));
      }
    }
    void validate();
    return () => controller.abort();
  }, [page, proof, attempt, routeRevision]);

  function send(origin, address) {
    const scope = captureVerificationRequest({ revision, revisionRef, pageRef, selectedRef, page: origin });
    const current = () => revisionRef.current === routeRevision && scope.current();
    const ready = () => current() && (origin !== routePublic.recoverySent.id ||
      Date.now() >= selectCooldown(store.getState()));
    return perform(async () => {
      try {
        const { authService } = await import('../services/authService.js');
        if (!ready()) return staleOperation;
        const result = await authService.forgotLink({ email: address });
        if (!current()) return staleOperation;
        cooldown(result.retryAfter);
        if (origin === routePublic.forgotPassword.id) onSent(address);
        else onNotice(message('auth.RecoverySent.if_the_account_exists_a'));
      } catch (error) {
        if (current()) throw error;
        return staleOperation;
      }
    }, undefined, { isCurrent: ready });
  }

  function request(event) {
    event.preventDefault();
    return send(routePublic.forgotPassword.id, email.trim().toLowerCase());
  }

  function resend() {
    return send(routePublic.recoverySent.id, email);
  }

  function reset(password) {
    if (!proof?.token || validation !== 'valid') return;
    const { current } = captureVerificationRequest({ revision, revisionRef, pageRef, selectedRef, page: routePublic.resetPassword.id });
    return perform(async () => {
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
    }, 'reset-password', { isCurrent: current });
  }

  return { validation, retry, clear, request, resend, reset };
}
