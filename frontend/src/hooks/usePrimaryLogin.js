import { routePublic } from '~/config/routes.config.ts';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { mfaLoginChallenge } from '../core/security/mfaLogin.ts';
import { staleOperation } from './useAction.ts';
import { captureVerificationRequest } from './verification-request.js';

// Both password and Google login feed the same primary authentication result.
// MFA proof is transient UI state, not a resumable session or storage record.
export function usePrimaryLogin({
  page, pageRef, routeRevision, revisionRef, selectedRef, restoreRevision, email, staySignedIn, busy, now, perform,
  onSession, onMFARequired, onExpired, onInvalidProof,
}) {
  const [proof, setProof] = useState(null);
  const activeProof = useRef(null);
  const revision = useRef(0);
  useLayoutEffect(() => () => { revision.current++; activeProof.current = null; }, []);

  function clear() {
    revision.current++;
    activeProof.current = null;
    setProof(null);
  }

  function capture(origin) {
    return captureVerificationRequest({revision,revisionRef,pageRef,selectedRef,page:origin, routeRevision, restoreRevision }).current;
  }

  async function accept(data, browserToken, current = () => true) {
    const pending = mfaLoginChallenge(data, browserToken);
    if (!pending) {
      // The coordinator records server-issued session candidates even when
      // the originating screen is obsolete, but cannot select them then.
      return onSession(data, current);
    }
    if (!current()) return staleOperation;
    onMFARequired();
    activeProof.current = pending;
    setProof(pending);
  }

  useEffect(() => {
    if (page !== routePublic.mfaLogin.id || busy || !proof || now < proof.deadline) return;
    // An effect scheduled for an older MFA screen cannot restart a newer route.
    if (pageRef.current !== page || revisionRef.current !== routeRevision ||
        selectedRef.restoreRevision !== restoreRevision || activeProof.current !== proof) return;
    onExpired();
  }, [page, routeRevision, restoreRevision, busy, proof, now]);

  function signIn(password) {
    const current = capture(routePublic.signIn.id);
    return perform(async () => {
      const { submitLogin } = await import('../app/actions/authActions.ts');
      if (!current()) return staleOperation;
      const { data, browserToken } = await submitLogin({ email, password, staySignedIn });
      return accept(data, browserToken, current);
    }, undefined, { isCurrent: current });
  }

  function verifyFactor(input) {
    const current = capture(routePublic.mfaLogin.id);
    const ready = () => current() && Boolean(proof) && activeProof.current === proof;
    return perform(async () => {
      let data;
      try {
        const { submitMFA } = await import('../app/actions/authActions.ts');
        if (!ready()) return staleOperation;
        data = await submitMFA(proof, input, ready);
      } catch (error) {
        if (!current()) return staleOperation;
        if (error.message === 'invalid_or_expired_mfa_proof') onInvalidProof();
        throw error;
      }
      if (!data) return staleOperation;
      // Backend has consumed this proof. Do not permit another submission
      // even if session confirmation subsequently fails.
      if (activeProof.current === proof) {
        activeProof.current = null;
        if (current()) setProof(null);
      }
      return onSession(data, current);
    }, undefined, { isCurrent: ready });
  }

  return { proof, clear, accept, signIn, verifyFactor };
}
