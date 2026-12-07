import { routePrivate, routePublic } from '../../config/routes.config.ts';
import React from 'react';
import { useAppSelector, useAppDispatch, useSession, useFeedbackActions, useClock } from '~/redux/hooks.ts';
import { setNewEmail } from '~/redux/slices/authentication.slice.ts';
import { useNavigation } from '~/routes/navigation.context.ts';
import { selectRestoreRevision } from '~/redux/slices/session.slice.ts';
import { useSessionActions, useOperation } from '~/app/context.js';
import { EmailVerificationContext } from './context.js';
import { useVerificationCleanup } from './verification.ts';
import { message } from '../../core/i18n/index.js';
import { useEmailChange } from '../../hooks/useEmailChange.js';

export default function EmailChangeProvider({ children, startup }) {
  const dispatch = useAppDispatch();
  const { page, pageRef, revision, revisionRef, commitRoute } = useNavigation();
  const { selectedRef, user } = useSession();
  const restoreRevision = useAppSelector(selectRestoreRevision);
  const { onEmailChanged, checkSelected } = useSessionActions();
  const { perform } = useOperation();
  const { setNotice } = useFeedbackActions();
  const { cooldown } = useClock();
  const { initialEmailChangeLink, initialEmailChangeAuthorization } = startup;
  const emailChange = useEmailChange({
    initialEmailChangeLink, initialEmailChangeAuthorization,
    page, pageRef, routeRevision: revision, revisionRef, selectedRef, restoreRevision, user, perform, setNewEmail: value => dispatch(setNewEmail(value)),
    onMailboxSent: () => commitRoute(routePrivate.changeEmailMailboxSent.id),
    onVerificationSent: (result, origin) => {
      cooldown(result.retryAfter || 60);
      commitRoute(origin === routePublic.emailChangeAuthorize.id ? routePublic.emailChangeSentMailbox.id : routePrivate.changeEmailSent.id);
      setNotice(message('feedback.account-actions.verification_link_sent_to_your'));
    },
    onEmailChanged, checkSelected,
  });

  useVerificationCleanup(emailChange.clear);
  const value = {
    emailChangeLink: emailChange.emailChangeLink ? {
      id: emailChange.emailChangeLink.id,
      email: emailChange.emailChangeLink.email,
      available: Boolean(emailChange.emailChangeLink.token),
    } : null,
    emailChangeAuthorization: emailChange.emailChangeAuthorization ? {
      id: emailChange.emailChangeAuthorization.id,
      available: Boolean(emailChange.emailChangeAuthorization.token),
    } : null,
    changeEmail: emailChange.changeEmail,
  };

  return <EmailVerificationContext.Provider value={value}>{children}</EmailVerificationContext.Provider>;
}
