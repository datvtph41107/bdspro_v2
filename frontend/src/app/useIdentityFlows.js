import { useEffect } from 'react';
import { message, errorMessage } from '../core/i18n/index.js';
import { useRegistration } from '../hooks/useRegistration.js';
import { usePasswordRecovery } from '../hooks/usePasswordRecovery.js';
import { useGoogleConnection } from '../hooks/useGoogleConnection.js';
import { useAccountChanges } from '../hooks/useAccountChanges.js';
import { usePrimaryLogin } from '../hooks/usePrimaryLogin.js';

// One owner for cross-route identity proof lifetimes. Individual operations
// retain their dynamic service imports; no credentials enter browser history.
export function useIdentityFlows({
  runtime, page, pageRef, setPage, navigate, clearProof, sessionState,
  email, setEmail, staySignedIn, busy, now, seconds, perform, cooldown, setNotice, setFailure,
}) {
  const { initialResetLink, initialRegistrationLink, initialEmailChangeLink, initialEmailChangeAuthorization, initialCallback } = runtime;
  const { selectedRef, user, choose, acceptSession } = sessionState;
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

  const recovery = usePasswordRecovery({
    initialLink: initialResetLink, page, pageRef, email, perform, cooldown,
    onSent: address => { setEmail(address); setPage('email-sent'); },
    onNotice: setNotice,
    onFailure: setFailure,
    onReset: sessionState.onPasswordReset,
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
    onInvalidProof: () => navigate('login'),
  });

  const google = useGoogleConnection({
    initialCallback, pageRef, selectedRef, staySignedIn, perform,
    onPrimaryLogin: primaryLogin.accept, onConnectionChanged: sessionState.signInMethodChanged,
    onLinkFinished: () => setPage('account'),
  });

  const accountChanges = useAccountChanges({
    initialEmailChangeLink, initialEmailChangeAuthorization,
    pageRef, selectedRef, user, perform,
    onMailboxSent: () => setPage('change-email-mailbox-sent'),
    onVerificationSent: (result, origin) => {
      cooldown(result.retryAfter || 60);
      setPage(origin === 'change-email-authorize' ? 'change-email-sent-mailbox' : 'change-email-sent');
      setNotice(message('feedback.account-actions.verification_link_sent_to_your'));
    },
    onPasswordChanged: sessionState.onPasswordChanged,
    onAccountDeleted: sessionState.onAccountDeleted,
    onEmailChanged: sessionState.onEmailChanged,
    onProfileSaved: sessionState.onProfileSaved,
  });

  function register(input) {
    return perform(async () => {
      const address=email.trim().toLowerCase();
      try {
        const {submitRegistration}=await import('../app/actions/auth-actions.js');
        if(pageRef.current!=='register')return;
        const data=await submitRegistration({...input,address});
        if(pageRef.current==='register')registration.begin(data,address);
      } catch(error) {
        if(pageRef.current==='register'&&error.status===503&&error.body?.browserToken)registration.begin(error.body,address);
        throw error;
      }
    });
  }


  function clear() {
    primaryLogin.clear(); registration.clear(); recovery.clear(); google.clear(); accountChanges.clear();
  }
  return { primaryLogin, google, accountChanges, registration, recovery, register, clear };
}
