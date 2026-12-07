import React from 'react';
import { useAppSelector, useAuth, useFeedbackActions, useSession } from '~/redux/hooks.ts';
import { useNavigation } from '~/routes/navigation.context.ts';
import { selectRestoreRevision } from '~/redux/slices/session.slice.ts';
import { useSessionActions, useOperation } from '~/app/context.js';
import { PasswordResetContext } from './context.ts';
import type { AuthenticationProviderProps, PasswordResetValue } from './context.ts';
import { useVerificationCleanup } from './verification.ts';
import { usePasswordRecovery } from '../../hooks/usePasswordRecovery.js';

export default function PasswordResetProvider({ children, startup }: AuthenticationProviderProps) {
  const auth = useAuth();
  const { page, pageRef, revision, revisionRef } = useNavigation();
  const { onPasswordReset } = useSessionActions();
  const { selectedRef } = useSession();
  const restoreRevision = useAppSelector(selectRestoreRevision);
  const { email, setEmail } = auth;
  const { perform } = useOperation();
  const { setFailure } = useFeedbackActions();
  const { initialResetLink } = startup;
  const recovery = usePasswordRecovery({
    initialLink: initialResetLink, page, pageRef, routeRevision: revision, revisionRef, selectedRef, restoreRevision, email, perform,
    onSent: setEmail,
    onFailure: setFailure,
    onReset: onPasswordReset,
  });

  useVerificationCleanup(recovery.clear);
  const value: PasswordResetValue = {
    sentAddress: recovery.sentAddress,
    validation: recovery.validation,
    retry: recovery.retry,
    request: recovery.request,
    reset: recovery.reset,
  };

  return <PasswordResetContext.Provider value={value}>{children}</PasswordResetContext.Provider>;
}
