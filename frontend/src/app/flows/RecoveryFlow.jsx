import React from 'react';
import { AuthContext, AccountContext, useAuth, useAccount, useNavigation, useSession, useFeedback, useClock } from '../context.js';
import { useFlowLifecycle } from './lifecycle.js';
import { usePasswordRecovery } from '../../hooks/usePasswordRecovery.js';

export default function RecoveryFlow({ children, startup }) {
  const auth = useAuth();
  const account = useAccount();
  const { page, pageRef, setPage, navigate } = useNavigation();
  const sessionState = useSession();
  const { selectedRef, user, choose, acceptSession } = sessionState;
  const { email, setEmail, staySignedIn } = auth;
  const { busy, perform, setNotice, setFailure } = useFeedback();
  const { now, seconds, cooldown } = useClock();
  const { initialResetLink } = startup;
  const recovery = usePasswordRecovery({
    initialLink: initialResetLink, page, pageRef, email, perform, cooldown,
    onSent: address => { setEmail(address); setPage('email-sent'); },
    onNotice: setNotice,
    onFailure: setFailure,
    onReset: sessionState.onPasswordReset,
  });

  useFlowLifecycle(recovery.clear);
  return <AuthContext.Provider value={{ ...auth, recovery }}>{children}</AuthContext.Provider>;
}
