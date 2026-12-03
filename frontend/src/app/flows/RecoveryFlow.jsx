import React from 'react';
import { AuthContext, useAuth, useNavigation, useSession, useFeedback, useClock } from '../context.js';
import { useFlowLifecycle } from './lifecycle.js';
import { usePasswordRecovery } from '../../hooks/usePasswordRecovery.js';

export default function RecoveryFlow({ children, startup }) {
  const auth = useAuth();
  const { page, pageRef, revision, revisionRef, setPage } = useNavigation();
  const sessionState = useSession();
  const { email, setEmail } = auth;
  const { perform, setNotice, setFailure } = useFeedback();
  const { cooldown } = useClock();
  const { initialResetLink } = startup;
  const recovery = usePasswordRecovery({
    initialLink: initialResetLink, page, pageRef, routeRevision: revision, revisionRef, email, perform, cooldown,
    onSent: address => { setEmail(address); setPage('email-sent'); },
    onNotice: setNotice,
    onFailure: setFailure,
    onReset: sessionState.onPasswordReset,
  });

  useFlowLifecycle(recovery.clear);
  return <AuthContext.Provider value={{ ...auth, recovery }}>{children}</AuthContext.Provider>;
}
