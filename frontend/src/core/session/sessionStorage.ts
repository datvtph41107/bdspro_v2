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
// A registry entry is a candidate, never evidence of authentication.
const PREFIX = 'bdspro.local.session.v3.';
const SELECTED = 'bdspro.local.selected.v3';
const OLD_PREFIX = 'bdspro.local.session.v2.';
const LEGACY = 'bdspro.local.session';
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
    return sameRecord(record, candidate) ? record : null;
}

export function selectRecord(record: unknown) {
    const value = record ? sessionMetadata(record) : null;
    if (record && !value) throw new Error('Invalid session response');

    selection = value;
    if (!persistent) return;
    try {
        if (value) sessionStorage.setItem(SELECTED, JSON.stringify(value));
        else sessionStorage.removeItem(SELECTED);
    } catch {
        degradePersistence();
    }
}

export function saveRecord(record: unknown) {
    const value = sessionMetadata(record);
    if (!value) throw new Error('Invalid session response');

    registry.set(value.id, value);
    if (!persistent) return;
    try {
        localStorage.setItem(key(value.id), JSON.stringify(value));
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

export function discardLegacy() {
    let found = false;
    // Legacy keys are never read or copied into the fallback registry.
    for (const kind of ['local', 'session']) {
        try {
            const storage = kind === 'local' ? localStorage : sessionStorage;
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
export function publishSessionChange() {
  // Invalidation hints only. Never send credentials, email or user data.
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(CHANNEL);
      try { channel.postMessage({ type: 'check_sessions' }); }
      finally { channel.close(); }
    }
  } catch { /* Focus and polling remain available. */ }
  try { localStorage.setItem(EVENT, crypto.randomUUID()); }
  catch { /* A failed hint must not undo a successful server operation. */ }
}
export function subscribeSessionChanges(callback: () => void) {
  // Browser policy can expose the constructor but reject channel creation.
  // Storage notifications, focus and polling remain available in that case.
  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') channel = new BroadcastChannel(CHANNEL);
  } catch { /* Optional cross-tab transport. */ }
  if (channel) channel.onmessage = event => { if (event.data?.type === 'check_sessions') callback(); };
  const storageListener = (event: StorageEvent) => {
    // Selection is tab-local. A sessionStorage clear in an iframe must not
    // schedule a shared registry recheck. Storage access itself can fail.
    try {
      if (event.storageArea !== localStorage) return;
    } catch { return; }
    if (event.key === null || event.key === EVENT || event.key?.startsWith(PREFIX)) callback();
  };
  window.addEventListener('storage', storageListener);
  return () => {
    channel?.close();
    window.removeEventListener('storage', storageListener);
  };
}
