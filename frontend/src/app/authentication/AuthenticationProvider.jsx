import { routePublic, routePrivate } from '../../config/routes.config.js';
import React, { useEffect } from 'react';
import { useAuth, useSession, useFeedbackActions, useClock } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import { AuthenticationContext } from './context.js';
import { useVerification, useVerificationCleanup } from './verification.js';
import { useLocalClock } from '../../hooks/useCountdown.js';
import { errorMessage, requestErrorMessage } from '../../core/i18n/index.js';
import { staleOperation } from '../../hooks/useAction.js';
import { useRegistration } from '../../hooks/useRegistration.js';
import { usePrimaryLogin } from '../../hooks/usePrimaryLogin.js';
import { useGoogleConnection } from '../../hooks/useGoogleConnection.js';

export default function AuthenticationProvider({ children, startup }) {
  const auth = useAuth();
  const { page, pageRef, revision, revisionRef, navigate, commitRoute } = useNavigation();
  const { selectedRef } = useSession();
  const { choose, acceptSession, signInMethodChanged } = useSessionActions();
  const { email, setEmail, staySignedIn } = auth;
  const { busy, perform } = useOperation();
  const { setNotice, setFailure } = useFeedbackActions();
  const clock = useClock();
  const { cooldown } = clock;
  const { now, seconds } = useLocalClock(clock.until, [routePublic.mfaLogin.id,routePublic.registrationCode.id].includes(page));
  const { initialRegistrationLink, initialCallback } = startup;
  const { clear: clearProof } = useVerification();
  const registration = useRegistration({
    initialToken: initialRegistrationLink?.token, revisionRef,
    seconds, cooldown, perform,
    onBegin: () => {
      commitRoute(routePublic.registrationCode.id);
    },
    onVerified: address => {
      setEmail(address);
      commitRoute(routePublic.registrationVerified.id);
    },
    onNotice: setNotice,
  });

  useEffect(() => {
    if (initialRegistrationLink) void registration.verifyLink(email);
  }, []);

  const primaryLogin = usePrimaryLogin({
    page, pageRef, routeRevision: revision, revisionRef, selectedRef, email, staySignedIn, busy, now, perform,
    onSession: acceptSession,
    onMFARequired: () => { clearProof(); choose(null, routePublic.mfaLogin.id); },
    onExpired: () => {
      navigate(routePublic.signIn.id);
      setFailure(errorMessage('invalid_or_expired_mfa_proof'));
    },
    onInvalidProof: () => { navigate(routePublic.signIn.id); setFailure(errorMessage('invalid_or_expired_mfa_proof')); },
  });

  const google = useGoogleConnection({
    initialCallback, pageRef, revisionRef, selectedRef, staySignedIn, perform,
    onPrimaryLogin: primaryLogin.accept, onConnectionChanged: signInMethodChanged,
    onLinkFinished: () => commitRoute(routePrivate.account.id), onFailure: setFailure,
  });

  function register(input) {
    return perform(async () => {
      const routeRevision = revisionRef.current;
      const current = () => revisionRef.current === routeRevision && pageRef.current === routePublic.signUp.id;
      const address=email.trim().toLowerCase();
      try {
        const {submitRegistration}=await import('../actions/auth-actions.js');
        if(!current())return staleOperation;
        const data=await submitRegistration({...input,address});
        if (!current()) return staleOperation;
        registration.begin(data,address);
      } catch(error) {
        if (!current()) return staleOperation;
        if (error.status === 503 && error.body?.browserToken) {
          registration.begin(error.body, address);
          // The proof is usable on the new OTP screen; this feedback belongs there.
          setFailure(requestErrorMessage(error));
        }
        throw error;
      }
    }, 'register');
  }


  useVerificationCleanup(() => {
    primaryLogin.clear();
    registration.clear();
    google.clear();
  });

  const value = {
    signInWithPassword: primaryLogin.signIn,
    verifyFactor: primaryLogin.verifyFactor,
    mfaLogin: primaryLogin.proof,
    registration: {
      code: registration.code,
      setCode: registration.setCode,
      challenge: registration.challenge,
      submitCode: registration.submitCode,
      check: registration.check,
      verifyLink: registration.verifyLink,
      resend: registration.resend,
    },
    register,
    startGoogle: google.start,
    now,
    seconds,
  };

  return <AuthenticationContext.Provider value={value}>{children}</AuthenticationContext.Provider>;
}
