import { routePrivate, routePublic } from '~/config/routes.config.ts';
import { useLayoutEffect, useRef, useState } from 'react';
import { staleOperation } from './useAction.ts';
import { isSessionInvalid } from '../core/http/error.ts';
import { recordByID, sameRecord } from '../core/session/sessionStorage.ts';
import { captureVerificationRequest } from './verification-request.js';

// One owner for the multi-screen email-change proof and address. Server mutations are
// never automatically replayed. The coordinator reconciles session invalidation.
export function useEmailChange({
  initialEmailChangeLink, initialEmailChangeAuthorization, page, pageRef, routeRevision, revisionRef, selectedRef, restoreRevision,
  user, perform, setNewEmail, onVerificationSent,
  onEmailChanged, checkSelected,
}) {
  const [emailChangeLink, setEmailChangeLink] = useState(initialEmailChangeLink);
  const [emailChangeAuthorization, setEmailChangeAuthorization] = useState(initialEmailChangeAuthorization);
  const activeLink = useRef(initialEmailChangeLink);
  const activeAuthorization = useRef(initialEmailChangeAuthorization);
  const revision = useRef(0);
  const [receipt, setReceipt] = useState(null);
  const activeReceipt = useRef(null);
  const sent = receipt?.page === page && receipt.current() ? receipt : null;

  function acknowledge(kind, address, scope) {
    const next = { kind, address, page, current: scope };
    activeReceipt.current = next;
    setReceipt(next);
  }
  useLayoutEffect(() => () => { revision.current++; }, []);

  function clear() {
    revision.current++;
    activeReceipt.current = null;
    setReceipt(null);
    activeLink.current = null;
    activeAuthorization.current = null;
    setEmailChangeLink(null);
    setEmailChangeAuthorization(null);
  }

  function changeEmail(input, stepUp) {
    const scope = captureVerificationRequest({revision,revisionRef,pageRef,selectedRef,page, routeRevision, restoreRevision });
    const record = scope.record;
    const current = () => revisionRef.current === routeRevision && scope.current();
    const publicProof = page === routePublic.emailChangeVerify.id || page === routePublic.emailChangeAuthorize.id;
    const owner = page === routePublic.emailChangeVerify.id ? activeLink : activeAuthorization;
    const link = page === routePublic.emailChangeVerify.id ? emailChangeLink : emailChangeAuthorization;
    const ready = () => current() && !activeReceipt.current && (!publicProof || owner.current === link);
    const issuingRecord = publicProof ? recordByID(link?.id) : null;
    // A registry replacement cannot silently retarget a one-time proof.
    const requestCurrent = () => {
      if (!ready()) return false;
      if (!publicProof) return true;
      const registered = issuingRecord && recordByID(issuingRecord.id);
      return Boolean(registered && sameRecord(registered, issuingRecord) &&
        registered.user.email === issuingRecord.user.email);
    };
    return perform(async () => {
      try {
        const actions = await import('../app/actions/accountActions.ts');
        if (!ready()) return staleOperation;
        if (page === routePrivate.changeEmailMailbox.id) {
          await actions.submitMailboxProof(record);
          if (!current()) return staleOperation;
          acknowledge('mailbox', null, current);
          return;
        }
        if (page === routePublic.emailChangeVerify.id) {
          const result = await actions.submitEmailVerification(issuingRecord, emailChangeLink, requestCurrent);
          if (!result) return staleOperation;
          await onEmailChanged(result, current);
          return;
        }
        let result;
        if (page === routePublic.emailChangeAuthorize.id) {
          result = await actions.submitEmailAuthorization(issuingRecord, emailChangeAuthorization, input.newEmail, requestCurrent);
        } else if (page === routePrivate.changeEmail.id) {
          if (!record || !user?.hasPassword) throw new Error('password_not_set');
          result = await actions.submitEmailChange(record, input, stepUp.body(), current);
        }
        if (!result || !current()) return staleOperation;
        setNewEmail(result.newEmail);
        acknowledge('verification', result.newEmail, current);
        onVerificationSent(result);
      } catch (error) {
        if (publicProof && isSessionInvalid(error) && issuingRecord) {
          // This request used the issuing cookie, not the UI selection.
          // Reconcile only that candidate, even if the proof screen has left.
          await checkSelected(issuingRecord, true);
          if (!current()) return staleOperation;
          // Do not forward a 401 to feedback that reconciles the UI selection.
          throw new Error(page === routePublic.emailChangeVerify.id
            ? 'invalid_or_expired_email_change_link' : 'invalid_or_expired_reauth_proof');
        }
        if (record && isSessionInvalid(error)) throw error;
        if (!current()) return staleOperation;
        if (error.message === 'email_already_exists') throw new Error('email_belongs_to_another_account');
        throw error;
      } finally {
        if (publicProof && owner.current === link) {
          owner.current = null;
          if (page === routePublic.emailChangeAuthorize.id) setEmailChangeAuthorization(null);
          else setEmailChangeLink(null);
        }
        if (current()) stepUp?.clearCode();
      }
    }, 'change-email', { isCurrent: ready });
  }

  return {
    emailChangeLink, emailChangeAuthorization,
    sent: sent ? { kind: sent.kind, address: sent.address } : null,
    clear, changeEmail,
  };
}
