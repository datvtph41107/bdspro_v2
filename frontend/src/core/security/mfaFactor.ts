// UI format only; the server verifies and consumes the factor.
const totp = Object.freeze({ inputMode: 'numeric' as const, pattern: '[0-9]{6}', maxLength: 6 });
const recovery = Object.freeze({ inputMode: 'text' as const, maxLength: 32 });
const totpPattern = /^[0-9]{6}$/;
const recoveryPattern = /^[A-Z2-7]{25}[AEIMQUY4]$/;
const groupedRecoveryPattern = /^(?:[A-Z2-7]{4}-){6}[A-Z2-7][AEIMQUY4]$/;

export function factorInput(factor: unknown) {
  if (factor === 'totp') return totp;
  if (factor === 'recovery') return recovery;
  throw new Error('invalid_mfa_factor');
}

export function normalizeFactorCode(factor: unknown, code: string) {
  return factor === 'totp' ? code.replace(/[^0-9]/g, '').slice(0, 6) : code;
}

export function isValidFactorCode(factor: unknown, code: unknown) {
  if (typeof code !== 'string') return false;
  if (factor === 'totp') return code.length === 6 && totpPattern.test(code);
  if (factor === 'recovery') return (code.length === 26 && recoveryPattern.test(code)) || (code.length === 32 && groupedRecoveryPattern.test(code));
  return false;
}

export function factorIssue(factor: unknown, code: unknown) {
  if (!code) return factor === 'recovery' ? 'recoveryCodeRequired' : 'codeRequired';
  return isValidFactorCode(factor, code) ? null : factor === 'recovery' ? 'recoveryCodeInvalid' : 'codeInvalid';
}
