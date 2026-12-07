import test from 'node:test';
import assert from 'node:assert/strict';
import reducer, { initialSession, receiveCandidates, receiveRememberedAccounts, receiveCandidateCheck, selectHasRememberedAccounts, selectSessionCandidates } from '../../src/redux/slices/session.slice.ts';

const user = { id: '7', email: 'a@example.invalid', displayName: 'A' };
const record = { id: '41', createdAt: '2026-01-01T00:00:00Z', mode: 'short', user };
const remembered = { ...user, status: 'signed_out' };
const state = session => ({ session, navigation: { page: 'continue', revision: 0 } });

test('logout removes session evidence but not remembered account', () => {
  let session = initialSession(null, [record], [{ ...user, status: 'active' }]);
  session = reducer(session, receiveCandidateCheck('continue', 0, 0, [{ record, kind: 'valid' }]));
  assert.equal(selectSessionCandidates(state(session)).verifiedCandidates.length, 1);
  assert.equal(selectSessionCandidates(state(session)).rememberedOnly.length, 0);
  session = reducer(session, receiveCandidates([]));
  session = reducer(session, receiveRememberedAccounts([remembered]));
  session = reducer(session, receiveCandidateCheck('continue', 0, 0, []));
  const result = selectSessionCandidates(state(session));
  assert.equal(result.verifiedCandidates.length, 0);
  assert.deepEqual(result.rememberedOnly, [remembered]);
  assert.equal(result.chooserWaiting, false);
  assert.equal(selectHasRememberedAccounts(state(session)), true);
});

test('remembered status cannot grant admission and is suppressed by matching session candidate', () => {
  const session = initialSession(null, [record], [remembered]);
  const result = selectSessionCandidates(state(session));
  assert.equal(result.verifiedCandidates.length, 0);
  assert.equal(result.rememberedOnly.length, 0);
  assert.equal(result.candidatesPending, true);
});

test('a different account remains available for sign-in beside a verified active session', () => {
  const other = { id: '8', email: 'b@example.invalid', displayName: 'B', status: 'expired' };
  let session = initialSession(null, [record], [remembered, other]);
  session = reducer(session, receiveCandidateCheck('continue', 0, 0, [{ record, kind: 'valid' }]));
  const result = selectSessionCandidates(state(session));
  assert.deepEqual(result.verifiedCandidates, [record]);
  assert.deepEqual(result.rememberedOnly, [other]);
});
