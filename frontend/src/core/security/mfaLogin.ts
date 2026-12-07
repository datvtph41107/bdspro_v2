import { isObject } from '../http/contract.ts';

// Primary proof and browser possession are transient capabilities, not
// session records. The caller keeps them only in component memory.
const opaqueToken = /^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/;

export function newMFABrowserToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export type MFALoginProof = {
  status: 'mfa_required';
  loginProof: string;
  expiresIn: number;
};

// Shared security decoder: primary login cannot expose an incomplete proof
// or a response mixing challenge and session issuance. Keep only wire fields.
export function decodeMFALoginProof(data: unknown): MFALoginProof {
  if (!isObject(data) || data.status !== 'mfa_required' ||
      typeof data.loginProof !== 'string' || !opaqueToken.test(data.loginProof) ||
      typeof data.expiresIn !== 'number' || !Number.isInteger(data.expiresIn) || data.expiresIn <= 0 || data.expiresIn > 300 ||
      ['session', 'user', 'accessToken', 'tokenType', 'transport'].some(key => Object.hasOwn(data, key))) {
    throw new Error('unexpected_response');
  }
  return { status: 'mfa_required', loginProof: data.loginProof, expiresIn: data.expiresIn };
}

export function mfaLoginChallenge(data: unknown, browserToken: unknown, now = Date.now()) {
  if (!isObject(data) || data.status !== 'mfa_required') return null;
  const { loginProof, expiresIn } = decodeMFALoginProof(data);
  if (typeof browserToken !== 'string' || !opaqueToken.test(browserToken) || loginProof === browserToken) {
    throw new Error('unexpected_response');
  }
  return { loginProof, browserToken, deadline: now + expiresIn * 1000 };
}
