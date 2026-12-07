import test from 'node:test';
import assert from 'node:assert/strict';
import { newPasswordIssue } from '../../src/core/security/password.ts';

test('new password uses code points and UTF-8 bytes rather than UTF-16 units', () => {
  assert.equal(newPasswordIssue('a'.repeat(14)), 'tooShort');
  assert.equal(newPasswordIssue('a'.repeat(15)), null);
  assert.equal(newPasswordIssue('a'.repeat(256)), null);
  assert.equal(newPasswordIssue('a'.repeat(257)), 'tooLong');
  assert.equal(newPasswordIssue('😀'.repeat(14)), 'tooShort');
  assert.equal(newPasswordIssue('😀'.repeat(15)), null);
  assert.equal(newPasswordIssue('😀'.repeat(64)), null);
  assert.equal(newPasswordIssue('😀'.repeat(65)), 'tooLong');
  assert.equal(newPasswordIssue('a'.repeat(15)+'\ud800'), 'invalidUnicode');
  assert.equal(newPasswordIssue(null), 'invalidUnicode');
});
