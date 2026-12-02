// UI format only; the server verifies and consumes the factor.
const totp = Object.freeze({ inputMode: 'numeric', pattern: '[0-9]{6}', maxLength: 6 });
const recovery = Object.freeze({ inputMode: 'text', maxLength: 32 });

export function factorInput(factor) {
  if (factor === 'totp') return totp;
  if (factor === 'recovery') return recovery;
  throw new Error('invalid_mfa_factor');
}

export function normalizeFactorCode(factor, code) {
  return factor === 'totp' ? code.replace(/[^0-9]/g, '') : code;
}

export function isValidFactorCode(factor, code) {
  if (typeof code !== 'string') return false;
  if (factor === 'totp') return /^[0-9]{6}$/.test(code);
  if (factor === 'recovery') return [26, 32].includes(code.length);
  return false;
}
