import { codePointLength, utf8Length } from '../validation/text.js';

export const MAX_PASSWORD_BYTES = 256;

// Mirror validPassword in user.go for immediate feedback only.
// Password policy, blocklist and authentication remain server authoritative.
export function newPasswordIssue(value) {
  if (typeof value !== 'string' || !value.isWellFormed()) return 'invalidUnicode';
  if (codePointLength(value) < 15) return 'tooShort';
  if (utf8Length(value) > MAX_PASSWORD_BYTES) return 'tooLong';
  return null;
}
