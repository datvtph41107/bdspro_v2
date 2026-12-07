import test from 'node:test';
import assert from 'node:assert/strict';
import { records, selectedRecord, selectRecord, saveRecord, removeRecord, sameRecord, matchesSession, discardLegacy, publishSessionChange, readLastRoute, writeLastRoute } from '../../src/core/session/sessionStorage.ts';

import { readTeamSelection, writeTeamSelection } from '../../src/core/session/teamSelection.ts';

class MemoryStorage {
  constructor() { this.data = new Map(); this.writes = 0; }
  get length() { return this.data.size; }
  key(i) { return [...this.data.keys()][i] ?? null; }
  getItem(k) { return this.data.get(k) ?? null; }
  setItem(k,v) { this.writes++; this.data.set(k,String(v)); }
  removeItem(k) { this.data.delete(k); }
}
const a = { id:'1', createdAt:'2026-12-01T08:00:00Z', mode:'remembered', user:{id:'101',email:'a@example.invalid',displayName:'A'} };
const b = { id:'2', createdAt:'2026-12-01T08:01:00Z', mode:'short', user:{id:'102',email:'b@example.invalid',displayName:'B'} };
function reset() {
  globalThis.localStorage = new MemoryStorage();
  globalThis.sessionStorage = new MemoryStorage();
}
test('public registry is shared, selection belongs to the tab', () => {
  reset(); saveRecord(a); saveRecord(b);
  selectRecord(b); assert.deepEqual(selectedRecord(),b);
  const tabOne = sessionStorage;
  globalThis.sessionStorage = new MemoryStorage();
  assert.deepEqual(records(),[a,b]);
  assert.equal(selectedRecord(),null);
  selectRecord(a); assert.deepEqual(selectedRecord(),a);
  globalThis.sessionStorage = tabOne;
  assert.deepEqual(selectedRecord(),b);
});
test('stale metadata cannot erase an unrelated or replacement record', () => {
  reset(); saveRecord(a); saveRecord(b); selectRecord(a);
  const replacement = {...a, createdAt:'2026-12-01T08:02:00Z'};
  saveRecord(replacement);
  assert.equal(selectedRecord(),null);
  removeRecord(a);
  assert.equal(records().length,2);
  selectRecord(replacement);
  assert.deepEqual(selectedRecord(),replacement);
  assert.equal(sameRecord(a,replacement),false);
  assert.equal(matchesSession(a,replacement),false);
  assert.equal(matchesSession(replacement,replacement),true);
  removeRecord(replacement);
  assert.deepEqual(records(),[b]);
  assert.equal(selectedRecord(),null);
});
test('whitelist stores no credential even if supplied by caller', () => {
  reset();
  const injected = {...a, token:'secret-token', accessToken:'secret-bearer', user:{...a.user,password:'secret-password'}};
  saveRecord(injected); selectRecord(injected);
  assert.deepEqual(records(),[a]);
  assert.deepEqual(selectedRecord(),a);
  for (const storage of [localStorage,sessionStorage]) {
    for (const value of storage.data.values()) assert.equal(value.includes('secret-'),false);
  }
});
test('discard all v1/v2 session entries in both stores, keep unrelated proofs and v3 metadata', () => {
  reset(); saveRecord(a); selectRecord(a);
  for (const storage of [localStorage,sessionStorage]) {
    storage.setItem('bdspro.local.session','legacy-a');
    storage.setItem('bdspro.local.selected.v2','1');
    storage.setItem('bdspro.local.session.v2.1','old bearer');
    storage.setItem('bdspro.local.session.v2.2','malformed');
    storage.setItem('bdspro.local.registration.test','unrelated');
  }
  localStorage.setItem('bdspro.local.remembered',JSON.stringify([{email:'old@example.invalid'}]));
  assert.equal(discardLegacy(),true); assert.equal(discardLegacy(),false);
  assert.equal(localStorage.getItem('bdspro.local.remembered'),null);
  assert.deepEqual(records(),[a]); assert.deepEqual(selectedRecord(),a);
  assert.equal(localStorage.getItem('bdspro.local.registration.test'),'unrelated');
  assert.equal(sessionStorage.getItem('bdspro.local.registration.test'),'unrelated');
});
test('last route is tab-local, exact-session scoped, and contains only a pathname', () => {
  reset(); saveRecord(a); saveRecord(b); selectRecord(a);
  writeLastRoute(a,'/account/profile');
  assert.equal(readLastRoute(a),'/account/profile');
  assert.equal(readLastRoute(b),null);
  writeLastRoute(a,'/account?proof=secret');
  writeLastRoute(a,'//external.invalid');
  assert.equal(readLastRoute(a),'/account/profile');
  selectRecord({...a,user:{...a.user,displayName:'Updated'}});
  assert.equal(readLastRoute(a),'/account/profile');
  selectRecord(b);
  assert.equal(readLastRoute(a),null);
  assert.equal(readLastRoute(b),null);
  writeLastRoute(b,'/workspaces/17/settings/profile');
  assert.equal(readLastRoute(b),'/workspaces/17/settings/profile');
  selectRecord(null);
  assert.equal(readLastRoute(b),null);
});
test('broadcast invalidation contains no credential or account information', () => {
  reset();
  const original=globalThis.BroadcastChannel;
  const messages=[];
  globalThis.BroadcastChannel=class {
    postMessage(value){ messages.push(value); }
    close(){}
  };
  try {
    saveRecord(a); publishSessionChange();
    const eventId=localStorage.getItem('bdspro.local.session-change');
    assert.match(eventId,/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    assert.deepEqual(messages,[{type:'check_sessions',eventId}]);
  } finally { globalThis.BroadcastChannel=original; }
});

test('different session policy metadata cannot replace or erase selected identity', () => {
  reset(); saveRecord(a); selectRecord(a);
  const replacement={...a,mode:'short'};
  saveRecord(replacement);
  assert.equal(sameRecord(a,replacement),false);
  assert.equal(selectedRecord(),null);
  removeRecord(a);
  assert.deepEqual(records(),[replacement]);
});


test('unchanged metadata and last route do not repeat storage writes',()=>{
  reset(); saveRecord(a); selectRecord(a); writeLastRoute(a,'/account/profile');
  const localWrites=localStorage.writes, tabWrites=sessionStorage.writes;
  saveRecord(a); selectRecord(a); writeLastRoute(a,'/account/profile');
  assert.equal(localStorage.writes,localWrites);
  assert.equal(sessionStorage.writes,tabWrites);
  const renamed={...a,user:{...a.user,displayName:'Renamed'}};
  saveRecord(renamed); selectRecord(renamed);
  assert.equal(localStorage.writes,localWrites+1);
  assert.equal(sessionStorage.writes,tabWrites+1);
  assert.equal(readLastRoute(renamed),'/account/profile');
  sessionStorage.setItem('bdspro.local.auth-interaction.v1','legacy');
  discardLegacy();
  assert.equal(sessionStorage.getItem('bdspro.local.auth-interaction.v1'),null);
});


test('team preference is tab/session scoped and identical writes are skipped',()=>{
  reset();
  const start=sessionStorage.writes;
  writeTeamSelection(a.id,'17');
  writeTeamSelection(a.id,'17');
  assert.equal(sessionStorage.writes,start+1);
  assert.equal(readTeamSelection(a.id),'17');
  assert.equal(readTeamSelection(b.id),null);
  writeTeamSelection(b.id,'18');
  writeTeamSelection(a.id,null);
  assert.equal(readTeamSelection(a.id),null);
  assert.equal(readTeamSelection(b.id),'18');
});

test('missing shared metadata preserves exact tab restoration hint, not another account',()=>{
  reset(); saveRecord(a); saveRecord(b); selectRecord(a);
  writeLastRoute(a,'/account/profile');
  localStorage.removeItem('bdspro.local.session.v3.'+a.id);
  assert.deepEqual(records(),[b]);
  assert.deepEqual(selectedRecord(),a);
  assert.equal(readLastRoute(a),'/account/profile');
  const firstTab=sessionStorage;
  globalThis.sessionStorage=new MemoryStorage();
  assert.equal(selectedRecord(),null);
  selectRecord(b);
  globalThis.sessionStorage=firstTab;
  assert.deepEqual(selectedRecord(),a);
  saveRecord({...a,createdAt:'2026-12-01T09:00:00Z'});
  assert.equal(selectedRecord(),null);
});
