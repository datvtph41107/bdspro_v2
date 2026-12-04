import { routePublic } from '~/config/routes.config.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { mfaLoginChallenge } from '../core/security/mfa-login.js';
import { staleOperation } from './useAction.js';
import { captureVerificationRequest } from './verification-request.js';

// Both password and Google login feed the same primary authentication result.
// MFA proof is transient UI state, not a resumable session or storage record.
export function usePrimaryLogin({
  page, pageRef, routeRevision, revisionRef, selectedRef, email, staySignedIn, busy, now, perform,
  onSession, onMFARequired, onExpired, onInvalidProof,
}) {
  const [proof, setProof] = useState(null);
  const revision = useRef(0);
  useLayoutEffect(() => () => { revision.current++; }, []);

  function clear() {
    revision.current++;
    setProof(null);
  }

  function capture(origin) {
    return captureVerificationRequest({revision,revisionRef,pageRef,selectedRef,page:origin}).current;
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
    setProof(pending);
  }

  useEffect(() => {
    if (page !== routePublic.mfaLogin.id || busy || !proof || now < proof.deadline) return;
    // An effect scheduled for an older MFA screen cannot restart a newer route.
    if (pageRef.current !== page || revisionRef.current !== routeRevision) return;
    onExpired();
  }, [page, routeRevision, busy, proof, now]);

  function signIn(password) {
    const current = capture(routePublic.signIn.id);
    return perform(async () => {
      const { submitLogin } = await import('../app/actions/auth-actions.js');
      if (!current()) return staleOperation;
      const { data, browserToken } = await submitLogin({ email, password, staySignedIn });
      return accept(data, browserToken, current);
    }, undefined, { isCurrent: current });
  }

  function verifyFactor(input) {
    const current = capture(routePublic.mfaLogin.id);
    return perform(async () => {
      let data;
      try {
        const { submitMFA } = await import('../app/actions/auth-actions.js');
        if (!current()) return staleOperation;
        data = await submitMFA(proof, input, current);
      } catch (error) {
        if (!current()) return staleOperation;
        if (error.message === 'invalid_or_expired_mfa_proof') onInvalidProof();
        throw error;
      }
      if (!data) return staleOperation;
      // Backend has consumed this proof. Do not permit another submission
      // even if session confirmation subsequently fails.
      if (current()) setProof(null);
      return onSession(data, current);
    }, undefined, { isCurrent: current });
  }

  return { proof, clear, accept, signIn, verifyFactor };
}
