import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEnrollment, readRecoverySet } from '../../src/core/security/mfaEnrollment.ts';

const data = { status: 'mfa_enrollment_pending', generation: 'AAAAAAAAAAAAAAAAAAAAAA',
  provisioningURI: 'otpauth://totp/BDSPro:fixture%40example.invalid?algorithm=SHA1&digits=6&issuer=BDSPro&period=30&secret=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  expiresAt: '2026-12-01T00:05:00Z' };
test('parse local setup and discard the URI from returned state', () => {
  assert.deepEqual(parseEnrollment(data), { generation: data.generation, secret: 'A'.repeat(32), deadline: Date.parse(data.expiresAt) });
  for (const bad of [
    { ...data, generation: data.generation.slice(0,-1)+'B' },
    { ...data, provisioningURI: data.provisioningURI.replace('otpauth:', 'https:') },
    { ...data, provisioningURI: data.provisioningURI.replace('period=30','period=60') },
    { ...data, provisioningURI: data.provisioningURI+'&secret='+ 'A'.repeat(32) },
    { ...data, expiresAt: 'invalid' },
  ]) assert.throws(() => parseEnrollment(bad), /unexpected_response/);
});
test('recovery response must contain ten distinct canonical display codes', () => {
  const codes = Array.from({length: 10}, (_,i) => 'AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-' + 'ABCDEFGHIJ'[i]+'A');
  assert.deepEqual(readRecoverySet({status:'mfa_enabled',recoveryCodes:codes},'mfa_enabled'), codes);
  for (const bad of [codes.slice(1), Array(10).fill(codes[0]), [...codes.slice(0,9),'invalid']]) {
    assert.throws(() => readRecoverySet({status:'mfa_enabled',recoveryCodes:bad},'mfa_enabled'), /unexpected_response/);
  }
});
