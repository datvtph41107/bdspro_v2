import { routePrivate, routePublic } from '../../config/routes.config.js';
import React from 'react';
import { useDispatch } from 'react-redux';
import { useSession, useFeedbackActions, useClock } from '~/redux/hooks.ts';
import { setNewEmail } from '~/redux/slices/authentication.slice.ts';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions, useOperation } from '~/app/context.js';
import { EmailVerificationContext } from './context.js';
import { useVerificationCleanup } from './verification.js';
import { message } from '../../core/i18n/index.js';
import { useEmailChange } from '../../hooks/useEmailChange.js';

export default function EmailChangeProvider({ children, startup }) {
  const dispatch = useDispatch();
  const { page, pageRef, revision, revisionRef, commitRoute } = useNavigation();
  const { selectedRef, user } = useSession();
  const { onEmailChanged, checkSelected } = useSessionActions();
  const { perform } = useOperation();
  const { setNotice } = useFeedbackActions();
  const { cooldown } = useClock();
  const { initialEmailChangeLink, initialEmailChangeAuthorization } = startup;
  const emailChange = useEmailChange({
    initialEmailChangeLink, initialEmailChangeAuthorization,
    page, pageRef, routeRevision: revision, revisionRef, selectedRef, user, perform, setNewEmail: value => dispatch(setNewEmail(value)),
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
    emailChangeLink: emailChange.emailChangeLink,
    emailChangeAuthorization: emailChange.emailChangeAuthorization,
    changeEmail: emailChange.changeEmail,
  };

  return <EmailVerificationContext.Provider value={value}>{children}</EmailVerificationContext.Provider>;
}
