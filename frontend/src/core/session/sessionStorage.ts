import { isID, isBoundedID, isObject } from '../http/contract.ts';

export type SessionRecord = {
    id: string;
    createdAt: string;
    mode: 'short' | 'remembered';
    user: { id: string; email: string; displayName: string };
};
type OptionalRecord = SessionRecord | null | undefined;
export type SessionIdentity = Pick<SessionRecord, 'id' | 'createdAt' | 'mode'>;
export type ProfileIdentity = { session?: SessionIdentity; user?: { id: string; email: string } };

// Public account metadata only. Session credentials live in HttpOnly cookies.
// A registry entry and tab selection are restoration hints only. The server
// owns the single active browser session; no tab may select a different identity.
const PREFIX = 'bdspro.local.session.v3.';
const SELECTED = 'bdspro.local.selected.v3';
const LAST_ROUTE = 'bdspro.local.last-route.v3';
const OLD_PREFIX = 'bdspro.local.session.v2.';
const LEGACY = 'bdspro.local.session';
const LEGACY_ACCOUNT_HISTORY = 'bdspro.local.remembered';
const EVENT = 'bdspro.local.session-change';
const CHANNEL = 'bdspro-auth-v3';

export function sessionMetadata(record: unknown): SessionRecord | null {
  if (!isObject(record) || !isBoundedID(record.id) ||
      typeof record.createdAt !== 'string' || !Number.isFinite(Date.parse(record.createdAt)) ||
      (record.mode !== 'short' && record.mode !== 'remembered') ||
      !isObject(record.user) || !isID(record.user.id) ||
      typeof record.user.email !== 'string') return null;
  // Whitelist fields rather than spreading an API response or old record.
  return { id: record.id, createdAt: record.createdAt, mode: record.mode,
    user: { id: record.user.id, email: record.user.email,
      displayName: typeof record.user.displayName === 'string' ? record.user.displayName : record.user.email } };
}
// Identity only; presentation metadata is not part of a session scope.
export function sessionKey(record: OptionalRecord): string {
  return record ? JSON.stringify([record.id, record.createdAt, record.mode, record.user.id]) : '';
}
export function sameRecord(a: OptionalRecord, b: OptionalRecord): boolean {
  return Boolean(a && b && (a === b || sessionKey(a) === sessionKey(b)));
}
// Candidate evidence binds email in addition to immutable session identity.
export function sameCandidate(a: OptionalRecord, b: OptionalRecord): boolean {
    return Boolean(a && b && sameRecord(a, b) && a.user.email === b.user.email);
}
export function sameSessionMetadata(a: OptionalRecord, b: OptionalRecord): boolean {
    return Boolean(a && b && sameCandidate(a, b) && a.user.displayName === b.user.displayName);
}
export function candidateKey(record: SessionRecord): string {
    return JSON.stringify([sessionKey(record), record.user.email]);
}
export function matchesSession(record: OptionalRecord, session: SessionIdentity | null | undefined): boolean {
  return Boolean(record && session && record.id === session.id &&
    record.createdAt === session.createdAt && record.mode === session.mode);
}
// Profile snapshots must match both the issued session and its canonical user.
export function matchesProfile(record: OptionalRecord, profile: ProfileIdentity | null | undefined): boolean {
  return Boolean(record && profile && matchesSession(record, profile.session) &&
    profile.user?.id === record.user.id && profile.user?.email === record.user.email);
}
function key(id: string) { return PREFIX + id; }
function parse(value: string | null): SessionRecord | null {
  if (value === null) return null;
  try { return sessionMetadata(JSON.parse(value)); } catch { return null; }
}
// Persistence is best effort for metadata, never evidence of authentication.
// Once either store fails, this document uses its last known metadata plus
// subsequent local mutations. Do not merge an older persistent snapshot
// back into the degraded registry (it could resurrect a removed candidate).
let persistent = true;
let registry = new Map<string, SessionRecord>();
let selection: SessionRecord | null = null;

