import test from 'node:test';
import assert from 'node:assert/strict';
import { newMFABrowserToken, mfaLoginChallenge } from '../../src/core/security/mfaLogin.ts';

test('browser token is an independent canonical 32-byte base64url capability', () => {
  const first = newMFABrowserToken();
  const second = newMFABrowserToken();
  assert.equal(first.length, 43);
  assert.equal(Buffer.from(first, 'base64url').length, 32);
  assert.equal(Buffer.from(first, 'base64url').toString('base64url'), first);
  assert.notEqual(first, second);
});

test('only MFA challenge response can create a transient proof', () => {
  const browserToken = newMFABrowserToken();
  const loginProof = newMFABrowserToken();
  const data = { status: 'mfa_required', loginProof, expiresIn: 300 };
  assert.deepEqual(mfaLoginChallenge(data, browserToken, 1000), { loginProof, browserToken, deadline: 301000 });
  assert.equal(mfaLoginChallenge({ transport: 'cookie', session: {}, user: {} }, browserToken), null);
  for (const bad of [
    { ...data, loginProof: browserToken }, { ...data, loginProof: 'bad' },
    { ...data, loginProof: loginProof.slice(0,-1) + 'B' },
    { ...data, expiresIn: 301 }, { ...data, expiresIn: 0 }, { ...data, expiresIn: '300' },
    { ...data, session: {} }, { ...data, user: {} }, { ...data, accessToken: 'fixture' },
  ]) assert.throws(() => mfaLoginChallenge(bad, browserToken), /unexpected_response/);
  assert.throws(() => mfaLoginChallenge(data, 'bad'), /unexpected_response/);
});
