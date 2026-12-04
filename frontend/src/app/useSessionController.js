import { useMemo, useRef, useState } from 'react';
import { staleOperation } from '../hooks/useAction.js';
import { useSession } from '../hooks/useSession.js';
import { message, requestErrorMessage } from '../core/i18n/index.js';
import { isRequestTimeout } from '../core/http/error.js';
import { pages, protectedPages, preservesProofOnSessionChange } from '../routes/pages.js';
import { prepareRoute } from '../routes/load.js';
import { rememberedAccounts, rememberAccount, removeRememberedAccounts } from '../core/session/remembered-accounts.js';
import { records, removeRecord, sameRecord, sessionKey, publishSessionChange } from '../core/session/session-store.js';

// Session lifecycle and reconciliation after committed identity mutations.
// Never stores a password, OTP or OAuth proof.
export function useSessionController({
  runtime, page, pageRef, revision, revisionRef, commitRoute, navigate, perform,
  clearProof, setEmail, setStaySignedIn, setNotice, setFailure,
}) {
  const { initialRecord, requestedPage, requestedTeamId, sessionRuntime } = runtime;
  // A deep link is a one-time startup target for the initial session only.
  // Keep the page and its route parameter together.
  const restoreTarget = useRef(initialRecord && protectedPages.includes(requestedPage)
    ? { page: requestedPage, teamId: requestedTeamId }
    : null);
  const [expired, setExpired] = useState(null);
  const { selection, selectedRef, session, user, profile, available, verifiedCandidates, candidateUnavailable, candidatesPending, connection,
    choose, applyProfile, forgetInvalid, checkSelected, verifyCandidates, refreshRegistry, retrySelection } = useSession({
    initialRecord, sessionRuntime, page, pageRef, routeRevision: revision, revisionRef,
    onSelect: nextPage => {
      restoreTarget.current = null;
      if (!preservesProofOnSessionChange(nextPage)) clearProof();
      commitRoute(nextPage==='continue'&&!records().length?'login':nextPage);
    },
    onExpire: (record, reason) => {
      const previousPage = pageRef.current;
      const recovery = preservesProofOnSessionChange(previousPage);
      choose(null, recovery ? previousPage : 'continue');
      if (!recovery) {
        clearProof(); setExpired({ user: record.user, reason });
      }
    },
    onRestore: data => {
      if (pageRef.current === 'loading') {
        setFailure('');
        const target = restoreTarget.current;
        restoreTarget.current = null;
        const next = data.onboardingCompleted ? target?.page ?? 'account' : 'onboarding';
        const id = data.onboardingCompleted ? target?.teamId ?? null : null;
        // The server snapshot is already valid, even before React commits user state.
        prepareRoute(next);
        commitRoute(next, { replace: true, teamId: id });
      } else if (pages[pageRef.current]?.layout === 'workspace') {
        setFailure('');
        prepareRoute(pageRef.current);
      }
    },
    onFailure: setFailure,
  });


  async function acceptSession(data, current = () => true) {
    let record, snapshot;
    try {
      record = await sessionRuntime.accept(data, async candidate => {
        const result = await sessionRuntime.inspectProfile(candidate);
        if (result.kind === 'valid') snapshot = result.result;
        return result;
      });
    } catch (err) {
      // The cookie may have been issued even though confirmation timed out.
      // Keep the candidate and let the active login route show its timeout.
      if (current() && isRequestTimeout(err)) { refreshRegistry(); throw err; }
      if (current()) {
        choose(null, 'continue');
        setFailure(requestErrorMessage(err));
        throw err;
      }
      refreshRegistry();
      return staleOperation;
    }
    // A server-issued cookie may survive a route change. Register its metadata,
    // but never switch the user's current selection from a superseded operation.
    if (!current()) { refreshRegistry(); return staleOperation; }
    clearProof();
    setStaySignedIn(false);
    setExpired(null);
    // accept() saved the candidate to localStorage, notifying other tabs.
    // Do not broadcast a second invalidation to this just-confirmed selection.
    choose(record, 'loading', snapshot);
    setNotice('');
  }

  const currentChooser = () => revisionRef.current === revision && pageRef.current === 'continue' && !selectedRef.current;

  function retryCandidateCheck() {
    return perform(verifyCandidates, undefined, { isCurrent: currentChooser });
  }

  function continueSession(record) {
    const current = currentChooser;
    const isCurrent = () => current() && verifiedCandidates.some(candidate => sameRecord(candidate, record));
    return perform(async () => {
      const result = await sessionRuntime.inspectProfile(record);
      if (result.kind === 'unavailable') {
        if (!current()) return staleOperation;
        if (result.profileInconsistent) {
          setFailure(message('feedback.useSession.could_not_load_profile_retry'));
          return;
        }
        throw result.error;
      }
      if (result.kind === 'invalid') {
        forgetInvalid(record, result.reason);
        if (!current()) return staleOperation;
        setEmail(record.user.email);
        navigate('login');
        setNotice(message('app.App.session_expired_sign_in_again'));
        return;
      }
      if (!current()) return staleOperation;
      clearProof();
      setExpired(null);
      choose(record, 'loading', result.result);
    }, undefined, { isCurrent });
  }

  function openAccountChooser() {
    clearProof();
    setFailure('');
    setNotice('');
    choose(null, 'continue');
  }

  function addAccount() {
    choose(null, 'login');
    setEmail('');
    navigate('login');
  }


  async function afterMFADisabled(record) {
    // Revalidate other candidates rather than erasing new sessions that may
    // have been issued after the confirmed server mutation.
    forgetInvalid(record,'logout_all');
    publishSessionChange();
    await verifyCandidates();
    if(sameRecord(selectedRef.current,record)){
      choose(null,'login');
      clearProof();
      setEmail(record.user.email);
      setExpired(null);
      setNotice(message('app.App.two_factor_authentication_was_disabled'));
    }else if(!selectedRef.current&&pageRef.current==='continue'){
      setExpired(null);
      navigate('login');
      setEmail(record.user.email);
      setNotice(message('app.App.two_factor_authentication_was_disabled'));
    }
  }

  async function signInMethodChanged(record, reason, current) {
    forgetInvalid(record, reason);
    if (current()) {
      setExpired(null);
      choose(null, reason === 'google_linked' ? 'google-linked' : 'google-unlinked');
      setEmail(record.user.email);
      clearProof();
    }
    publishSessionChange();
    await verifyCandidates();
  }

  async function revokeAction(action, id, refresh, isReady) {
    const record = selection;
    const current = () => revisionRef.current === revision && pageRef.current === 'sessions' && sameRecord(selectedRef.current, record);
    const admitted = () => current() && (isReady?.() ?? true);
    return perform(async () => {
      const { sessionService } = await import('../services/sessionService.js');
      if (!admitted()) return staleOperation;
      if (action === 'all') await sessionService.revokeAll(record.id);
      else if (action === 'others') await sessionService.revokeOthers(record.id);
      else await sessionService.revokeSession(id, record.id);
      publishSessionChange();
      await verifyCandidates();
      if (action === 'all') {
        forgetInvalid(record, 'logout_all');
        if (sameRecord(selectedRef.current, record)) {
          choose(null, 'continue');
          setNotice(message('app.App.signed_out_everywhere'));
        }
      } else {
        if (admitted()) {
          refresh?.();
          setNotice(message('app.App.session_revoked'));
        }
      }
    }, undefined, { isCurrent: admitted });
  }

  async function logout() {
    const record = selection;
    const current = () => revisionRef.current === revision && sameRecord(selectedRef.current, record);
    return perform(async () => {
      const { sessionService } = await import('../services/sessionService.js');
      if (!current()) return staleOperation;
      await sessionService.logout(record.id);
      forgetInvalid(record, 'logout');
      publishSessionChange();
      if (sameRecord(selectedRef.current, record)) {
        choose(null, 'continue');
        clearProof();
        setNotice(message('app.App.a_ang_xuat'));
      }
    }, undefined, { isCurrent: current });
  }



  async function onPasswordReset(address, current) {
    // A completed server mutation must reconcile revoked sessions even if
    // the user no longer owns the recovery screen.
    const record = selectedRef.current;
    if (record?.user.email === address) await checkSelected(record, false, true);
    await verifyCandidates();
    const saved = rememberedAccounts().find(account => account.email === address);
    if (saved && !records().some(item => item.user.email === address)) rememberAccount(saved, 'expired');
    refreshRegistry();
    publishSessionChange();
    if (current()) {
      choose(null, 'reset-success');
      setEmail(address);
      navigate('reset-success');
    }
  }

  async function onPasswordChanged(record, current) {
    forgetInvalid(record, 'password_changed');
    if (current()) {
      setExpired(null);
      choose(null, 'password-changed');
      setEmail(record.user.email);
      clearProof();
    }
    publishSessionChange();
    await verifyCandidates();
  }

  function onAccountDeleted(record, current) {
    for (const candidate of records()) {
      if (candidate.user.id === record.user.id) removeRecord(candidate);
    }
    removeRememberedAccounts(account => account.id === record.user.id || account.email === record.user.email);
    if (current()) {
      choose(null, 'login');
      clearProof();
      setEmail('');
      setExpired(null);
      setNotice(message('feedback.account-actions.your_account_was_permanently_deleted'));
    } else refreshRegistry();
    publishSessionChange();
  }

  async function onEmailChanged(result, current) {
    forgetInvalid(result.record, 'email_changed');
    if (current() && (!selectedRef.current || sameRecord(selectedRef.current, result.record))) {
      setExpired(null);
      choose(null, 'email-changed');
      setEmail(result.email);
      clearProof();
    }
    publishSessionChange();
    await verifyCandidates();
    const replacement = records().find(item => item.user.id === result.record.user.id && item.user.email === result.email);
    rememberAccount({ ...result.record.user, email: result.email }, replacement ? 'active' : 'expired', true);
    refreshRegistry();
  }

  function onProfileSaved(record, data, origin) {
    if (!applyProfile(record, data)) return;
    commitRoute(origin === 'profile' ? 'profile' : 'account');
    setNotice(message('feedback.account-actions.profile_saved'));
    return data;
  }

  const selectionKey = sessionKey(selection);
  const chooserWaiting = page === 'continue' && !verifiedCandidates.length;
  const identity = useMemo(() => ({ selection, selectionKey, selectedRef, user, profile, session }),
    [selection, selectionKey, selectedRef, user, profile, session]);
  const candidates = useMemo(() => ({ available, verifiedCandidates, candidateUnavailable, candidatesPending, chooserWaiting }),
    [available, verifiedCandidates, candidateUnavailable, candidatesPending, chooserWaiting]);

  // Commands deliberately keep their originating route/session captures.
  // Do not substitute callbacks from a later render.
  const actions = {
    choose, checkSelected, verifyCandidates, retrySelection, openAccountChooser, addAccount,
    continueSession, retryCandidateCheck, acceptSession, logout, afterMFADisabled, revokeAction, signInMethodChanged,
    onPasswordReset, onPasswordChanged, onAccountDeleted, onEmailChanged, onProfileSaved,
  };

  return { identity, candidates, actions, connection, expired, setExpired };
}
