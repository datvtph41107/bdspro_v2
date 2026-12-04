import { ChangeEmailMailboxSentRoute, EmailChangeAuthorizeRoute, EmailChangeSentMailboxRoute, ChangeEmailSentRoute } from '../../routes/pages.js';
import React from 'react';
import { useAccount, useNavigation, useFlowControl, useSession, useSessionActions, useFeedback, useOperation, useClock } from '../context.js';
import { EmailChangeFlowContext } from './context.js';
import { useFlowLifecycle } from './lifecycle.js';
import { message } from '../../core/i18n/index.js';
import { useEmailChange } from '../../hooks/useEmailChange.js';

export default function EmailFlow({ children, startup }) {
  const account = useAccount();
  const { pageRef, revisionRef } = useNavigation();
  const { transition } = useFlowControl();
  const { selectedRef, user } = useSession();
  const { onEmailChanged } = useSessionActions();
  const { perform } = useOperation();
  const { setNotice } = useFeedback();
  const { cooldown } = useClock();
  const { initialEmailChangeLink, initialEmailChangeAuthorization } = startup;
  const emailChange = useEmailChange({
    initialEmailChangeLink, initialEmailChangeAuthorization,
    pageRef, revisionRef, selectedRef, user, perform, newEmail: account.newEmail, setNewEmail: account.setNewEmail,
    onMailboxSent: () => transition(ChangeEmailMailboxSentRoute.id),
    onVerificationSent: (result, origin) => {
      cooldown(result.retryAfter || 60);
      transition(origin === EmailChangeAuthorizeRoute.id ? EmailChangeSentMailboxRoute.id : ChangeEmailSentRoute.id);
      setNotice(message('feedback.account-actions.verification_link_sent_to_your'));
    },
    onEmailChanged: onEmailChanged,
  });

  useFlowLifecycle(emailChange.clear);
  const value = {
    emailChangeLink: emailChange.emailChangeLink,
    emailChangeAuthorization: emailChange.emailChangeAuthorization,
    changeEmail: emailChange.changeEmail,
  };

  return <EmailChangeFlowContext.Provider value={value}>{children}</EmailChangeFlowContext.Provider>;
}
