import { useAppDispatch, useAppSelector, useAppStore, useFeedbackActions } from '../redux/hooks.ts';
import { RouteGroup } from '../config/route.constants.ts';
import { baseApi } from '../redux/api/baseApi.ts';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { bindActionCreators } from '@reduxjs/toolkit';
import { setExpired as updateExpired, selectSessionCandidates, selectExpired, selectRestoreRevision, selectSelectedSession } from '../redux/slices/session.slice.ts';
import { clearFeedback, selectBusy } from '../redux/slices/operation.slice.ts';
import { selectNavigation } from '../redux/slices/navigation.slice.ts';
import { resetNavigationDraft, setEmail as updateEmail, setStaySignedIn as updateStaySignedIn } from '../redux/slices/authentication.slice.ts';
import { staleOperation, useAction } from '../hooks/useAction.ts';
import { useSessionRuntime } from '../hooks/useSessionRuntime.ts';
import { message, requestErrorMessage } from '../core/i18n/index.js';
import { isRequestTimeout, isMutationOutcomeUnknown, requestErrorCode } from '../core/http/error.ts';
import { pages, protectedPages, routePublic, routePrivate } from '../config/routes.config.ts';
import { prepareRoute } from '../routes/routeModules.ts';
import { rememberedAccounts, rememberAccount, removeRememberedAccounts } from '../core/session/rememberedAccounts.ts';
import { records, recordByID, removeRecord, sameRecord, publishSessionChange } from '../core/session/sessionStorage.ts';

import type { AppRuntime } from './bootstrap.ts';
import type { SessionRecord } from '../core/session/sessionStorage.ts';
import type { RememberedAccount } from '../core/session/rememberedAccounts.ts';
import type { ConfirmedProfile } from '../schemas/account.schema.ts';
import type { RootState } from '../redux/store.ts';
import type { useRouteNavigation } from '../routes/useRouteNavigation.ts';

type Current = () => boolean;
type Navigation = ReturnType<typeof useRouteNavigation>;
type SessionControllerOptions = Pick<Navigation, 'page' | 'pageRef' | 'revision' | 'revisionRef' | 'commitRoute'> & {
  runtime: AppRuntime;
  navigate: Navigation['commitRoute'];
  clearProof: () => void;
};
type EmailChangeResult = { record: SessionRecord; email: string };
type RevocationAction = 'all' | 'others' | 'one';

// These verification screens intentionally survive a change of selected session.
const verificationPages = new Set([
  routePublic.resetPassword.id,
  routePublic.forgotPassword.id,
  routePublic.registrationLink.id,
]);

function preservesProofOnSessionChange(page: string) {
  return verificationPages.has(page);
}

// The chooser is only useful while a candidate is usable, pending or
// unavailable. Subscribe to the decision, not the entire candidate list.
function shouldLeaveChooser(state: RootState) {
  if (selectNavigation(state).page !== routePublic.continueAccount.id ||
      selectBusy(state) || selectExpired(state)) return false;
  const { verifiedCandidates, rememberedOnly, candidatesPending, candidateUnavailable } = selectSessionCandidates(state);
  return !verifiedCandidates.length && !rememberedOnly.length && !candidatesPending && !candidateUnavailable;
}

