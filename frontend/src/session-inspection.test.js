import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionRuntime } from './core/session/session.js';

const record = {
  id: '41', createdAt: '2026-01-01T00:00:00Z', mode: 'short',
  user: { id: '7', email: 'example@example.test', displayName: 'Example' },
};

function fixture() {
  const pending = [];
  const runtime = createSessionRuntime({
    readSession: id => new Promise((resolve, reject) => pending.push({ id, resolve, reject })),
    sendActivity: async () => {},
  });
  return { runtime, pending };
}

test('concurrent exact-identity inspections share a request, completed results do not', async () => {
  const { runtime, pending } = fixture();
  const first = runtime.inspect(record);
  const second = runtime.inspect({ ...record });
  assert.equal(pending.length, 1);
  pending[0].resolve({ session: record });
  assert.equal((await first).kind, 'valid');
  assert.equal((await second).kind, 'valid');
  const third = runtime.inspect(record);
  assert.equal(pending.length, 2);
  pending[1].resolve({ session: record });
  assert.equal((await third).kind, 'valid');
});

test('fresh inspection bypasses pending validation and supersedes its result', async () => {
  const { runtime, pending } = fixture();
  const before = runtime.inspect(record);
  const after = runtime.inspect(record, { fresh: true });
  assert.equal(pending.length, 2);
  pending[1].reject({ status: 401, code: 'invalid_session', body: { reason: 'logout' } });
  assert.equal((await after).kind, 'invalid');
  pending[0].resolve({ session: record });
  assert.equal((await before).kind, 'invalid');
});

test('different identities do not share validation', async () => {
  const { runtime, pending } = fixture();
  const other = { ...record, createdAt: '2026-01-02T00:00:00Z' };
  const first = runtime.inspect(record);
  const second = runtime.inspect(other);
  assert.equal(pending.length, 2);
  pending[0].resolve({ session: record });
  pending[1].resolve({ session: other });
  assert.equal((await first).kind, 'valid');
  assert.equal((await second).kind, 'valid');
});

test('network failures are unavailable and not cached as authentication results', async () => {
  const { runtime, pending } = fixture();
  const first = runtime.inspect(record);
  pending[0].reject(new Error('network'));
  assert.equal((await first).kind, 'unavailable');
  const second = runtime.inspect(record);
  assert.equal(pending.length, 2);
  pending[1].resolve({ session: record });
  assert.equal((await second).kind, 'valid');
});
