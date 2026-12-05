import test from 'node:test';
import assert from 'node:assert/strict';
import { newPasswordIssue } from './core/security/password.js';

test('new password uses code points and UTF-8 bytes rather than UTF-16 units', () => {
  assert.equal(newPasswordIssue('a'.repeat(6)), 'tooShort');
  assert.equal(newPasswordIssue('a'.repeat(7)), null);
  assert.equal(newPasswordIssue('a'.repeat(256)), null);
  assert.equal(newPasswordIssue('a'.repeat(257)), 'tooLong');
  assert.equal(newPasswordIssue('😀'.repeat(6)), 'tooShort');
  assert.equal(newPasswordIssue('😀'.repeat(7)), null);
  assert.equal(newPasswordIssue('😀'.repeat(64)), null);
  assert.equal(newPasswordIssue('😀'.repeat(65)), 'tooLong');
  assert.equal(newPasswordIssue('a'.repeat(7)+'\ud800'), 'invalidUnicode');
  assert.equal(newPasswordIssue(null), 'invalidUnicode');
});
