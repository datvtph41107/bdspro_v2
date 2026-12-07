import test from 'node:test';
import assert from 'node:assert/strict';
import reducer, { initialSession, receiveCandidates, receiveCandidateCheck, selectSession, selectSessionCandidates } from '../../src/redux/slices/session.slice.ts';

const a = { id: '41', createdAt: '2026-01-01T00:00:00Z', mode: 'short', user: { id: '7', email: 'a@example.invalid', displayName: 'A' } };
const b = { ...a, id: '42', user: { id: '8', email: 'b@example.invalid', displayName: 'B' } };
const state = (session, page = 'continue', revision = 0) => ({ session, navigation: { page, revision } });

test('only verified browser sessions are eligible to continue', () => {
  let session = initialSession(null, [a, b]);
  assert.equal(selectSessionCandidates(state(session)).verifiedCandidates.length, 0);
  assert.equal(selectSessionCandidates(state(session)).candidatesPending, true);
  session = reducer(session, receiveCandidateCheck('continue', 0, 0, [{ record: a, kind: 'valid' }, { record: b, kind: 'unavailable' }]));
  const result = selectSessionCandidates(state(session));
  assert.deepEqual(result.verifiedCandidates, [a]);
  assert.equal(result.candidateUnavailable, true);
  assert.equal(selectSessionCandidates(state(session, 'login', 1)).verifiedCandidates.length, 0);
  assert.equal(selectSessionCandidates(state(reducer(session, selectSession(null)))).verifiedCandidates.length, 0);
});

test('sign out removes the revoked session without exposing remembered accounts', () => {
  let session = initialSession(null, [a, b]);
  session = reducer(session, receiveCandidateCheck('continue', 0, 0, [{ record: a, kind: 'valid' }, { record: b, kind: 'valid' }]));
  session = reducer(session, receiveCandidates([b]));
  assert.deepEqual(selectSessionCandidates(state(session)).verifiedCandidates, [b]);
  session = reducer(session, receiveCandidates([]));
  const empty = selectSessionCandidates(state(session));
  assert.deepEqual(empty.verifiedCandidates, []);
  assert.equal(empty.candidatesPending, false);
  assert.equal(empty.candidateUnavailable, false);
});

test('empty chooser waits for initial verification, then distinguishes no sessions from discovery failure', () => {
  let session = initialSession();
  assert.equal(selectSessionCandidates(state(session)).candidatesPending, true);
  session = reducer(session, receiveCandidateCheck('continue', 0, 0, [], true));
  assert.equal(selectSessionCandidates(state(session)).candidateUnavailable, true);
  session = reducer(session, receiveCandidateCheck('continue', 0, 0, []));
  assert.equal(selectSessionCandidates(state(session)).candidateUnavailable, false);
  assert.equal(selectSessionCandidates(state(session)).candidatesPending, false);
});
