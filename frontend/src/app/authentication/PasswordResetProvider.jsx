import { routePublic } from '../../config/routes.config.ts';
import React from 'react';
import { useAppSelector, useAuth, useFeedbackActions, useSession, useClock } from '~/redux/hooks.ts';
import { useNavigation } from '~/routes/navigation.context.ts';
import { selectRestoreRevision } from '~/redux/slices/session.slice.ts';
import { useSessionActions, useOperation } from '~/app/context.js';
import { PasswordResetContext } from './context.js';
import { useVerificationCleanup } from './verification.js';
import { usePasswordRecovery } from '../../hooks/usePasswordRecovery.js';

export default function PasswordResetProvider({ children, startup }) {
  const auth = useAuth();
  const { page, pageRef, revision, revisionRef, commitRoute } = useNavigation();
  const { onPasswordReset } = useSessionActions();
  const { selectedRef } = useSession();
  const restoreRevision = useAppSelector(selectRestoreRevision);
  const { email, setEmail } = auth;
  const { perform } = useOperation();
  const { setNotice, setFailure } = useFeedbackActions();
  const { cooldown } = useClock();
  const { initialResetLink } = startup;
  const recovery = usePasswordRecovery({
    initialLink: initialResetLink, page, pageRef, routeRevision: revision, revisionRef, selectedRef, restoreRevision, email, perform, cooldown,
    onSent: address => { setEmail(address); commitRoute(routePublic.recoverySent.id); },
    onNotice: setNotice,
    onFailure: setFailure,
    onReset: onPasswordReset,
  });

  useVerificationCleanup(recovery.clear);
  const value = {
    validation: recovery.validation,
    retry: recovery.retry,
    request: recovery.request,
    resend: recovery.resend,
    reset: recovery.reset,
  };

  return <PasswordResetContext.Provider value={value}>{children}</PasswordResetContext.Provider>;
}
