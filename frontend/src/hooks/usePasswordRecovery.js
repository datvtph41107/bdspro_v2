import { routePublic } from '~/config/routes.config.ts';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useStore } from 'react-redux';
import { selectCooldown } from '../redux/slices/authentication.slice.ts';
import { captureVerificationRequest } from './verification-request.js';
import { staleOperation } from './useAction.ts';
import { message,requestErrorMessage } from '../core/i18n/index.js';

// Own the transient password recovery proof and its read/mutation lifecycle.
// The caller owns navigation, session reconciliation and the exclusive action.
export function usePasswordRecovery({
  initialLink, page, pageRef, routeRevision, revisionRef, selectedRef, restoreRevision, email, perform, cooldown,
  onSent, onNotice, onFailure, onReset,
}) {
  const [proof, setProof] = useState(initialLink || null);
  // The acknowledgement is a local feature stage, not a new route or proof.
  const [sent, setSent] = useState(null);
  const sentRef = useRef(null);
  const sentAddress = page === routePublic.forgotPassword.id && sent?.routeRevision === routeRevision ? sent.address : null;
  // Validation is a receipt for this proof and route visit, not a reusable
  // boolean. A new attempt must not inherit an earlier successful receipt.
  const [receipt, setReceipt] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const revision = useRef(0);
  const consumed = useRef(false);
  const store = useStore();
  useLayoutEffect(() => () => { revision.current++; }, []);
  const hasProof = Boolean(proof?.email && proof?.token);
  const matchingReceipt = receipt?.proof === proof && receipt.attempt === attempt &&
    receipt.routeRevision === routeRevision && receipt.restoreRevision === restoreRevision ? receipt : null;
  const validation = !hasProof ? 'invalid' : matchingReceipt?.status ?? 'loading';

  function clear() {
    revision.current++;
    sentRef.current = null;
    setSent(null);
    setProof(null);
    setReceipt(null);
  }

  function retry() {
    if (!hasProof || pageRef.current !== routePublic.resetPassword.id ||
        revisionRef.current !== routeRevision || selectedRef.restoreRevision !== restoreRevision) return;
    revision.current++;
    onFailure('');
    setReceipt(null);
    setAttempt(value => value + 1);
  }

  useEffect(() => {
    if (page !== routePublic.resetPassword.id || !hasProof) return;
    const controller = new AbortController();
    const scope = captureVerificationRequest({ revision, revisionRef, pageRef, selectedRef, page: routePublic.resetPassword.id, routeRevision, restoreRevision });
    const current = () => !controller.signal.aborted && scope.current();
    setReceipt(null);
    function settle(status) {
      if (current()) setReceipt({ proof, attempt, routeRevision, restoreRevision, status, current });
    }
    async function validate() {
      try {
        const { authService } = await import('../services/authService.ts');
        if (!current()) return;
        await authService.validateResetLink(
          { email: proof.email, resetToken: proof.token },
          { signal: controller.signal },
        );
        settle('valid');
      } catch (error) {
        if (!current()) return;
        settle(error?.status === 400 && error?.code === 'invalid_or_expired_reset_token'
          ? 'invalid' : 'unavailable');
        onFailure(requestErrorMessage(error));
      }
    }
    void validate();
    return () => controller.abort();
  }, [page, proof, hasProof, attempt, routeRevision, restoreRevision]);

  function send(address, expected) {
    const scope = captureVerificationRequest({ revision, revisionRef, pageRef, selectedRef,
      page: routePublic.forgotPassword.id, routeRevision, restoreRevision });
    const current = () => scope.current() &&
      (sentRef.current?.routeRevision === routeRevision ? sentRef.current : null) === expected;
    const ready = () => current() && (!expected || Date.now() >= selectCooldown(store.getState()));
    return perform(async () => {
      try {
        const { authService } = await import('../services/authService.ts');
        if (!ready()) return staleOperation;
        const result = await authService.forgotLink({ email: address });
        if (!current()) return staleOperation;
        cooldown(result.retryAfter);
        if (!expected) {
          const next = { address, routeRevision };
          // Synchronous stage change retires the submitting form's callbacks.
          sentRef.current = next;
          setSent(next);
          onSent(address);
        } else onNotice(message('auth.RecoverySent.if_the_account_exists_a'));
      } catch (error) {
        if (current()) throw error;
        return staleOperation;
      }
    }, undefined, { isCurrent: ready });
  }

  function request(event) {
    event.preventDefault();
    if (sentAddress !== null) return;
    return send(email.trim().toLowerCase(), null);
  }

  function resend() {
    if (!sentAddress || sentRef.current !== sent) return;
    return send(sentAddress, sent);
  }

  function reset(password) {
    if (consumed.current || !hasProof || validation !== 'valid' || !matchingReceipt?.current()) return;
    const { current } = captureVerificationRequest({ revision, revisionRef, pageRef, selectedRef, page: routePublic.resetPassword.id, routeRevision, restoreRevision });
    const ready = () => !consumed.current && current() && matchingReceipt.current();
    return perform(async () => {
      try {
        const { submitPasswordReset } = await import('../app/actions/authActions.ts');
        if (!ready()) return staleOperation;
        await submitPasswordReset({ email: proof.email, resetToken: proof.token, password });
        consumed.current = true;
        // The server consumed the proof. Never offer another submission if
        // subsequent local session reconciliation fails.
        if (current()) {
          setProof(null);
          setReceipt(null);
        }
        await onReset(proof.email, current);
      } catch (error) {
        if (current()) throw error;
        return staleOperation;
      }
    }, 'reset-password', { isCurrent: ready });
  }

  return { sentAddress, validation, retry, clear, request, resend, reset };
}
