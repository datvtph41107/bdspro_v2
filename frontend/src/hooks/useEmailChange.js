import { ChangeEmailMailboxRoute, EmailChangeVerifyRoute, EmailChangeAuthorizeRoute, ChangeEmailRoute } from '~/routes/pages.js';
import { useEffect, useRef, useState } from 'react';
import { staleOperation } from './useAction.js';
import { captureAuthFlowScope } from './authFlowScope.js';

// One owner for the multi-screen email-change proof and address. Server mutations are
// never automatically replayed. The coordinator reconciles session invalidation.
export function useEmailChange({
  initialEmailChangeLink, initialEmailChangeAuthorization, pageRef, revisionRef, selectedRef,
  user, perform, newEmail, setNewEmail, onMailboxSent, onVerificationSent,
  onEmailChanged,
}) {
  const [emailChangeLink, setEmailChangeLink] = useState(initialEmailChangeLink);
  const [emailChangeAuthorization, setEmailChangeAuthorization] = useState(initialEmailChangeAuthorization);
  const revision = useRef(0);
  useEffect(() => () => { revision.current++; }, []);

  function clear() {
    revision.current++;
    setNewEmail('');
    setEmailChangeLink(null);
    setEmailChangeAuthorization(null);
  }

  function capture() {
    return captureAuthFlowScope({revision,revisionRef,pageRef,selectedRef});
  }

  function changeEmail(input, stepUp) {
    return perform(async () => {
      const { page, record, current } = capture();
      try {
        const actions = await import('../app/actions/account-actions.js');
        if (!current()) return staleOperation;
        if (page === ChangeEmailMailboxRoute.id) {
          await actions.submitMailboxProof(record);
          if (!current()) return staleOperation;
          onMailboxSent();
          return;
        }
        if (page === EmailChangeVerifyRoute.id) {
          const result = await actions.submitEmailVerification(emailChangeLink, current);
          if (!result) return staleOperation;
          await onEmailChanged(result, current);
          return;
        }
        let result;
        if (page === EmailChangeAuthorizeRoute.id) {
          result = await actions.submitEmailAuthorization(emailChangeAuthorization, input.newEmail, current);
        } else if (page === ChangeEmailRoute.id) {
          if (!record || !user?.hasPassword) throw new Error('password_not_set');
          result = await actions.submitEmailChange(record, input, stepUp.body(), current);
        }
        if (!result || !current()) return staleOperation;
        setNewEmail(result.newEmail);
        onVerificationSent(result, page);
      } catch (error) {
        if (!current()) return staleOperation;
        if (error.message === 'email_already_exists') throw new Error('email_belongs_to_another_account');
        throw error;
      } finally {
        if (page === EmailChangeAuthorizeRoute.id) {
          setEmailChangeAuthorization(value => value === emailChangeAuthorization ? null : value);
        }
        if (page === EmailChangeVerifyRoute.id) {
          setEmailChangeLink(value => value === emailChangeLink ? null : value);
        }
        if (current()) stepUp?.clearCode();
      }
    }, 'change-email');
  }

  return {
    newEmail, setNewEmail, emailChangeLink, emailChangeAuthorization,
    clear, changeEmail,
  };
}
