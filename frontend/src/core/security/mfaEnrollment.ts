import { isObject } from '../http/contract.ts';
import { isValidFactorCode } from './mfaFactor.ts';

// Treat the provisioning URI as a secret. Parse locally; never navigate to it
// or send it to a remote QR renderer.
export function parseEnrollment(data: unknown) {
  if (!isObject(data) || data.status !== 'mfa_enrollment_pending' ||
      typeof data.generation !== 'string' || !/^[A-Za-z0-9_-]{21}[AQgw]$/.test(data.generation) ||
      typeof data.provisioningURI !== 'string' || typeof data.expiresAt !== 'string') {
    throw new Error('unexpected_response');
  }
  let uri: URL;
  try { uri = new URL(data.provisioningURI); } catch { throw new Error('unexpected_response'); }
  const secret = uri.searchParams.get('secret');
  const deadline = Date.parse(data.expiresAt);
  const expected = { issuer: 'BDSPro', algorithm: 'SHA1', digits: '6', period: '30' };
  if (uri.protocol !== 'otpauth:' || uri.hostname !== 'totp' || uri.port || uri.username || uri.password || uri.hash ||
      !uri.pathname.startsWith('/BDSPro:') || uri.pathname.length <= 8 ||
      uri.searchParams.getAll('secret').length !== 1 || secret === null || !/^[A-Z2-7]{32}$/.test(secret) ||
      [...uri.searchParams.keys()].length !== 5 ||
      Object.entries(expected).some(([key, value]) => uri.searchParams.getAll(key).length !== 1 || uri.searchParams.get(key) !== value) ||
      !Number.isFinite(deadline)) throw new Error('unexpected_response');
  return { generation: data.generation, secret, deadline };
}

export function readRecoverySet(data: unknown, expectedStatus: 'mfa_enabled' | 'recovery_codes_regenerated'): string[] {
  if (!isObject(data) || data.status !== expectedStatus || !Array.isArray(data.recoveryCodes)) {
    throw new Error('unexpected_response');
  }
  const codes: unknown[] = data.recoveryCodes;
  if (codes.length !== 10 ||
      !codes.every((code): code is string =>
        typeof code === 'string' && code.length === 32 && isValidFactorCode('recovery', code)) ||
      new Set(codes).size !== 10) throw new Error('unexpected_response');
  return [...codes];
}
