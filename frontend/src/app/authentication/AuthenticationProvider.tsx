import { routePublic, routePrivate } from '../../config/routes.config.ts';
import React, { useEffect } from 'react';
import { useAppSelector, useAuth, useSession, useFeedbackActions, useClock } from '~/redux/hooks.ts';
import { useNavigation } from '~/routes/navigation.context.ts';
import { selectRestoreRevision } from '~/redux/slices/session.slice.ts';
import { useSessionActions, useOperation } from '~/app/context.js';
import { AuthenticationContext } from './context.ts';
import type { AuthenticationProviderProps, AuthenticationValue } from './context.ts';
import { useVerification, useVerificationCleanup } from './verification.ts';
import { useLocalClock } from '../../hooks/useCountdown.js';
import { errorMessage, requestErrorMessage } from '../../core/i18n/index.js';
import { staleOperation } from '../../hooks/useAction.ts';
import { decodeRegistrationStart } from '../../schemas/auth.schema.ts';
import { ApiError } from '../../core/http/error.ts';
import { isObject } from '../../core/http/contract.ts';
import { useRegistration } from '../../hooks/useRegistration.js';
import { usePrimaryLogin } from '../../hooks/usePrimaryLogin.js';
import { useGoogleConnection } from '../../hooks/useGoogleConnection.js';

export default function AuthenticationProvider({ children, startup }: AuthenticationProviderProps) {
  const auth = useAuth();
  const { page, pageRef, revision, revisionRef, navigate, commitRoute } = useNavigation();
  const { selectedRef } = useSession();
  const restoreRevision = useAppSelector(selectRestoreRevision);
  const { acceptSession, signInMethodChanged } = useSessionActions();
  const { email, setEmail, staySignedIn } = auth;
  const { busy, perform } = useOperation();
  const { setNotice, setFailure } = useFeedbackActions();
  const clock = useClock();
  const { cooldown } = clock;
  const { initialRegistrationLink, initialCallback } = startup;
  const { clear: clearProof } = useVerification();
  const registration = useRegistration({
    initialToken: initialRegistrationLink?.token, pageRef, routeRevision: revision, revisionRef, selectedRef, restoreRevision,
    cooldown, perform,
    onVerified: setEmail,
    onNotice: setNotice,
  });

  const registrationPage = page === routePublic.signUp.id && registration.stage === 'code';
  const { now, seconds } = useLocalClock(
    registrationPage ? clock.until : 0,
    false,
    registrationPage ? registration.challenge?.until : 0,
  );

  useEffect(() => {
    if (initialRegistrationLink) void registration.verifyLink(email);
  }, []);

  const primaryLogin = usePrimaryLogin({
    page, pageRef, routeRevision: revision, revisionRef, selectedRef, restoreRevision, email, staySignedIn, busy, perform,
    onSession: acceptSession,
    onMFARequired: clearProof,
    onExpired: () => {
      navigate(page === routePrivate.switchAccount.id ? routePrivate.switchAccount.id : routePublic.signIn.id, {restart:true});
      setFailure(errorMessage('invalid_or_expired_mfa_proof'));
    },
    onInvalidProof: () => { navigate(page === routePrivate.switchAccount.id ? routePrivate.switchAccount.id : routePublic.signIn.id, {restart:true}); setFailure(errorMessage('invalid_or_expired_mfa_proof')); },
  });

  const google = useGoogleConnection({
    initialCallback, pageRef, routeRevision: revision, revisionRef, selectedRef, restoreRevision, staySignedIn, perform,
    onPrimaryLogin: primaryLogin.accept, onConnectionChanged: signInMethodChanged,
    onLinkFinished: () => commitRoute(routePrivate.account.id), onFailure: setFailure,
  });

  function register(input: Parameters<AuthenticationValue['register']>[0]) {
    const current = () => revisionRef.current === revision && selectedRef.restoreRevision === restoreRevision &&
      pageRef.current === routePublic.signUp.id && !selectedRef.current && registration.canRegister() && primaryLogin.canStart();
    const address = email.trim().toLowerCase();
    return perform(async () => {
      try {
        const {submitRegistration}=await import('../actions/authActions.ts');
        if(!current())return staleOperation;
        const data=await submitRegistration({...input,address});
        if (!current()) return staleOperation;
        registration.begin(data,address);
      } catch(error) {
        if (!current()) return staleOperation;
        if (error instanceof ApiError && error.status === 503 && isObject(error.body) &&
            error.body.status === 'delivery_failed' && error.body.browserToken) {
          registration.begin(decodeRegistrationStart(error.body, 'delivery_failed'), address);
          // The proof is usable on the new OTP screen; this feedback belongs there.
          setFailure(requestErrorMessage(error));
          if (error.retryAfter > 0) cooldown(error.retryAfter);
          return staleOperation;
        }
        throw error;
      }
    }, 'register', { isCurrent: current });
  }


  useVerificationCleanup(() => {
    primaryLogin.clear();
    registration.clear();
    google.clear();
  });

  const value: AuthenticationValue = {
    signInWithPassword: primaryLogin.signIn,
    verifyFactor: primaryLogin.verifyFactor,
    mfaLogin: primaryLogin.proof ? { deadline: primaryLogin.proof.deadline } : null,
    registration: {
      stage: registration.stage,
      code: registration.code,
      setCode: registration.setCode,
      challenge: registration.challenge ? {
        email: registration.challenge.email,
        expiresAt: registration.challenge.expiresAt,
        until: registration.challenge.until,
      } : null,
      submitCode: registration.submitCode,
      check: registration.check,
      verifyLink: registration.verifyLink,
      resend: registration.resend,
    },
    register,
    startGoogle: intent => !primaryLogin.canStart() || (page === routePublic.signUp.id && !registration.canRegister()) ? staleOperation : google.start(intent),
    now: primaryLogin.proof ? primaryLogin.now : now,
    seconds,
  };

  return <AuthenticationContext.Provider value={value}>{children}</AuthenticationContext.Provider>;
}
