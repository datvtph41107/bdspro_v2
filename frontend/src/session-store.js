// Local development only. Never use this browser-readable bearer registry as
// a production session-storage policy.
const PREFIX = 'bdspro.local.session.v2.';
const SELECTED = 'bdspro.local.selected.v2';
const LEGACY = 'bdspro.local.session';
const EVENT = 'bdspro.local.session-change';
const CHANNEL = 'bdspro-auth-v2';

function valid(record) {
  return record && typeof record.id === 'string' && /^[1-9][0-9]*$/.test(record.id) &&
    typeof record.token === 'string' && record.token.length > 0 &&
    typeof record.user?.id === 'string' && typeof record.user?.email === 'string';
}
function key(id) { return PREFIX + id; }
function parse(value) {
  try { const record = JSON.parse(value); return valid(record) ? record : null; }
  catch { return null; }
}
export function records() {
  const result = new Map();
  for (const storage of [localStorage, sessionStorage]) {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (!k?.startsWith(PREFIX)) continue;
      const record = parse(storage.getItem(k));
      if (record && k === key(record.id)) result.set(record.id, record);
    }
  }
  return [...result.values()];
}
export function selectedRecord() {
  const id = sessionStorage.getItem(SELECTED);
  return records().find(record => record.id === id) || null;
}
export function selectRecord(record) {
  if (record) sessionStorage.setItem(SELECTED, record.id);
  else sessionStorage.removeItem(SELECTED);
}
export function saveRecord(record, persist) {
  if (!valid(record)) throw new Error('Invalid session response');
  const storage = persist ? localStorage : sessionStorage;
  const other = persist ? sessionStorage : localStorage;
  storage.setItem(key(record.id), JSON.stringify(record));
  // Do not erase a different credential even if a database was rebuilt.
  if (parse(other.getItem(key(record.id)))?.token === record.token) other.removeItem(key(record.id));
  selectRecord(record);
}
export function removeRecord(record) {
  for (const storage of [localStorage, sessionStorage]) {
    if (parse(storage.getItem(key(record.id)))?.token === record.token) storage.removeItem(key(record.id));
  }
}
export function discardLegacy() {
  const found = Boolean(localStorage.getItem(LEGACY) || sessionStorage.getItem(LEGACY));
  localStorage.removeItem(LEGACY);
  sessionStorage.removeItem(LEGACY);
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
  const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL) : null;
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
