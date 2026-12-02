import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeRegistrationTiming } from './services/contracts/auth.contract.js';

test('registration deadlines preserve server values and reject invalid response timing',()=>{
  const expiresAt='2026-12-01T00:10:00Z',resendUntil='2026-12-01T01:00:00Z';
  assert.deepEqual(decodeRegistrationTiming({expiresAt,resendUntil}),{expiresAt:Date.parse(expiresAt),until:Date.parse(resendUntil)});
  for(const value of [null,{}, {expiresAt:'invalid',resendUntil},{expiresAt:resendUntil,resendUntil:expiresAt}]) {
    assert.throws(()=>decodeRegistrationTiming(value),/unexpected_response/);
  }
});
