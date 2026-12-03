import { useRef, useState } from 'react';
import { sameRecord } from '../core/session/session-store.js';

// One owner for account forms and email-change proofs. Server mutations are
// never automatically replayed. The coordinator reconciles session invalidation.
export function useAccountChanges({
  initialEmailChangeLink, initialEmailChangeAuthorization, pageRef, selectedRef,
  user, perform, onMailboxSent, onVerificationSent,
  onPasswordChanged, onAccountDeleted, onEmailChanged, onProfileSaved,
}) {
  const [newEmail, setNewEmail] = useState('');
  const [emailChangeLink, setEmailChangeLink] = useState(initialEmailChangeLink);
  const [emailChangeAuthorization, setEmailChangeAuthorization] = useState(initialEmailChangeAuthorization);
  const revision = useRef(0);

  function clear() {
    revision.current++;
    setNewEmail('');
    setEmailChangeLink(null);
    setEmailChangeAuthorization(null);
  }

  function capture() {
    const version = revision.current;
    const page = pageRef.current;
    const record = selectedRef.current;
    return {
      page, record,
      current: () => revision.current === version && pageRef.current === page &&
        (record ? sameRecord(selectedRef.current, record) : !selectedRef.current),
    };
  }

  function changePassword(input, stepUp) {
    return perform(async () => {
      const { page, record, current } = capture();
      if (page !== 'change-password') return;
      if (!record || !user?.hasPassword) throw new Error('password_not_set');
      try {
        const { submitPasswordChange } = await import('../app/actions/account-actions.js');
        if (!current()) return;
        if (await submitPasswordChange(record, input, stepUp.body(), current)) {
          await onPasswordChanged(record, current);
        }
      } finally {
        if (current()) stepUp?.clearCode();
      }
    });
  }

  function deleteAccount(input, stepUp) {
    return perform(async () => {
      const { page, record, current } = capture();
      if (page !== 'delete-account') return;
      if (!record || !user?.hasPassword) throw new Error('password_not_set');
      try {
        const { submitAccountDeletion } = await import('../app/actions/account-actions.js');
        if (!current()) return;
        await submitAccountDeletion(record, input, stepUp.body());
        await onAccountDeleted(record, current);
      } finally {
        if (current()) stepUp?.clearCode();
      }
    });
  }

  function changeEmail(input, stepUp) {
    return perform(async () => {
      const { page, record, current } = capture();
      try {
        const actions = await import('../app/actions/account-actions.js');
        if (!current()) return;
        if (page === 'change-email-mailbox') {
          await actions.submitMailboxProof(record);
          if (current()) onMailboxSent();
          return;
        }
        if (page === 'change-email-verify') {
          const result = await actions.submitEmailVerification(emailChangeLink, current);
          if (result) await onEmailChanged(result, current);
          return;
        }
        let result;
        if (page === 'change-email-authorize') {
          result = await actions.submitEmailAuthorization(emailChangeAuthorization, input.newEmail, current);
        } else if (page === 'change-email') {
          if (!record || !user?.hasPassword) throw new Error('password_not_set');
          result = await actions.submitEmailChange(record, input, stepUp.body(), current);
        }
        if (result && current()) {
          setNewEmail(result.newEmail);
          onVerificationSent(result, page);
        }
      } catch (error) {
        if (!current()) return;
        if (error.message === 'email_already_exists') throw new Error('email_belongs_to_another_account');
        throw error;
      } finally {
        if (page === 'change-email-authorize') {
          setEmailChangeAuthorization(value => value === emailChangeAuthorization ? null : value);
        }
        if (page === 'change-email-verify') {
          setEmailChangeLink(value => value === emailChangeLink ? null : value);
        }
        if (current()) stepUp?.clearCode();
      }
    });
  }

  function saveProfile(input) {
    return perform(async () => {
      const { page, record, current } = capture();
      if (!['profile', 'onboarding'].includes(page)) return;
      if (!record) throw new Error('invalid_session');
      const { submitProfile } = await import('../app/actions/account-actions.js');
      if (!current()) return;
      const data = await submitProfile(record, input, current);
      if (data && current()) return onProfileSaved(record, data, page);
    });
  }

  return {
    newEmail, setNewEmail, emailChangeLink, emailChangeAuthorization,
    clear, changeEmail, changePassword, deleteAccount, saveProfile,
  };
}