function degradePersistence() {
    if (!persistent) return;
    persistent = false;
    console.warn('BDSPro: session metadata persistence unavailable; using tab-local memory.');
}

function readSelection() {
    if (persistent) {
        try {
            selection = parse(sessionStorage.getItem(SELECTED));
        } catch {
            degradePersistence();
        }
    }
    return selection;
}

export function records() {
    if (persistent) {
        try {
            const next = new Map<string, SessionRecord>();
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (!k?.startsWith(PREFIX)) continue;
                const record = parse(localStorage.getItem(k));
                if (record && k === key(record.id)) next.set(record.id, record);
            }
            registry = next;
        } catch {
            degradePersistence();
        }
    }
    // Stable ordering avoids churn when storage enumeration changes.
    return [...registry.values()].sort((a, b) =>
        a.id.length - b.id.length || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export function recordByID(id: unknown) {
    if (!isBoundedID(id)) return null;
    if (persistent) {
        try {
            const record = parse(localStorage.getItem(key(id)));
            if (record?.id === id) registry.set(id, record);
            else registry.delete(id);
        } catch {
            degradePersistence();
        }
    }
    return registry.get(id) ?? null;
}

export function selectedRecord() {
    const candidate = readSelection();
    if (!candidate) return null;
    const record = recordByID(candidate.id);
    // The shared catalog is a convenience, not the owner of tab selection.
    // If it is missing, restore this exact tab candidate through a fresh
    // profile request. A conflicting existing identity still fails closed.
    return record ? (sameRecord(record, candidate) ? record : null) : candidate;
}

export function selectRecord(record: unknown) {
    const value = record ? sessionMetadata(record) : null;
    if (record && !value) throw new Error('Invalid session response');

    const previous = readSelection();
    selection = value;
    if (!persistent) return;
    try {
        if (!sameRecord(previous, value)) sessionStorage.removeItem(LAST_ROUTE);
        if (value) {
            const next = JSON.stringify(value);
            if (sessionStorage.getItem(SELECTED) !== next) sessionStorage.setItem(SELECTED, next);
        } else if (previous || sessionStorage.getItem(SELECTED) !== null) sessionStorage.removeItem(SELECTED);
    } catch {
        degradePersistence();
    }
}

// Best-effort tab-local route hint. Never credentials, query parameters,
// proof fragments, arbitrary URLs or authorization evidence.
export function writeLastRoute(record: SessionRecord, pathname: string) {
    if (!sameRecord(readSelection(), record) || !/^\/(?!\/)[a-zA-Z0-9/-]+$/.test(pathname)) return;
    try {
        const next = JSON.stringify({ key: sessionKey(record), pathname });
        if (sessionStorage.getItem(LAST_ROUTE) !== next) sessionStorage.setItem(LAST_ROUTE, next);
    }
    catch { /* Navigation remains functional without persistence. */ }
}

export function readLastRoute(record: SessionRecord): string | null {
    try {
        const value: unknown = JSON.parse(sessionStorage.getItem(LAST_ROUTE) ?? 'null');
        return isObject(value) && value.key === sessionKey(record) && typeof value.pathname === 'string' &&
            /^\/(?!\/)[a-zA-Z0-9/-]+$/.test(value.pathname) ? value.pathname : null;
    } catch { return null; }
}

export function saveRecord(record: unknown) {
    const value = sessionMetadata(record);
    if (!value) throw new Error('Invalid session response');

    registry.set(value.id, value);
    if (!persistent) return;
    try {
        const name = key(value.id);
        const next = JSON.stringify(value);
        if (localStorage.getItem(name) !== next) localStorage.setItem(name, next);
    } catch {
        degradePersistence();
    }
}

export function removeRecord(record: SessionRecord) {
    if (sameRecord(recordByID(record.id), record)) {
        registry.delete(record.id);
        if (persistent) {
            try {
                localStorage.removeItem(key(record.id));
            } catch {
                degradePersistence();
            }
        }
    }
    if (sameRecord(readSelection(), record)) selectRecord(null);
}

// Only call after a successful singleton discovery or profile confirmation.
// Stale storage and cross-tab events are hints, never authentication evidence.
export function replaceBrowserRecords(record: SessionRecord | null) {
    for (const previous of records()) {
        if (!sameRecord(previous, record)) removeRecord(previous);
    }
    if (record) saveRecord(record);
}

export function discardLegacy() {
    let found = false;
    // Legacy keys are never read or copied into the fallback registry.
    for (const kind of ['local', 'session']) {
        try {
            const storage = kind === 'local' ? localStorage : sessionStorage;
            // Old account-history metadata is not a session candidate.
            storage.removeItem(LEGACY_ACCOUNT_HISTORY);
            storage.removeItem('bdspro.local.auth-interaction.v1');
            for (let i = storage.length - 1; i >= 0; i--) {
                const k = storage.key(i);
                if (k !== null && (k === LEGACY || k === 'bdspro.local.selected.v2' || k.startsWith(OLD_PREFIX))) {
                    found = true;
                    storage.removeItem(k);
                }
            }
        } catch {
            degradePersistence();
        }
    }
    return found;
}
// Track our own hints so the monitor can distinguish local cache
// reconciliation from remote invalidation without sharing any identity.
const publishedEvents = new Set<string>();
export function publishSessionChange() {
  // One opaque ID for both transports. It is an invalidation hint, never
  // authentication evidence, credential, account ID or session ID.
  let eventId: string | undefined;
  try { eventId = crypto.randomUUID(); }
  catch { /* An uncorrelated broadcast remains a valid legacy hint. */ }
  if (eventId) {
    publishedEvents.add(eventId);
    if (publishedEvents.size > 128) {
      const oldest = publishedEvents.values().next().value;
      if (oldest !== undefined) publishedEvents.delete(oldest);
    }
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(CHANNEL);
      try { channel.postMessage({ type: 'check_sessions', ...(eventId ? { eventId } : {}) }); }
      finally { channel.close(); }
    }
  } catch { /* Storage, focus and polling remain available. */ }
  try { if (eventId) localStorage.setItem(EVENT, eventId); }
  catch { /* A failed hint must not undo a successful server operation. */ }
}
export function subscribeSessionChanges(callback: (remote: boolean) => void) {
  // Browser policy can expose the constructor but reject channel creation.
  // Storage notifications, focus and polling remain available in that case.
  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') channel = new BroadcastChannel(CHANNEL);
  } catch { /* Optional cross-tab transport. */ }
  // The two transports can deliver the same hint in different browser tasks.
  // Deduplicate exact event IDs, not elapsed time: a distinct mutation must
  // still queue fresh verification even while a previous check is pending.
  const seen = new Set<string>();
  function notify(eventId: unknown) {
    if (typeof eventId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId)) {
      if (seen.has(eventId)) return;
      seen.add(eventId);
      if (seen.size > 128) {
        const oldest = seen.values().next().value;
        if (oldest !== undefined) seen.delete(oldest);
      }
    }
    // Missing/malformed IDs and legacy hints are never grounds to skip a check.
    callback(typeof eventId !== 'string' || !publishedEvents.has(eventId));
  }
  if (channel) channel.onmessage = event => {
    if (event.data?.type === 'check_sessions') notify(event.data.eventId);
  };
  const storageListener = (event: StorageEvent) => {
    // The tab-local restoration hint is not browser authentication. A sessionStorage clear in an iframe must not
    // schedule a shared registry recheck. Storage access itself can fail.
    try {
      if (event.storageArea !== localStorage) return;
    } catch { return; }
    if (event.key === EVENT) notify(event.newValue);
    else if (event.key === null || event.key?.startsWith(PREFIX)) callback(true);
  };
  window.addEventListener('storage', storageListener);
  return () => {
    channel?.close();
    seen.clear();
    window.removeEventListener('storage', storageListener);
  };
}
