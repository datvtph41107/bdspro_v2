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
import { readRoute } from '../routes/location.ts';
import { records, recordByID, removeRecord, sameRecord, sameCandidate, publishSessionChange, readLastRoute } from '../core/session/sessionStorage.ts';

import type { AppRuntime } from './bootstrap.ts';
import type { SessionRecord } from '../core/session/sessionStorage.ts';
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
      selectBusy(state) || selectExpired(state) || selectSelectedSession(state)) return false;
  return selectSessionCandidates(state).chooserEmpty;
}

// Session lifecycle and reconciliation after committed identity mutations.
// Never stores a password, OTP or OAuth proof.
export function useSessionController({
  runtime, page, pageRef, revision, revisionRef, commitRoute, navigate,
  clearProof,
}: SessionControllerOptions) {
  const { requestedPage, requestedTeamId, requestedWorkspaceId, sessionRuntime } = runtime;
  // Retain a requested private destination during neutral browser recovery.
  const restoreTarget = useRef(
    runtime.initialPage === routePublic.continueAccount.id && requestedPage && protectedPages.includes(requestedPage)
      ? { page: requestedPage, teamId: requestedTeamId, workspaceId: requestedWorkspaceId }
      : null,
  );
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const { setEmail, setStaySignedIn } = useMemo(() => bindActionCreators({
    setEmail: updateEmail, setStaySignedIn: updateStaySignedIn,
  }, dispatch), [dispatch]);
  const { setNotice, setFailure } = useFeedbackActions();
  const leaveChooser = useAppSelector(shouldLeaveChooser);
  useLayoutEffect(() => {
    // Resolve an empty chooser before painting an intermediate screen.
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
      if ((protectedPages.includes(destination) || destination === routePublic.continueAccount.id || destination === routePrivate.switchAccount.id) && !data.onboardingCompleted) {
        setFailure('');
        commitRoute(routePrivate.onboarding.id, { replace: true });
      } else if (pages[destination]?.layout === RouteGroup.Workspace || destination === routePublic.continueAccount.id || destination === routePrivate.switchAccount.id) {
        // Confirmation makes the already-selected destination visible.
        // No navigation revision or second history entry is necessary.
        // Reconcile the actual URL as well: a successful profile must not
        // leave a stale guest address after a full-document restore.
        const target = selectNavigation(store.getState());
        setFailure('');
        prepareRoute(destination);
        commitRoute(destination, { replace: true, teamId: target.teamId, workspaceId: target.workspaceId });
      }
    },
    onFailure: setFailure,
  });
  const { selection, selectedRef } = identity;

  // Discovery yields zero or one browser-wide identity. No account picker
  // can choose a different credential; a confirmed profile is still required.
  const browserRestoreReady = useAppSelector(state => {
    const route=selectNavigation(state).page;
    if (selectSelectedSession(state) || selectBusy(state) ||
        (route!==routePublic.signIn.id && route!==routePublic.continueAccount.id)) return false;
    const candidates=selectSessionCandidates(state);
    return candidates.verifiedCandidates.length===1 && !candidates.candidatesPending && !candidates.candidateUnavailable;
  });
  useEffect(() => {
    if (!browserRestoreReady) return;
    const state=store.getState();
    const route=selectNavigation(state).page;
    const candidates=selectSessionCandidates(state);
    if (selectSelectedSession(state)||selectBusy(state)||candidates.verifiedCandidates.length!==1||
        candidates.candidatesPending||candidates.candidateUnavailable||
        (route!==routePublic.signIn.id&&route!==routePublic.continueAccount.id)) return;
    const record=candidates.verifiedCandidates[0];
    if (!sameCandidate(recordByID(record.id),record)) return;
    const target=restoreTarget.current;
    choose(record,target?.page??routePrivate.account.id,null,
      target?{teamId:target.teamId,workspaceId:target.workspaceId,replace:true}:{replace:true,resetDraft:true});
  }, [browserRestoreReady, page, revision, restoreRevision, store, choose]);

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
      if (current() && isRequestTimeout(err) && !selection) { refreshRegistry(); throw err; }
      // The server may already have replaced A's credential with B's.
      // Do not keep rendering A as confirmed after an uncertain acceptance.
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
    // Notify other documents only after the confirmed identity is adopted.
    choose(record, routePrivate.account.id, snapshot);
    publishSessionChange();
    setNotice('');
  }

  function retryCandidateCheck() {
    // Recovery is an authoritative read, not a user-issued login.
    return perform(() => verifyCandidates(), undefined, {
      isCurrent: () => currentVisit() && !selectedRef.current,
    });
  }

  function switchAccount() {
    if (!canChangeAccount() || !selection) return;
    navigate(routePublic.continueAccount.id);
  }

  function startAccountSwitch(email = '') {
    if (!canChangeAccount() || !selection) return;
    setEmail(email);
    navigate(routePrivate.switchAccount.id);
  }

  function resumeWorkspace() {
    if (!canChangeAccount() || !selection) return;
    const path = readLastRoute(selection);
    const route = path ? readRoute(path) : null;
    if (route?.page && protectedPages.includes(route.page)) navigate(route.page, {teamId:route.teamId,workspaceId:route.workspaceId});
    else navigate(routePrivate.account.id);
  }

  function resolveExpiredSession(expired: NonNullable<ReturnType<typeof selectExpired>>, action: 'sign-in' | 'another-account') {
    const state = store.getState();
    // The session is already invalid. Acknowledge that exact expiry, not
    // a new selection or another dialog, without making a logout request.
    if (selectExpired(state) !== expired || selectBusy(state) || selectSelectedSession(state)) return;
    const signIn = action === 'sign-in';
    const target = signIn ? routePublic.signIn.id : routePublic.continueAccount.id;
    choose(null, target, null, { replace: true, restart: true, resetDraft: true });
    setEmail(signIn && expired.reason !== 'email_changed' && expired.reason !== 'account_deleted'
      ? expired.user.email : '');
    setStaySignedIn(false);
  }

  async function afterMFADisabled(record: SessionRecord, current: Current) {
    // A committed mutation needs reconciliation even if its view unmounted.
    // Only its originating visit may choose the success destination.
    forgetInvalid(record);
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
    forgetInvalid(record);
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
        forgetInvalid(record);
        if (current()) {
          // Do not erase a concurrently established new browser identity.
          choose(null, routePublic.continueAccount.id, null, { replace: true, resetDraft: true });
          setEmail('');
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
      forgetInvalid(record);
      if (current()) {
        choose(null, routePublic.signIn.id, null, { replace: true, resetDraft: true });
        setEmail('');
        setStaySignedIn(false);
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
    refreshRegistry();
    publishSessionChange();
  }

  async function onPasswordChanged(record: SessionRecord, current: Current) {
    forgetInvalid(record);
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
    if (current()) {
      choose(null, routePublic.signIn.id);
      setEmail('');
      setExpired(null);
      setNotice(message('feedback.account-actions.your_account_was_permanently_deleted'));
    } else refreshRegistry();
    publishSessionChange();
  }

  async function onEmailChanged(result: EmailChangeResult, current: Current) {
    forgetInvalid(result.record);
    if (current() && (!selectedRef.current || sameRecord(selectedRef.current, result.record))) {
      requireSignIn(result.email, 'feedback.account-actions.emailChanged');
    } else if (sameRecord(selectedRef.current, result.record)) {
      await checkSelected(result.record, true);
    }
    publishSessionChange();
    await verifyCandidates();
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
    switchAccount, startAccountSwitch, resumeWorkspace, resolveExpiredSession,
    retryCandidateCheck, acceptSession, logout, afterMFADisabled, revokeAction, signInMethodChanged,
    onPasswordReset, onPasswordChanged, onAccountDeleted, onEmailChanged, onProfileSaved,
  };

  return { actions };
}
