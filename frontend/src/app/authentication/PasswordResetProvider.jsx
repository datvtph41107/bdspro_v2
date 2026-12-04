import { routePublic } from '../../config/routes.config.js';
import React from 'react';
import { useDispatch } from 'react-redux';
import { useAuth, useFeedbackActions, useSession } from '~/redux/hooks.js';
import { startCooldown } from '~/redux/slices/authentication.slice.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import { PasswordResetContext } from './context.js';
import { useVerificationCleanup } from './verification.js';
import { usePasswordRecovery } from '../../hooks/usePasswordRecovery.js';

export default function PasswordResetProvider({ children, startup }) {
  const auth = useAuth();
  const { page, pageRef, revision, revisionRef, commitRoute } = useNavigation();
  const { onPasswordReset } = useSessionActions();
  const { selectedRef } = useSession();
  const { email, setEmail } = auth;
  const { perform } = useOperation();
  const { setNotice, setFailure } = useFeedbackActions();
  const dispatch = useDispatch();
  const cooldown = seconds => dispatch(startCooldown(seconds));
  const { initialResetLink } = startup;
  const recovery = usePasswordRecovery({
    initialLink: initialResetLink, page, pageRef, routeRevision: revision, revisionRef, selectedRef, email, perform, cooldown,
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
