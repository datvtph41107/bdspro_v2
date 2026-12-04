import { routePublic } from '../../config/routes.config.js';
import React from 'react';
import { useAuth, useNavigation, useFlowControl, useSessionActions, useFeedback, useOperation, useClock } from '../context.js';
import { RecoveryFlowContext } from './context.js';
import { useFlowLifecycle } from './lifecycle.js';
import { usePasswordRecovery } from '../../hooks/usePasswordRecovery.js';

export default function PasswordResetProvider({ children, startup }) {
  const auth = useAuth();
  const { page, pageRef, revision, revisionRef } = useNavigation();
  const { transition } = useFlowControl();
  const { onPasswordReset } = useSessionActions();
  const { email, setEmail } = auth;
  const { perform } = useOperation();
  const { setNotice, setFailure } = useFeedback();
  const { cooldown } = useClock();
  const { initialResetLink } = startup;
  const recovery = usePasswordRecovery({
    initialLink: initialResetLink, page, pageRef, routeRevision: revision, revisionRef, email, perform, cooldown,
    onSent: address => { setEmail(address); transition(routePublic.recoverySent.id); },
    onNotice: setNotice,
    onFailure: setFailure,
    onReset: onPasswordReset,
  });

  useFlowLifecycle(recovery.clear);
  const value = {
    validation: recovery.validation,
    retry: recovery.retry,
    request: recovery.request,
    resend: recovery.resend,
    reset: recovery.reset,
  };

  return <RecoveryFlowContext.Provider value={value}>{children}</RecoveryFlowContext.Provider>;
}
