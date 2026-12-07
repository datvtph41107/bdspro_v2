import { codePointLength, utf8Length } from '../validation/text.ts';

export const MIN_PASSWORD_CHARACTERS = 15;
export const MAX_PASSWORD_BYTES = 256;

// Mirror validPassword in password.go for immediate feedback only.
// Password policy, blocklist and authentication remain server authoritative.
export function newPasswordIssue(value: unknown) {
  if (typeof value !== 'string' || !value.isWellFormed()) return 'invalidUnicode';
  if (codePointLength(value) < MIN_PASSWORD_CHARACTERS) return 'tooShort';
  if (utf8Length(value) > MAX_PASSWORD_BYTES) return 'tooLong';
  return null;
}
