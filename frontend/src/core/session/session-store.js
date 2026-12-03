import { isID, isBoundedID } from '../http/contract.js';

// Public account metadata only. Session credentials live in HttpOnly cookies.
// A registry entry is a candidate, never evidence of authentication.
const PREFIX = 'bdspro.local.session.v3.';
const SELECTED = 'bdspro.local.selected.v3';
const OLD_PREFIX = 'bdspro.local.session.v2.';
const LEGACY = 'bdspro.local.session';
const EVENT = 'bdspro.local.session-change';
const CHANNEL = 'bdspro-auth-v3';

function metadata(record) {
  if (!record || !isBoundedID(record.id) ||
      typeof record.createdAt !== 'string' || !Number.isFinite(Date.parse(record.createdAt)) ||
      !['short','remembered'].includes(record.mode) ||
      !isID(record.user?.id) ||
      typeof record.user.email !== 'string') return null;
  // Whitelist fields rather than spreading an API response or old record.
  return { id: record.id, createdAt: record.createdAt, mode: record.mode,
    user: { id: record.user.id, email: record.user.email,
      displayName: typeof record.user.displayName === 'string' ? record.user.displayName : record.user.email } };
}
// Identity only; presentation metadata is not part of a session scope.
export function sessionKey(record) {
  return record ? JSON.stringify([record.id, record.createdAt, record.mode, record.user.id]) : '';
}
export function sameRecord(a,b) {
  return Boolean(a && b && a.id === b.id && a.createdAt === b.createdAt && a.mode === b.mode && a.user.id === b.user.id);
}
export function matchesSession(record,session) {
  return Boolean(record && session && record.id === session.id &&
    record.createdAt === session.createdAt && record.mode === session.mode);
}
// Profile snapshots must match both the issued session and its canonical user.
export function matchesProfile(record, profile) {
  return matchesSession(record, profile?.session) &&
    profile.user?.id === record.user.id && profile.user?.email === record.user.email;
}
function key(id) { return PREFIX + id; }
function parse(value) {
  try { return metadata(JSON.parse(value)); } catch { return null; }
}
export function records() {
  const result = [];
  // Metadata for short cookies is also shared so an unselected short session
  // can be found and cleaned up from another tab. This is not persistence of
  // authentication: short cookies have no Expires/Max-Age.
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k?.startsWith(PREFIX)) continue;
    const record = parse(localStorage.getItem(k));
    if (record && k === key(record.id)) result.push(record);
  }
  // Stable ordering avoids churn when storage enumeration changes.
  return result.sort((a,b)=>a.id.length-b.id.length || (a.id<b.id?-1:a.id>b.id?1:0));
}
export function recordByID(id) {
  if (!isBoundedID(id)) return null;
  const record = parse(localStorage.getItem(key(id)));
  return record?.id === id ? record : null;
}
export function selectedRecord() {
  const selection = parse(sessionStorage.getItem(SELECTED));
  if (!selection) return null;
  const record = recordByID(selection.id);
  return sameRecord(record, selection) ? record : null;
}
export function selectRecord(record) {
  if (record) {
    const value = metadata(record);
    if (!value) throw new Error('Invalid session response');
    sessionStorage.setItem(SELECTED, JSON.stringify(value));
  } else sessionStorage.removeItem(SELECTED);
}
export function saveRecord(record) {
  const value = metadata(record);
  if (!value) throw new Error('Invalid session response');
  localStorage.setItem(key(value.id), JSON.stringify(value));
}
export function removeRecord(record) {
  if (sameRecord(parse(localStorage.getItem(key(record.id))),record)) localStorage.removeItem(key(record.id));
  if (sameRecord(parse(sessionStorage.getItem(SELECTED)),record)) selectRecord(null);
}
export function discardLegacy() {
  let found = false;
  for (const storage of [localStorage,sessionStorage]) {
    for (let i = storage.length - 1; i >= 0; i--) {
      const k = storage.key(i);
      if (k === LEGACY || k === 'bdspro.local.selected.v2' || k?.startsWith(OLD_PREFIX)) {
        found = true;
        storage.removeItem(k);
      }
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
export function subscribeSessionChanges(callback) {
  // Browser policy can expose the constructor but reject channel creation.
  // Storage notifications, focus and polling remain available in that case.
  let channel = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') channel = new BroadcastChannel(CHANNEL);
  } catch { /* Optional cross-tab transport. */ }
  if (channel) channel.onmessage = event => { if (event.data?.type === 'check_sessions') callback(); };
  const storageListener = event => {
    if (event.key === null || event.key === EVENT || event.key?.startsWith(PREFIX)) callback();
  };
  window.addEventListener('storage', storageListener);
  return () => {
    channel?.close();
    window.removeEventListener('storage', storageListener);
  };
}
