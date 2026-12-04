import { routePrivate, routePublic } from '~/config/routes.config.js';
import { useLayoutEffect, useRef, useState } from 'react';
import { staleOperation } from './useAction.js';
import { isSessionInvalid } from '../core/http/error.js';
import { captureVerificationRequest } from './verification-request.js';

// One owner for the multi-screen email-change proof and address. Server mutations are
// never automatically replayed. The coordinator reconciles session invalidation.
export function useEmailChange({
  initialEmailChangeLink, initialEmailChangeAuthorization, pageRef, revisionRef, selectedRef,
  user, perform, setNewEmail, onMailboxSent, onVerificationSent,
  onEmailChanged,
}) {
  const [emailChangeLink, setEmailChangeLink] = useState(initialEmailChangeLink);
  const [emailChangeAuthorization, setEmailChangeAuthorization] = useState(initialEmailChangeAuthorization);
  const revision = useRef(0);
  useLayoutEffect(() => () => { revision.current++; }, []);

  function clear() {
    revision.current++;
    setEmailChangeLink(null);
    setEmailChangeAuthorization(null);
  }

  function capture() {
    return captureVerificationRequest({revision,revisionRef,pageRef,selectedRef});
  }

  function changeEmail(input, stepUp) {
    const { page, record, current } = capture();
    return perform(async () => {
      try {
        const actions = await import('../app/actions/account-actions.js');
        if (!current()) return staleOperation;
        if (page === routePrivate.changeEmailMailbox.id) {
          await actions.submitMailboxProof(record);
          if (!current()) return staleOperation;
          onMailboxSent();
          return;
        }
        if (page === routePublic.emailChangeVerify.id) {
          const result = await actions.submitEmailVerification(emailChangeLink, current);
          if (!result) return staleOperation;
          await onEmailChanged(result, current);
          return;
        }
        let result;
        if (page === routePublic.emailChangeAuthorize.id) {
          result = await actions.submitEmailAuthorization(emailChangeAuthorization, input.newEmail, current);
        } else if (page === routePrivate.changeEmail.id) {
          if (!record || !user?.hasPassword) throw new Error('password_not_set');
          result = await actions.submitEmailChange(record, input, stepUp.body(), current);
        }
        if (!result || !current()) return staleOperation;
        setNewEmail(result.newEmail);
        onVerificationSent(result, page);
      } catch (error) {
        // Keep the originating selected session's invalidity visible to
        // operation feedback even after local proof/route invalidation.
        if (record && isSessionInvalid(error)) throw error;
        if (!current()) return staleOperation;
        if (error.message === 'email_already_exists') throw new Error('email_belongs_to_another_account');
        throw error;
      } finally {
        if (page === routePublic.emailChangeAuthorize.id) {
          setEmailChangeAuthorization(value => value === emailChangeAuthorization ? null : value);
        }
        if (page === routePublic.emailChangeVerify.id) {
          setEmailChangeLink(value => value === emailChangeLink ? null : value);
        }
        if (current()) stepUp?.clearCode();
      }
    }, 'change-email', { isCurrent: current });
  }

  return {
    emailChangeLink, emailChangeAuthorization,
    clear, changeEmail,
  };
}
