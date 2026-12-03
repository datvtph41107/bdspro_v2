import React from 'react';
import { AuthContext, AccountContext, useAuth, useAccount, useNavigation, useSession, useFeedback, useClock } from '../context.js';
import { useFlowLifecycle } from './lifecycle.js';
import { message } from '../../core/i18n/index.js';
import { useEmailChange } from '../../hooks/useEmailChange.js';

export default function EmailFlow({ children, startup }) {
  const auth = useAuth();
  const account = useAccount();
  const { page, pageRef, setPage, navigate } = useNavigation();
  const sessionState = useSession();
  const { selectedRef, user, choose, acceptSession } = sessionState;
  const { email, setEmail, staySignedIn } = auth;
  const { busy, perform, setNotice, setFailure } = useFeedback();
  const { now, seconds, cooldown } = useClock();
  const { initialEmailChangeLink, initialEmailChangeAuthorization } = startup;
  const emailChange = useEmailChange({
    initialEmailChangeLink, initialEmailChangeAuthorization,
    pageRef, selectedRef, user, perform, newEmail: account.newEmail, setNewEmail: account.setNewEmail,
    onMailboxSent: () => setPage('change-email-mailbox-sent'),
    onVerificationSent: (result, origin) => {
      cooldown(result.retryAfter || 60);
      setPage(origin === 'change-email-authorize' ? 'change-email-sent-mailbox' : 'change-email-sent');
      setNotice(message('feedback.account-actions.verification_link_sent_to_your'));
    },
    onEmailChanged: sessionState.onEmailChanged,
  });

  useFlowLifecycle(emailChange.clear);
  return <AccountContext.Provider value={{ ...account, ...emailChange }}>{children}</AccountContext.Provider>;
}
