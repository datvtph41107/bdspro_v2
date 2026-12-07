import { sessionConfig } from '../../config/session.config.ts';
import { isObject } from '../http/contract.ts';
import type { SessionRecord, SessionIdentity, ProfileIdentity } from './sessionStorage.ts';
import { isSessionInvalid } from '../http/error.ts';
import { records, recordByID, sessionMetadata, saveRecord, removeRecord, sameRecord, sameCandidate, sameSessionMetadata, candidateKey, sessionKey, matchesSession, matchesProfile, subscribeSessionChanges } from './sessionStorage.ts';

type Inspection<T> =
  | { kind: 'valid'; result: T }
  | { kind: 'invalid'; reason?: string; error?: unknown }
  | { kind: 'unavailable'; error: unknown; profileInconsistent?: boolean; sessionUnavailable?: boolean };

type Entry<T> = { promise: Promise<Inspection<T>>; pending: boolean };
type InspectionGroup<T> = { latest: Entry<T>; active: number };
type CurrentRecord = () => SessionRecord | null | undefined;
type RuntimeOperations<S, P> = {
  discoverSessions: (options?: { signal?: AbortSignal }) => Promise<SessionRecord[]>;
  readSession: (id: string) => Promise<S>;
  readProfile: (id: string, options: { signal?: AbortSignal }) => Promise<P>;
  sendActivity: (id: string, current: () => boolean) => Promise<unknown>;
};
type MonitorOptions = {
  current: CurrentRecord;
  checkSelected: (record: SessionRecord, confirmedUnauthorized: boolean, fresh: boolean, active: () => boolean) => unknown;
  checkCandidates: (fresh: boolean, active: () => boolean, signal: AbortSignal) => unknown;
  shouldCheckCandidates: () => boolean;
  onRegistryChange: (refreshSessions: boolean) => void;
};

