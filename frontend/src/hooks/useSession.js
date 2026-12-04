import { message,requestErrorMessage } from '../core/i18n/index.js';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useSession as useSelectedSession } from '../redux/hooks.js';
import { selectSession, receiveProfile } from '../redux/slices/session.slice.js';
import { isSessionInvalid } from '../core/http/error.js';
import { records, selectRecord, saveRecord, sameRecord, sessionKey, matchesProfile } from '../core/session/session-store.js';
import { rememberAccount } from '../core/session/remembered-accounts.js';
import { isActivityPage, inspectsCandidates } from '../routes/pages.js';
import { routePublic } from '../config/routes.config.js';

// React owns presentation state; the injected runtime owns transport and browser lifecycle.
// A stable ref ensures long-lived listeners call the latest presentation callbacks.
export function useSession({ sessionRuntime, page, pageRef, routeRevision, revisionRef, ...handlers }) {
  const callbacks = useRef(handlers);
  useLayoutEffect(() => { callbacks.current = handlers; });
  const dispatch = useDispatch();
  const { selection, selectedRef, profile, user } = useSelectedSession();
  const selectionIdentity = sessionKey(selection);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [available, setAvailable] = useState(records);
  const [candidateCheck,setCandidateCheck]=useState(null);
  const candidateRevision=useRef(0);
  const verifiedProfile = useRef(null);
  const [connection, setConnection] = useState('online');

  function refreshRegistry() {
    const next=records();
    // Registry reads need not render App again when no visible metadata changed.
    setAvailable(previous=>previous.length===next.length && previous.every((record,index)=>
      sameRecord(record,next[index]) && record.user.email===next[index].user.email &&
      record.user.displayName===next[index].user.displayName) ? previous : next);
  }

  // Profile data is authoritative only after a server read for the selected
  // session. Update presentation metadata, never credential or session identity.
  function applyProfile(record, data) {
    if (!sameRecord(selectedRef.current, record)) return false;
    if (!matchesProfile(record, data)) {
      expire(record);
      return false;
    }
    let current = selectedRef.current;
    if (current.user.displayName !== data.user.displayName) {
      current = { ...current, user: { ...current.user, displayName: data.user.displayName } };
      saveRecord(current);
      selectRecord(current);
    }
    verifiedProfile.current = record;
    dispatch(receiveProfile(current, data));
    rememberAccount(data.user, 'active');
    refreshRegistry();
    return true;
  }

  function choose(record, nextPage = routePublic.loading.id, snapshot = null) {
    // A new selection/chooser visit must not reuse an earlier UI inspection.
    candidateRevision.current++;
    setCandidateCheck(null);
    selectRecord(record);
    verifiedProfile.current = null;
    dispatch(selectSession(record));
    setRestoreAttempt(attempt => attempt + 1);
    setConnection('online');
    callbacks.current.onSelect(nextPage);
    if (record && snapshot) {
      // applyProfile owns the registry refresh for a successful snapshot.
      if (applyProfile(record, snapshot)) callbacks.current.onRestore(snapshot);
      return;
    }
    refreshRegistry();
  }

  function forgetInvalid(record, reason) {
    sessionRuntime.forget(record, reason);
    refreshRegistry();
  }

  function expire(record, reason = 'unknown_or_invalid') {
    forgetInvalid(record, reason);
    if (!sameRecord(selectedRef.current, record)) return;
    callbacks.current.onExpire(record, reason);
  }

  async function checkSelected(record, confirmedUnauthorized = false, fresh = false) {
    const result = await sessionRuntime.inspect(record, { fresh: fresh || confirmedUnauthorized });
    if (result.kind === 'valid') {
      if (sameRecord(selectedRef.current, record)) setConnection('online');
      return result.result;
    }
    if (result.kind === 'invalid') expire(record, result.reason);
    else if (sameRecord(selectedRef.current, record)) setConnection('unavailable');
    return null;
  }

  async function verifyCandidates(fresh = true) {
    const revision=++candidateRevision.current;
    const origin=pageRef.current;
    const routeRevision=revisionRef.current;
    const results=await sessionRuntime.verifyCandidates({ current: () => selectedRef.current, onInvalid: sessionRuntime.forget, fresh });
    refreshRegistry();
    if(revision===candidateRevision.current&&revisionRef.current===routeRevision&&pageRef.current===origin){
      setCandidateCheck(previous=>previous?.page===origin && previous.routeRevision===routeRevision && previous.results.length===results.length &&
        previous.results.every((item,index)=>sameRecord(item.record,results[index].record) && item.kind===results[index].kind)
        ? previous : {page:origin,routeRevision,results});
    }
  }

  useEffect(() => {
    if (!selection) return;
    const record = selection;
    // A freshly confirmed selection is applied synchronously in choose().
    // Initial reload and explicit retry still require a server snapshot.
    if (sameRecord(verifiedProfile.current, record)) return;
    const controller = new AbortController();
    let active = true;
    async function loadProfile() {
      const result = await sessionRuntime.inspectProfile(record, { signal: controller.signal });
      if (!active || !sameRecord(selectedRef.current, record)) return;
      if (result.kind === 'invalid') {
        expire(record, result.reason);
        return;
      }
      if (result.kind === 'unavailable') {
        if (result.sessionUnavailable) setConnection('unavailable');
        const err = result.error;
        callbacks.current.onFailure(result.profileInconsistent
          ? message('feedback.useSession.could_not_load_profile_retry')
          : requestErrorMessage(err));
        return;
      }
      if (!applyProfile(record, result.result)) return;
      callbacks.current.onRestore(result.result);
      setConnection('online');
    }
    void loadProfile().catch(() => {
      if (!active || !sameRecord(selectedRef.current, record)) return;
      setConnection('unavailable');
      callbacks.current.onFailure(message('feedback.useSession.could_not_load_profile_retry'));
    });
    return () => { active = false; controller.abort(); };
  // A metadata update is not a new selection or a restore request.
  }, [selectionIdentity, restoreAttempt]);

  useEffect(() => sessionRuntime.monitor({
    // Restore owns the first verification. Polling starts only once it succeeds.
    current: () => sameRecord(verifiedProfile.current, selectedRef.current) ? selectedRef.current : null,
    checkSelected,
    checkCandidates: verifyCandidates,
    shouldCheckCandidates: () => inspectsCandidates(pageRef.current)&&!selectedRef.current,
    onRegistryChange: refreshRegistry,
  }), []);

  useEffect(() => {
    if (inspectsCandidates(page)&&!selectedRef.current) void verifyCandidates(false);
  }, [page,restoreAttempt,routeRevision]);

  useEffect(() => sessionRuntime.trackActivity({
    current: () => selectedRef.current,
    enabled: () => sameRecord(verifiedProfile.current, selectedRef.current) && isActivityPage(pageRef.current),
    onError: (record, error) => {
      if (isSessionInvalid(error)) return checkSelected(record, true);
      else if (sameRecord(selectedRef.current, record)) setConnection('unavailable');
    },
  }), []);


  const { verifiedCandidates, candidateUnavailable, candidatesPending } = useMemo(() => {
    const inspected = candidateCheck?.page === page && candidateCheck.routeRevision === routeRevision
      ? candidateCheck.results : [];
    return {
      verifiedCandidates: available.filter(record => inspected.some(item => item.kind === 'valid' && sameRecord(item.record, record))),
      candidateUnavailable: available.some(record => inspected.some(item => item.kind === 'unavailable' && sameRecord(item.record, record))),
      candidatesPending: available.some(record => !inspected.some(item => sameRecord(item.record, record))),
    };
  }, [available, candidateCheck, page, routeRevision]);
  return { selection, selectedRef, session: selection?.id || '', user, profile, available, verifiedCandidates, candidateUnavailable, candidatesPending, connection,
    choose, applyProfile, forgetInvalid, expire, checkSelected, verifyCandidates, refreshRegistry,
    retrySelection: () => {
      if (!selectedRef.current) return;
      verifiedProfile.current = null;
      setRestoreAttempt(attempt => attempt + 1);
    } };
}
