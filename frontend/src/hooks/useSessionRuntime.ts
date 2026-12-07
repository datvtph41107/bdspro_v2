import { message,requestErrorMessage } from '../core/i18n/index.js';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector, useAppStore, useSessionSelection } from '../redux/hooks.ts';
import { useMountedRef } from './useMountedRef.ts';
import { selectSession, retryProfile, receiveProfile, receiveCandidates, receiveCandidateCheck, setConnection, selectRestoreRevision, selectSessionConfirmed } from '../redux/slices/session.slice.ts';
import { isSessionInvalid } from '../core/http/error.ts';
import { records, selectRecord, saveRecord, sameRecord, matchesProfile } from '../core/session/sessionStorage.ts';
import { baseApi } from '../redux/api/baseApi.ts';
import { isActivityPage, routePublic, routePrivate } from '../config/routes.config.ts';
import { prepareRouteWhileVerifying } from '../routes/routeModules.ts';

import type { AppRuntime } from '../app/bootstrap.ts';
import type { SessionRecord } from '../core/session/sessionStorage.ts';
import type { ConfirmedProfile } from '../schemas/account.schema.ts';
import type { MessageValue } from '../core/i18n/message.js';
import type { RouteOptions, useRouteNavigation } from '../routes/useRouteNavigation.ts';

type SelectionOptions = RouteOptions & { resetDraft?: boolean };
type SessionRuntimeOptions = Pick<ReturnType<typeof useRouteNavigation>, 'page' | 'pageRef' | 'revisionRef'> & {
  sessionRuntime: AppRuntime['sessionRuntime'];
  routeRevision: number;
  onSelect: (page: string, options?: SelectionOptions) => void;
  onExpire: (record: SessionRecord, reason: string) => void;
  onRestore: (profile: ConfirmedProfile) => void;
  onFailure: (failure: MessageValue) => void;
};

function inspectsCandidates(page: string) {
  return page === routePublic.signIn.id || page === routePublic.continueAccount.id;
}

