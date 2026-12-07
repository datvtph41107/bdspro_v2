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