// Inject server operations; the core never imports React, routes or services.
export function createSessionRuntime<S extends { session: SessionIdentity }, P extends ProfileIdentity>(
  { discoverSessions, readSession, readProfile, sendActivity }: RuntimeOperations<S, P>,
) {
  const inspections = new Map<string, InspectionGroup<S>>();

  async function read(record: SessionRecord): Promise<Inspection<S>> {
    try {
      const result = await readSession(record.id);
      return matchesSession(record, result.session)
        ? { kind: 'valid', result }
        : { kind: 'invalid', reason: 'unknown_or_invalid' };
    } catch (error) {
      if (!isSessionInvalid(error)) return { kind: 'unavailable', error };
      const body = isObject(error) ? error.body : undefined;
      const reason = isObject(body) && typeof body.reason === 'string' ? body.reason : undefined;
      return { kind: 'invalid', reason, error };
    }
  }

  // Deduplicate pending reads for the exact candidate identity. Retain the
  // latest entry until older waiters settle, even if its own read completed.
  // A new call never reuses a completed result as authentication evidence.
  function inspect(record: SessionRecord, { fresh = false } = {}): Promise<Inspection<S>> {
    const key = sessionKey(record);
    const existing = inspections.get(key);
    if (existing?.latest.pending && !fresh) return existing.latest.promise;
    const entry: Entry<S> = { promise: read(record), pending: true };
    const group: InspectionGroup<S> = existing ?? { latest: entry, active: 0 };
    inspections.set(key, group);
    group.latest = entry;
    group.active++;
    entry.promise = entry.promise.then(async result => {
      while (group.latest !== entry) {
        const latest = group.latest;
        const replacement = await latest.promise;
        if (group.latest === latest) return replacement;
      }
      return result;
    }).finally(() => {
      entry.pending = false;
      if (--group.active === 0 && inspections.get(key) === group) inspections.delete(key);
    });
    return entry.promise;
  }

  // No completed-result cache. A selected profile always comes from a new
  // server read, including when a browser session candidate was just inspected.
  async function inspectProfile(record: SessionRecord, { signal }: { signal?: AbortSignal } = {}): Promise<Inspection<P>> {
    try {
      const result = await readProfile(record.id, { signal });
      return matchesProfile(record, result)
        ? { kind: 'valid', result }
        : { kind: 'invalid', reason: 'unknown_or_invalid' };
    } catch (error) {
      if (signal?.aborted || !isSessionInvalid(error)) return { kind: 'unavailable', error };
      // Only a fresh session-status response can establish the revocation reason.
      const status = await inspect(record, { fresh: true });
      if (status.kind === 'invalid') return status;
      return { kind: 'unavailable', error: status.kind === 'unavailable' ? status.error : error,
        profileInconsistent: status.kind === 'valid', sessionUnavailable: status.kind === 'unavailable' };
    }
  }

  function forget(record: SessionRecord) {
    removeRecord(record);
  }

  async function accept(
    data: unknown,
    confirm: (record: SessionRecord) => Promise<Inspection<unknown>> = record => inspect(record, { fresh: true }),
  ) {
    if (!isObject(data) || data.transport !== 'cookie' || !isObject(data.session) || !isObject(data.user)) {
      throw new Error('cookie_transport_unavailable');
    }
    const record = sessionMetadata({ ...data.session, user: data.user });
    if (!record) throw new Error('Invalid session response');
    saveRecord(record);
    // A failed confirmation may follow successful cookie issuance; only
    // proven invalidity removes the candidate. The UI supplies a fresh
    // profile confirmation so the first authenticated read is not repeated.
    const confirmation = await confirm(record);
    if (confirmation.kind === 'invalid') {
      removeRecord(record);
      throw confirmation.error ?? new Error('session_identity_mismatch');
    }
    if (confirmation.kind === 'unavailable') throw confirmation.error;
    return record;
  }

  // A successful discovery response is server evidence for chooser rows,
  // not for admission to private pages. A fresh selected-profile read is
  // still mandatory. Ignore responses from superseded visits.
  async function recoverCandidates(active: () => boolean, signal?: AbortSignal) {
    if (!active() || signal?.aborted) return [];
    const discovered = await discoverSessions({ signal });
    if (!active() || signal?.aborted) return [];
    const verified: SessionRecord[] = [];
    for (const record of discovered) {
      const metadata = sessionMetadata(record);
      if (!metadata) continue;
      const existing = recordByID(metadata.id);
      if (!sameSessionMetadata(existing, metadata)) saveRecord(metadata);
      verified.push(metadata);
    }
    return verified;
  }

  async function verifyCandidates({ current, onInvalid, active, fresh = false, discovered = [] }: {
    current: CurrentRecord;
    onInvalid: (record: SessionRecord, reason?: string) => void;
    active: () => boolean;
    fresh?: boolean;
    discovered?: readonly SessionRecord[];
  }) {
    const candidates = records();
    const discoveryEvidence = new Set(discovered.map(candidateKey));
    const results: { record: SessionRecord; kind: Inspection<S>['kind'] }[] = [];
    function registeredCandidate(record: SessionRecord) {
      if (!active() || sameRecord(current(), record)) return null;
      const registered = recordByID(record.id);
      return registered && sameCandidate(registered, record) ? registered : null;
    }
    // Bound each batch without adding a queue or a second caching engine.
    // Superseded batches stop admitting new reads; pending inspections may
    // still be shared or superseded by a new authoritative inspection.
    for (let offset = 0; offset < candidates.length && active(); offset += sessionConfig.candidateConcurrency) {
      const batch = await Promise.all(candidates.slice(offset, offset + sessionConfig.candidateConcurrency)
        .map(async record => {
          const candidate = registeredCandidate(record);
          if (!candidate) return null;
          // Discovery already verified this exact credential and user on the
          // server. Do not repeat the status read for the same snapshot.
          if (discoveryEvidence.has(candidateKey(candidate))) {
            return { record: candidate, kind: 'valid' as const };
          }
          const result = await inspect(record, { fresh });
          const registered = registeredCandidate(record);
          if (!registered) return null;
          if (result.kind === 'invalid') onInvalid(registered, result.reason);
          return { record: registered, kind: result.kind };
        }));
      for (const result of batch) if (result) results.push(result);
    }
    return active() ? results : [];
  }

  // A single monitor per mounted application; focus and cross-tab notifications
  // are invalidation hints, never authentication evidence or session activity.
  function monitor({ current, checkSelected, checkCandidates, shouldCheckCandidates, onRegistryChange }: MonitorOptions) {
    let stopped = false, checking = false, pending = false;
    // Owned by this monitor, not by an individual shared status read.
    const controller = new AbortController();
    const active = () => !stopped && !controller.signal.aborted;
    async function check(force = false) {
      if (stopped) return;
      if (document.visibilityState === 'hidden' || checking) {
        pending = pending || force;
        return;
      }
      force = force || pending;
      pending = false;
      checking = true;
      try {
        const record = current();
        if (record) await checkSelected(record, false, force, active);
        if (!stopped && document.visibilityState !== 'hidden' && shouldCheckCandidates()) await checkCandidates(force, active, controller.signal);
      } catch {
        // Unexpected local/runtime failures are not server revocation evidence.
        // Keep the monitor alive and let the next normal check retry.
        if (!stopped) {
          console.warn('BDSPro: session monitor check failed.');
        }
      } finally {
        checking = false;
        if (pending && !stopped && document.visibilityState !== 'hidden') void check(true);
      }
    }
    // Storage, BroadcastChannel and focus/visibility can describe the same event.
    // Coalesce one burst; a newer invalidation during a read still queues a fresh read.
    let scheduled: ReturnType<typeof setTimeout> | null = null;
    let refreshSessions = false;
    const recheck=(refresh = false)=>{
      if(stopped)return;
      refreshSessions = refreshSessions || refresh;
      if(scheduled!==null)return;
      scheduled=setTimeout(()=>{
        scheduled=null;
        if(stopped)return;
        const refresh = refreshSessions;
        refreshSessions = false;
        try {
          onRegistryChange(refresh);
        } catch {
          console.warn('BDSPro: session registry refresh failed.');
        }
        void check(true);
      },0);
    };
    let timer: ReturnType<typeof setInterval> | null = null;
    function syncVisibility() {
      if (document.visibilityState === 'hidden') {
        if (timer !== null) clearInterval(timer);
        timer = null;
        return;
      }
      if (timer === null) timer = setInterval(() => { void check(); }, sessionConfig.pollInterval);
    }
    function onVisibilityChange() {
      syncVisibility();
      if (document.visibilityState !== 'hidden') recheck(true);
    }
    const onFocus = () => recheck(true);
    syncVisibility();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);
    const unsubscribe = subscribeSessionChanges(recheck);
    // Initial selected-session and chooser reads belong to useSessionRuntime's
    // restore/route effects; the monitor handles subsequent invalidation.
    return () => {
      stopped = true;
      controller.abort();
      if (timer !== null) clearInterval(timer);
      if(scheduled!==null)clearTimeout(scheduled);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      unsubscribe();
    };
  }

  function trackActivity({ current, currentRevision, enabled, onError }: {
    current: CurrentRecord;
    currentRevision: () => number;
    enabled: () => boolean;
    onError: (record: SessionRecord, error: unknown, revision: number) => unknown;
  }) {
    let last = 0, stopped = false;
    let previous: SessionRecord | null = null;
    let previousRevision: number | null = null;
    function activity(event: Event) {
      const record = current();
      if (!record || !event.isTrusted || document.visibilityState !== 'visible' || !enabled()) return;
      const revision = currentRevision();
      if (!sameRecord(previous, record) || previousRevision !== revision) {
        previous = record;
        previousRevision = revision;
        last = 0;
      }
      const now = Date.now();
      if (now - last < sessionConfig.activityInterval) return;
      last = now;
      const sameSelection = () => !stopped && currentRevision() === revision &&
        sameRecord(current(), record);
      const stillActive = () => sameSelection() &&
        document.visibilityState === 'visible' && enabled();
      void Promise.resolve()
        .then(() => stillActive() ? sendActivity(record.id, stillActive) : undefined)
        .catch(error => {
          if (sameSelection()) return onError(record, error, revision);
        })
        .catch(() => {
          if (!stopped) console.warn('BDSPro: session activity feedback failed.');
        });
    }
    window.addEventListener('pointerdown', activity);
    window.addEventListener('keydown', activity);
    return () => {
      stopped = true;
      window.removeEventListener('pointerdown', activity);
      window.removeEventListener('keydown', activity);
    };
  }
  return Object.freeze({ inspect, inspectProfile, forget, accept, recoverCandidates, verifyCandidates, monitor, trackActivity });
}