// Redux owns presentation state; the injected runtime owns transport and browser lifecycle.
// A stable ref ensures long-lived listeners call the latest presentation callbacks.
export function useSessionRuntime({ sessionRuntime, page, pageRef, routeRevision, revisionRef, ...handlers }: SessionRuntimeOptions) {
  const mounted = useMountedRef();
  const callbacks = useRef(handlers);
  useLayoutEffect(() => { callbacks.current = handlers; });
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const identity = useSessionSelection();
  const { selection, selectedRef, selectionKey: selectionIdentity } = identity;
  const restoreRevision = useAppSelector(selectRestoreRevision);
  const candidateRevision=useRef(0);

  function refreshRegistry() {
    if (mounted.current) dispatch(receiveCandidates(records()));
  }

  // Profile data is authoritative only after a server read for the selected
  // session. Update presentation metadata, never credential or session identity.
  function isSelectionCurrent(record: SessionRecord | null, revision: number) {
    return mounted.current && selectRestoreRevision(store.getState()) === revision &&
      sameRecord(selectedRef.current, record);
  }

  function applyProfile(record: SessionRecord, data: ConfirmedProfile, revision: number) {
    if (!isSelectionCurrent(record, revision)) return false;
    let current = selectedRef.current;
    if (!current || !matchesProfile(current, data)) {
      expire(record);
      return false;
    }
    if (current.user.displayName !== data.user.displayName) {
      current = { ...current, user: { ...current.user, displayName: data.user.displayName } };
    }
    // Rebuild missing registry metadata after an authoritative profile read.
    saveRecord(current);
    selectRecord(current);
    dispatch(receiveProfile(current, data, revision));
    if (!isSelectionCurrent(record, revision) || !selectSessionConfirmed(store.getState())) return false;
    refreshRegistry();
    return isSelectionCurrent(record, revision);
  }

  function choose(record: SessionRecord | null, nextPage: string = record ? routePrivate.account.id : routePublic.signIn.id, snapshot: ConfirmedProfile | null = null, routeOptions?: SelectionOptions) {
    // A new selection/chooser visit must not reuse an earlier UI inspection.
    if (!mounted.current) return;
    candidateRevision.current++;
    const revision = selectRestoreRevision(store.getState()) + 1;
    selectRecord(record);
    dispatch(selectSession(record));
    if (!mounted.current || selectRestoreRevision(store.getState()) !== revision) return;
    callbacks.current.onSelect(nextPage, routeOptions);
    if (record && snapshot) {
      // applyProfile owns the registry refresh for a successful snapshot.
      if (applyProfile(record, snapshot, revision)) callbacks.current.onRestore(snapshot);
      return;
    }
    refreshRegistry();
  }

  function forgetInvalid(record: SessionRecord) {
    sessionRuntime.forget(record);
    refreshRegistry();
  }

  function expire(record: SessionRecord, reason = 'unknown_or_invalid') {
    const revision = selectedRef.restoreRevision;
    forgetInvalid(record);
    if (!isSelectionCurrent(record, revision)) return;
    callbacks.current.onExpire(record, reason);
  }

  async function checkSelected(record: SessionRecord, confirmedUnauthorized = false, fresh = false, active = () => true) {
    if (!mounted.current || !active()) return null;
    const revision = selectRestoreRevision(store.getState());
    const current = () => isSelectionCurrent(record, revision);
    const result = await sessionRuntime.inspect(record, { fresh: fresh || confirmedUnauthorized });
    if (!mounted.current || !active()) return null;
    if (result.kind === 'valid') {
      if (current()) dispatch(setConnection('online'));
      return result.result;
    }
    if (result.kind === 'invalid') {
      if (current()) expire(record, result.reason);
      else if (!sameRecord(selectedRef.current, record)) forgetInvalid(record);
      // A new restore of the same identity owns its own fresh confirmation.
    } else if (current()) dispatch(setConnection('unavailable'));
    return null;
  }

  async function verifyCandidates(fresh = true, active = () => true, signal?: AbortSignal) {
    if (!mounted.current || !active() || signal?.aborted) return;
    const revision=++candidateRevision.current;
    const origin = pageRef.current;
    const routeRevision = revisionRef.current;
    const restore = selectedRef.restoreRevision;
    const current = () => active() && !signal?.aborted && mounted.current && revision === candidateRevision.current &&
      revisionRef.current === routeRevision && pageRef.current === origin &&
      selectedRef.restoreRevision === restore;
    let results: Awaited<ReturnType<AppRuntime['sessionRuntime']['verifyCandidates']>>;
    let discoveryUnavailable = false;
    try {
      const options = {
        current: () => selectedRef.current,
        active: current,
        onInvalid: (record: SessionRecord) => { if (current()) sessionRuntime.forget(record); },
        fresh,
      };
      // Discover all browser credentials, including those missing from a
      // partially populated registry. Discovery never authorizes a selection.
      let discovered: SessionRecord[] = [];
      if (inspectsCandidates(origin) && !selectedRef.current) {
        try { discovered = await sessionRuntime.recoverCandidates(current, signal); }
        catch { discoveryUnavailable = true; }
      }
      if (!current()) return;
      // Reuse only fresh discovery evidence from this check. Unlisted local
      // candidates still need independent inspection (including cookie cleanup).
      results = await sessionRuntime.verifyCandidates({ ...options, discovered });
    } catch {
      // A local reconciliation failure is not evidence of invalid credentials.
      // Keep surviving candidates and expose a retry instead of a stuck chooser.
      if (!current()) return;
      console.warn('BDSPro: candidate verification failed.');
      results = records().filter(record => !sameRecord(selectedRef.current, record))
        .map(record => ({ record, kind: 'unavailable' as const }));
    }
    if (!current()) return;
    refreshRegistry();
    if (current()) dispatch(receiveCandidateCheck(origin, routeRevision, restore, results, discoveryUnavailable));
  }

  useEffect(() => {
    if (!selection) return;
    const record = selection;
    // A freshly confirmed selection is applied synchronously in choose().
    // Initial reload and explicit retry still require a server snapshot.
    const state = store.getState();
    if (selectRestoreRevision(state) !== restoreRevision || !sameRecord(selectedRef.current, record)) return;
    if (selectSessionConfirmed(state)) return;
    const controller = new AbortController();
    let active = true;
    // A same-record reselection or retry invalidates the older attempt
    // synchronously, even before React runs this effect's cleanup.
    const current = () => active && isSelectionCurrent(record, restoreRevision);
    async function loadProfile() {
      const pending = sessionRuntime.inspectProfile(record, { signal: controller.signal });
      // Start the authoritative read first. Static code can overlap it, but
      // no private UI or workspace read is admitted before confirmation.
      prepareRouteWhileVerifying(pageRef.current);
      const result = await pending;
      if (!current()) return;
      if (result.kind === 'invalid') {
        expire(record, result.reason);
        return;
      }
      if (result.kind === 'unavailable') {
        if (result.sessionUnavailable) dispatch(setConnection('unavailable'));
        const err = result.error;
        callbacks.current.onFailure(result.profileInconsistent
          ? message('feedback.useSession.could_not_load_profile_retry')
          : requestErrorMessage(err));
        return;
      }
      if (!applyProfile(record, result.result, restoreRevision)) return;
      dispatch(setConnection('online'));
      if (current()) callbacks.current.onRestore(result.result);
    }
    void loadProfile().catch(() => {
      if (!current()) return;
      dispatch(setConnection('unavailable'));
      callbacks.current.onFailure(message('feedback.useSession.could_not_load_profile_retry'));
    });
    return () => { active = false; controller.abort(); };
  // A metadata update is not a new selection or a restore request.
  }, [selectionIdentity, restoreRevision]);

  useEffect(() => sessionRuntime.monitor({
    // Restore owns the first verification. Polling starts only once it succeeds.
    current: () => selectSessionConfirmed(store.getState()) ? selectedRef.current : null,
    checkSelected,
    checkCandidates: verifyCandidates,
    shouldCheckCandidates: () => inspectsCandidates(pageRef.current)&&!selectedRef.current,
    onRegistryChange: (refreshSessions) => {
      refreshRegistry();
      // Only the visible Active Sessions read is refreshed by external
      // browser hints. Other routes retain their existing read lifecycle.
      const record = selectedRef.current;
      if (refreshSessions && mounted.current && record &&
          document.visibilityState !== 'hidden' &&
          pageRef.current === routePrivate.activeSessions.id &&
          selectSessionConfirmed(store.getState())) {
        dispatch(baseApi.util.invalidateTags([{ type: 'Sessions', id: record.id }]));
      }
    },
  }), []);

  useEffect(() => {
    const controller = new AbortController();
    if (inspectsCandidates(page) && !selectedRef.current) {
      void verifyCandidates(false, () => !controller.signal.aborted, controller.signal);
    }
    return () => controller.abort();
  }, [page, restoreRevision, routeRevision]);

  useEffect(() => sessionRuntime.trackActivity({
    current: () => selectedRef.current,
    currentRevision: () => selectedRef.restoreRevision,
    enabled: () => selectSessionConfirmed(store.getState()) && isActivityPage(pageRef.current),
    onError: (record, error, revision) => {
      if (!isSelectionCurrent(record, revision)) return;
      if (isSessionInvalid(error)) return checkSelected(record, true);
      dispatch(setConnection('unavailable'));
    },
  }), []);


  return { identity, restoreRevision,
    choose, applyProfile, forgetInvalid, checkSelected, verifyCandidates, refreshRegistry,
    retrySelection: () => {
      if (isSelectionCurrent(selection, restoreRevision) && revisionRef.current === routeRevision &&
          pageRef.current === page && !selectSessionConfirmed(store.getState())) {
        callbacks.current.onFailure('');
        dispatch(retryProfile());
      }
    } };
}
