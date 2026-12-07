import test from 'node:test';
import assert from 'node:assert/strict';
import { initializePreferences,getPreferences,subscribePreferences,changeTheme,changeTimeZone,validTimeZone } from '../../src/core/preferences/store.js';
import { formatDate } from '../../src/core/i18n/date.js';
test('preferences preserve data and validate settings',()=>{
  initializePreferences();
  let events=0;const stop=subscribePreferences(()=>events++);
  changeTheme('dark');assert.equal(getPreferences().colorScheme,'dark');
  changeTimeZone('Asia/Ho_Chi_Minh');assert.equal(getPreferences().resolvedTimeZone,'Asia/Ho_Chi_Minh');
  const instant='2026-12-01T18:30:00Z';
  assert.notEqual(formatDate(instant,'en','date','UTC'),formatDate(instant,'en','date','Asia/Ho_Chi_Minh'));
  assert.equal(formatDate(instant,'en','date'),formatDate(instant,'en','date','Asia/Ho_Chi_Minh'));
  assert.equal(validTimeZone('bad-zone'),false);
  assert.throws(()=>changeTheme('invalid'),/invalid_theme/);
  assert.throws(()=>changeTimeZone('bad-zone'),/invalid_timezone/);
  assert.ok(events>=2);stop();changeTheme('system');changeTimeZone('system');
});


test('unchanged preference writes are skipped without duplicate notifications',()=>{
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const values=new Map();let writes=0,events=0;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>values.get(key)??null,setItem:(key,value)=>{writes++;values.set(key,value)},
  }});
  const stop=subscribePreferences(()=>events++);
  try{
    changeTheme('dark');changeTheme('dark');
    changeTimeZone('UTC');changeTimeZone('UTC');
    assert.equal(writes,2);
    assert.equal(events,2);
  }finally{
    stop();changeTheme('system');changeTimeZone('system');
    if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);else delete globalThis.localStorage;
  }
});
