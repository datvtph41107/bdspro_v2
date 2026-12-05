import { isObject } from '../http/contract.ts';

// Primary proof and browser possession are transient capabilities, not
// session records. The caller keeps them only in component memory.
const opaqueToken = /^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/;

export function newMFABrowserToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function mfaLoginChallenge(data: unknown, browserToken: unknown, now = Date.now()) {
  if (!isObject(data) || data.status !== 'mfa_required') return null;
  if (typeof data.loginProof !== 'string' || !opaqueToken.test(data.loginProof) ||
      typeof browserToken !== 'string' || !opaqueToken.test(browserToken) ||
      data.loginProof === browserToken ||
      typeof data.expiresIn !== 'number' || !Number.isInteger(data.expiresIn) || data.expiresIn <= 0 || data.expiresIn > 300 ||
      ['session', 'user', 'accessToken', 'tokenType'].some(key => Object.hasOwn(data, key))) {
    throw new Error('unexpected_response');
  }
  return { loginProof: data.loginProof, browserToken, deadline: now + data.expiresIn * 1000 };
}