// Session lifecycle and reconciliation after committed identity mutations.
// Never stores a password, OTP or OAuth proof.
export function useSessionController({
  runtime, page, pageRef, revision, revisionRef, commitRoute, navigate,
  clearProof,
}: SessionControllerOptions) {
  const { requestedPage, requestedTeamId, sessionRuntime } = runtime;
  // Selected-session startup already owns the real route. Only an initial
  // multi-account chooser needs to retain a deferred destination.
  const restoreTarget = useRef(
    runtime.initialPage === routePublic.continueAccount.id && requestedPage && protectedPages.includes(requestedPage)
      ? { page: requestedPage, teamId: requestedTeamId }
      : null,
  );
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const { setEmail, setStaySignedIn } = useMemo(() => bindActionCreators({
    setEmail: updateEmail, setStaySignedIn: updateStaySignedIn,
  }, dispatch), [dispatch]);
  const { setNotice, setFailure } = useFeedbackActions();
  const leaveChooser = useAppSelector(shouldLeaveChooser);
  useEffect(() => {
    // Read the live store again: a newer route or candidate refresh may
    // have superseded the render before the effect executes.
    if (leaveChooser && shouldLeaveChooser(store.getState())) {
      commitRoute(routePublic.signIn.id, { replace: true });
    }
  }, [leaveChooser, revision, store, commitRoute]);
  const setExpired = useCallback((value: Parameters<typeof updateExpired>[0]) => dispatch(updateExpired(value)), [dispatch]);
  const { identity, restoreRevision,
    choose, applyProfile, forgetInvalid, checkSelected, verifyCandidates, refreshRegistry, retrySelection } = useSessionRuntime({
    sessionRuntime, page, pageRef, routeRevision: revision, revisionRef,
    onSelect: (nextPage, { resetDraft = false, ...routeOptions } = {}) => {
      restoreTarget.current = null;
      const target = nextPage;
      if (resetDraft || !preservesProofOnSessionChange(target)) clearProof();
      if (resetDraft || target !== pageRef.current || !preservesProofOnSessionChange(target)) {
        dispatch(clearFeedback());
      }
      commitRoute(target, routeOptions);
      if (resetDraft) dispatch(resetNavigationDraft(target));
    },
    onExpire: (record, reason) => {
      const previousPage = pageRef.current;
      const recovery = preservesProofOnSessionChange(previousPage);
      // An ended session cannot be restored through browser history.
      // An in-progress recovery proof keeps its own existing visit.
      choose(null, recovery ? previousPage : routePublic.continueAccount.id, null,
        recovery ? undefined : { replace: true, resetDraft: true });
      if (!recovery) {
        setExpired({ user: record.user, reason });
      }
    },
    onRestore: data => {
      const destination = pageRef.current;
      if (protectedPages.includes(destination) && !data.onboardingCompleted) {
        setFailure('');
        commitRoute(routePrivate.onboarding.id, { replace: true });
      } else if (pages[destination]?.layout === RouteGroup.Workspace) {
        // Confirmation makes the already-selected destination visible.
        // No navigation revision or second history entry is necessary.
        setFailure('');
        prepareRoute(destination);
      }
    },
    onFailure: setFailure,
  });
  const { selection, selectedRef } = identity;

  // A startup guest visit can follow another tab's successful login only
  // before the user starts an independent authentication journey. Explicit
  // add/switch commands and subsequent navigation advance existing revisions.
  // Record interaction, not form values or credentials.
  const startupGuest = !runtime.initialRecord &&
    (runtime.initialPage === routePublic.signIn.id || runtime.initialPage === routePublic.signUp.id) &&
    !runtime.hasStartupProof && requestedPage !== routePublic.signIn.id && requestedPage !== routePublic.signUp.id;
  const guestInteracted = useRef(false);
  useLayoutEffect(() => {
    if (!startupGuest) return;
    function markInteraction(event: Event) {
      if (event.target instanceof Element && event.target.closest('form')) guestInteracted.current = true;
    }
    const events = ['focusin', 'input', 'change', 'pointerdown', 'submit'];
    for (const type of events) document.addEventListener(type, markInteraction, true);
    return () => {
      for (const type of events) document.removeEventListener(type, markInteraction, true);
    };
  }, [startupGuest]);

  const candidates = useAppSelector(selectSessionCandidates);
  const busy = useAppSelector(selectBusy);
  useEffect(() => {
    if (!startupGuest || guestInteracted.current || busy || revision !== 0 || restoreRevision !== 0 ||
        page !== runtime.initialPage || !candidates.verifiedCandidates.length || candidates.candidatesPending) return;
    const state = store.getState();
    const current = selectNavigation(state);
    if (current.page !== runtime.initialPage || current.revision !== 0 ||
        selectRestoreRevision(state) !== 0 || selectSelectedSession(state) ||
        selectBusy(state) || selectExpired(state) || state.authentication.email ||
        state.operation.failure || state.operation.fieldIssue ||
        document.activeElement?.closest('form')) return;

    const inspected = selectSessionCandidates(state);
    const registered = records();
    // A new storage change may precede the next monitor refresh. Never choose
    // from a stale or ambiguous registry, even if one result was verified.
    if (inspected.candidatesPending || !inspected.verifiedCandidates.length ||
        registered.length !== inspected.available.length ||
        registered.some(record => !inspected.available.some(candidate =>
          sameRecord(candidate, record) && candidate.user.email === record.user.email))) return;

    if (registered.length === 1 && inspected.verifiedCandidates.length === 1 &&
        !inspected.candidateUnavailable && sameRecord(registered[0], inspected.verifiedCandidates[0])) {
      // Candidate inspection is not profile confirmation. The existing
      // selected-session restore validates identity before entering Account.
      choose(registered[0], routePrivate.account.id, null, { replace: true, resetDraft: true });
    } else {
      choose(null, routePublic.continueAccount.id, null, { replace: true, resetDraft: true });
    }
  }, [startupGuest, busy, page, revision, restoreRevision, candidates, runtime.initialPage, store, choose]);

  const perform = useAction({ checkSelected, navigate });

  // User commands belong to the visit and restore that rendered them.
  // Internal expiry and confirmed server outcomes use choose directly.
  const currentVisit = () => revisionRef.current === revision &&
    selectedRef.restoreRevision === restoreRevision && pageRef.current === page &&
    (selection ? sameRecord(selectedRef.current, selection) : !selectedRef.current);
  const canChangeAccount = () => currentVisit() && !selectBusy(store.getState()) &&
    !selectExpired(store.getState());

  function chooseForVisit(...args: Parameters<typeof choose>) {
    if (currentVisit()) return choose(...args);
  }

  async function acceptSession(data: unknown, current: Current) {
    let record: SessionRecord;
    let snapshot: ConfirmedProfile | null = null;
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
        choose(null, routePublic.continueAccount.id);
        setFailure(requestErrorMessage(err));
        throw err;
      }
      refreshRegistry();
      return staleOperation;
    }
    // A server-issued cookie may survive a route change. Register its metadata,
    // but never switch the user's current selection from a superseded operation.
    if (!current()) { refreshRegistry(); return staleOperation; }
    setStaySignedIn(false);
    setExpired(null);
    // accept() saved the candidate to localStorage, notifying other tabs.
    // Do not broadcast a second invalidation to this just-confirmed selection.
    choose(record, routePrivate.account.id, snapshot);
    setNotice('');
  }

  const currentChooser = () => currentVisit() && page === routePublic.continueAccount.id && !selectedRef.current;

  function retryCandidateCheck() {
    return perform(verifyCandidates, undefined, { isCurrent: currentChooser });
  }

  function continueSession(record: SessionRecord) {
    const current = currentChooser;
    // Admission must use the latest verification, not the rendered list.
    // A registry refresh may complete before the account button re-renders.
    const isCurrent = () => current() &&
      selectSessionCandidates(store.getState())
        .verifiedCandidates.some(candidate => sameRecord(candidate, record) && candidate.user.email === record.user.email);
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
        navigate(routePublic.signIn.id);
        setNotice(message('app.App.session_expired_sign_in_again'));
        return;
      }
      if (!current()) return staleOperation;
      const registered = recordByID(record.id);
      if (!registered || !sameRecord(registered, record) || registered.user.email !== record.user.email) {
        refreshRegistry();
        return staleOperation;
      }
      // Only the original chooser visit may resume the startup deep link.
      // A later account switch must not inherit a previous account's destination.
      const target = runtime.initialPage === routePublic.continueAccount.id &&
        revision === 0 && restoreRevision === 0 ? restoreTarget.current : null;
      choose(registered, target?.page ?? routePrivate.account.id, result.result,
        target ? { teamId: target.teamId, replace: true } : undefined);
    }, undefined, { isCurrent });
  }

  function signInRemembered(account: RememberedAccount) {
    if (!currentChooser() || !canChangeAccount()) return;
    // A remembered account is only an identifier hint, never session evidence.
    const saved = rememberedAccounts().find(item => item.id === account.id && item.email === account.email);
    if (!saved) { refreshRegistry(); return; }
    choose(null, routePublic.signIn.id, null, { restart: true, resetDraft: true });
    setEmail(saved.email);
    setStaySignedIn(false);
  }

  function openAccountChooser() {
    if (!canChangeAccount()) return;
    choose(null, routePublic.continueAccount.id);
  }

  function addAccount() {
    if (!canChangeAccount()) return;
    setEmail('');
    setStaySignedIn(false);
    choose(null, routePublic.signIn.id);
  }


  function resolveExpiredSession(expired: NonNullable<ReturnType<typeof selectExpired>>, action: 'sign-in' | 'another-account') {
    const state = store.getState();
    // The session is already invalid. Acknowledge that exact expiry, not
    // a new selection or another dialog, without making a logout request.
    if (selectExpired(state) !== expired || selectBusy(state) || selectSelectedSession(state)) return;
    const signIn = action === 'sign-in';
    const target = !signIn && (records().length || rememberedAccounts().length) ? routePublic.continueAccount.id : routePublic.signIn.id;
    choose(null, target, null, { replace: true, restart: true, resetDraft: true });
    setEmail(signIn && expired.reason !== 'email_changed' && expired.reason !== 'account_deleted'
      ? expired.user.email : '');
    setStaySignedIn(false);
  }

  async function afterMFADisabled(record: SessionRecord, current: Current) {
    // A committed mutation needs reconciliation even if its view unmounted.
    // Only its originating visit may choose the success destination.
    forgetInvalid(record, 'logout_all');
    if (current()) {
      choose(null, routePublic.signIn.id);
      setEmail(record.user.email);
      setNotice(message('app.App.two_factor_authentication_was_disabled'));
    } else if (sameRecord(selectedRef.current, record)) {
      await checkSelected(record, true);
    }
    publishSessionChange();
    await verifyCandidates();
  }

  // Only a confirmed server mutation and an admitted visit may use this
  // transition. Individual commands still own their session reconciliation.
  function requireSignIn(email: string, noticeKey: string) {
    setExpired(null);
    choose(null, routePublic.signIn.id, null, { replace: true, restart: true, resetDraft: true });
    setEmail(email);
    setNotice(message(noticeKey));
  }

  async function signInMethodChanged(record: SessionRecord, reason: 'google_linked' | 'google_unlinked', current: Current) {
    forgetInvalid(record, reason);
    if (current()) {
      requireSignIn(record.user.email, reason === 'google_linked'
        ? 'feedback.account-actions.googleLinked'
        : 'feedback.account-actions.googleUnlinked');
    } else if (sameRecord(selectedRef.current, record)) {
      // A superseded view cannot navigate, but a selected revoked session
      // still needs authoritative reconciliation.
      await checkSelected(record, true);
    }
    publishSessionChange();
    await verifyCandidates();
  }

  async function revokeAction(action: RevocationAction, id: string | null, isReady?: Current) {
    const record = selection;
    const current = () => currentVisit() && page === routePrivate.activeSessions.id && Boolean(record);
    const admitted = () => current() && (isReady?.() ?? true);
    return perform(async () => {
      const { sessionService } = await import('../services/sessionService.ts');
      if (!record || !admitted()) return staleOperation;
      if (action === 'one' && (!id || id === record.id)) return staleOperation;
      try {
        if (action === 'all') await sessionService.revokeAll(record.id);
        else if (action === 'others') await sessionService.revokeOthers(record.id);
        else if (action === 'one' && id) await sessionService.revokeSession(id, record.id);
        else return staleOperation;
      } catch (error) {
        // The target may have expired or been revoked elsewhere. A lost
        // response may also follow a committed write. Refresh evidence,
        // notify other tabs, and never retry the mutation automatically.
        if (isMutationOutcomeUnknown(error) || requestErrorCode(error) === 'session_not_found') {
          dispatch(baseApi.util.invalidateTags([{ type: 'Sessions', id: record.id }]));
          publishSessionChange();
          await verifyCandidates();
        }
        throw error;
      }
      if (action === 'all') {
        forgetInvalid(record, 'logout_all');
        if (current()) {
          choose(null, routePublic.continueAccount.id);
          setNotice(message('app.App.signed_out_everywhere'));
        } else if (sameRecord(selectedRef.current, record)) {
          await checkSelected(record, true);
        }
      }
      if (action !== 'all' && admitted()) {
        setNotice(message(action === 'others' ? 'app.App.other_sessions_revoked' : 'app.App.session_revoked'));
      }
      // Invalidate on the confirmed mutation, not after candidate inspection.
      dispatch(baseApi.util.invalidateTags([{ type: 'Sessions', id: record.id }]));
      publishSessionChange();
      await verifyCandidates();
    }, undefined, { isCurrent: admitted });
  }

  async function logout() {
    const record = selection;
    const current = () => currentVisit() && Boolean(record);
    return perform(async () => {
      const { sessionService } = await import('../services/sessionService.ts');
      if (!record || !current()) return staleOperation;
      await sessionService.logout(record.id);
      forgetInvalid(record, 'logout');
      if (current()) {
        choose(null, routePublic.continueAccount.id);
        setNotice(message('app.App.a_ang_xuat'));
      } else if (sameRecord(selectedRef.current, record)) {
        await checkSelected(record, true);
      }
      publishSessionChange();
    }, undefined, { isCurrent: current });
  }



  async function onPasswordReset(address: string, current: Current) {
    // A completed server mutation must reconcile revoked sessions even if
    // the user no longer owns the recovery screen.
    const record = selectedRef.current;
    // Publish the success transition before reconciliation can advance the
    // session revision. Do not re-admit the old visit after awaiting reads.
    if (current()) {
      requireSignIn(address, 'feedback.account-actions.passwordReset');
    }
    if (record && record.user.email === address) await checkSelected(record, false, true);
    await verifyCandidates();
    const saved = rememberedAccounts().find(account => account.email === address);
    if (saved && !records().some(item => item.user.email === address)) rememberAccount(saved, 'expired');
    refreshRegistry();
    publishSessionChange();
  }

  async function onPasswordChanged(record: SessionRecord, current: Current) {
    forgetInvalid(record, 'password_changed');
    if (current()) {
      requireSignIn(record.user.email, 'feedback.account-actions.passwordChanged');
    } else if (sameRecord(selectedRef.current, record)) {
      await checkSelected(record, true);
    }
    publishSessionChange();
    await verifyCandidates();
  }

  function onAccountDeleted(record: SessionRecord, current: Current) {
    for (const candidate of records()) {
      if (candidate.user.id === record.user.id) removeRecord(candidate);
    }
    removeRememberedAccounts(account => account.id === record.user.id || account.email === record.user.email);
    if (current()) {
      choose(null, routePublic.signIn.id);
      setEmail('');
      setExpired(null);
      setNotice(message('feedback.account-actions.your_account_was_permanently_deleted'));
    } else refreshRegistry();
    publishSessionChange();
  }

  async function onEmailChanged(result: EmailChangeResult, current: Current) {
    forgetInvalid(result.record, 'email_changed');
    if (current() && (!selectedRef.current || sameRecord(selectedRef.current, result.record))) {
      requireSignIn(result.email, 'feedback.account-actions.emailChanged');
    } else if (sameRecord(selectedRef.current, result.record)) {
      await checkSelected(result.record, true);
    }
    publishSessionChange();
    await verifyCandidates();
    const replacement = records().find(item => item.user.id === result.record.user.id && item.user.email === result.email);
    rememberAccount({ ...result.record.user, email: result.email }, replacement ? 'active' : 'expired', true);
    refreshRegistry();
  }

  function onProfileSaved(record: SessionRecord | null, data: ConfirmedProfile, origin: string) {
    if (!record || !currentVisit() || !applyProfile(record, data, restoreRevision)) return;
    commitRoute(origin === routePrivate.profile.id ? routePrivate.profile.id : routePrivate.account.id);
    setNotice(message('feedback.account-actions.profile_saved'));
    return data;
  }



  // Commands deliberately keep their originating route/session captures.
  // Do not substitute callbacks from a later render.
  const actions = {
    choose: chooseForVisit, checkSelected, verifyCandidates,
    retrySelection: () => { if (canChangeAccount()) retrySelection(); },
    openAccountChooser, addAccount, signInRemembered, resolveExpiredSession,
    continueSession, retryCandidateCheck, acceptSession, logout, afterMFADisabled, revokeAction, signInMethodChanged,
    onPasswordReset, onPasswordChanged, onAccountDeleted, onEmailChanged, onProfileSaved,
  };

  return { actions };
}
