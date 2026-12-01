import test from 'node:test';
import assert from 'node:assert/strict';
import { records, selectedRecord, selectRecord, saveRecord, removeRecord, discardLegacy, publishSessionChange } from './session-store.js';

class MemoryStorage {
  constructor() { this.data = new Map(); }
  get length() { return this.data.size; }
  key(i) { return [...this.data.keys()][i] ?? null; }
  getItem(k) { return this.data.get(k) ?? null; }
  setItem(k,v) { this.data.set(k,String(v)); }
  removeItem(k) { this.data.delete(k); }
}
const a = { id:'1', token:'token-a', user:{id:'101',email:'a@example.invalid',displayName:'A'} };
const b = { id:'2', token:'token-b', user:{id:'102',email:'b@example.invalid',displayName:'B'} };
function reset() {
  globalThis.localStorage = new MemoryStorage();
  globalThis.sessionStorage = new MemoryStorage();
}

test('add and switch preserve other credentials; selection belongs to the tab', () => {
  reset();
  saveRecord(a,true);
  saveRecord(b,false);
  assert.deepEqual(selectedRecord(),b);
  selectRecord(a);
  assert.deepEqual(selectedRecord(),a);
  assert.equal(records().length,2);
  selectRecord(null);
  assert.equal(selectedRecord(),null);
  assert.equal(records().length,2);
  globalThis.sessionStorage = new MemoryStorage();
  assert.deepEqual(records(),[a]);
  assert.equal(selectedRecord(),null);
});

test('invalidating one exact token leaves unrelated and replacement credentials intact', () => {
  reset();
  saveRecord(a,true);
  saveRecord(b,true);
  removeRecord(a);
  assert.deepEqual(records(),[b]);
  const replacement = {...a,token:'replacement'};
  saveRecord(replacement,true);
  removeRecord(a);
  assert.deepEqual(selectedRecord(),replacement);
  assert.equal(records().length,2);
});

test('legacy migration removes only legacy keys; malformed storage is ignored', () => {
  reset();
  saveRecord(a,true);
  localStorage.setItem('bdspro.local.session','legacy-a');
  sessionStorage.setItem('bdspro.local.session','legacy-b');
  localStorage.setItem('bdspro.local.session.v2.3','not json');
  assert.equal(discardLegacy(),true);
  assert.equal(discardLegacy(),false);
  assert.deepEqual(records(),[a]);
});

test('broadcast invalidation contains no credential or account information', () => {
  reset();
  const original = globalThis.BroadcastChannel;
  const messages = [];
  globalThis.BroadcastChannel = class {
    postMessage(value) { messages.push(value); }
    close() {}
  };
  try {
    saveRecord(a,true);
    publishSessionChange();
    assert.deepEqual(messages,[{type:'check_sessions'}]);
    assert.ok(localStorage.getItem('bdspro.local.session-change'));
  } finally { globalThis.BroadcastChannel = original; }
});
