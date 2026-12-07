import test from 'node:test';
import assert from 'node:assert/strict';
import { factorInput, normalizeFactorCode, isValidFactorCode } from '../../src/core/security/mfaFactor.ts';

test('TOTP requires six ASCII digits and preserves leading zeroes', () => {
  assert.equal(isValidFactorCode('totp', '012345'), true);
  for (const code of ['12345', '1234567', 'abcdef', '１２３４５６', null]) assert.equal(isValidFactorCode('totp', code), false);
  assert.equal(normalizeFactorCode('totp', '01-23 45'), '012345');
  assert.deepEqual(factorInput('totp'), { inputMode: 'numeric', pattern: '[0-9]{6}', maxLength: 6 });
});
test('recovery length policy and raw input are preserved', () => {
  for (const length of [26, 32]) assert.equal(isValidFactorCode('recovery', 'a'.repeat(length)), true);
  assert.equal(isValidFactorCode('recovery', 'a'.repeat(27)), false);
  assert.equal(isValidFactorCode('unknown', '123456'), false);
  assert.equal(normalizeFactorCode('recovery', 'Ab-Cd'), 'Ab-Cd');
  assert.deepEqual(factorInput('recovery'), { inputMode: 'text', maxLength: 32 });
  assert.throws(() => factorInput('unknown'), /invalid_mfa_factor/);
});
