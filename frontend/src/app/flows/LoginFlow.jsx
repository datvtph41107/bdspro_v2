import React from 'react';
import { AuthContext, ClockContext, useAuth, useAccount, useNavigation, useSession, useFeedback, useClock } from '../context.js';
import { useFlowLifecycle } from './lifecycle.js';
import { useEffect } from 'react';
import { useLocalClock } from '../../hooks/useCountdown.js';
import { message, errorMessage } from '../../core/i18n/index.js';
import { useRegistration } from '../../hooks/useRegistration.js';
import { usePrimaryLogin } from '../../hooks/usePrimaryLogin.js';
import { useGoogleConnection } from '../../hooks/useGoogleConnection.js';

export default function LoginFlow({ children, startup }) {
  const auth = useAuth();
  const account = useAccount();
  const { page, pageRef, setPage, navigate } = useNavigation();
  const sessionState = useSession();
  const { selectedRef, choose, acceptSession } = sessionState;
  const { email, setEmail, staySignedIn } = auth;
  const { busy, perform, setNotice, setFailure } = useFeedback();
  const clock = useClock();
  const { cooldown } = clock;
  const { now, seconds } = useLocalClock(clock.until, ['mfa-login','register-code'].includes(page));
  const { initialRegistrationLink, initialCallback } = startup;
  const { clearProof } = account;
  const registration = useRegistration({
    initialToken: initialRegistrationLink?.token,
    seconds, cooldown, perform,
    onBegin: () => {
      setPage('register-code');
    },
    onVerified: address => {
      setEmail(address);
      setPage('register-verified');
    },
    onNotice: setNotice,
  });

  useEffect(() => {
    if (initialRegistrationLink) void registration.verifyLink(email);
  }, []);

  const primaryLogin = usePrimaryLogin({
    page, pageRef, selectedRef, email, staySignedIn, busy, now, perform,
    onSession: acceptSession,
    onMFARequired: () => { clearProof(); choose(null, 'mfa-login'); },
    onExpired: () => {
      navigate('login');
      setFailure(errorMessage('invalid_or_expired_mfa_proof'));
    },
    onInvalidProof: () => { navigate('login'); setFailure(errorMessage('invalid_or_expired_mfa_proof')); },
  });

  const google = useGoogleConnection({
    initialCallback, pageRef, selectedRef, staySignedIn, perform,
    onPrimaryLogin: primaryLogin.accept, onConnectionChanged: sessionState.signInMethodChanged,
    onLinkFinished: () => setPage('account'),
  });

  function register(input) {
    return perform(async () => {
      const address=email.trim().toLowerCase();
      try {
        const {submitRegistration}=await import('../actions/auth-actions.js');
        if(pageRef.current!=='register')return;
        const data=await submitRegistration({...input,address});
        if(pageRef.current==='register')registration.begin(data,address);
      } catch(error) {
        if(pageRef.current==='register'&&error.status===503&&error.body?.browserToken)registration.begin(error.body,address);
        throw error;
      }
    }, 'register');
  }


  useFlowLifecycle(() => { primaryLogin.clear(); registration.clear(); google.clear(); });
  return <AuthContext.Provider value={{ ...auth, signInWithPassword: primaryLogin.signIn,
    verifyFactor: primaryLogin.verifyFactor, mfaLogin: primaryLogin.proof, registration, register, startGoogle: google.start }}>
    <ClockContext.Provider value={{ ...clock, now, seconds }}>{children}</ClockContext.Provider>
  </AuthContext.Provider>;
}
