import { codePointLength, utf8Length } from '../validation/text.ts';

export const MIN_PASSWORD_CHARACTERS = 15;
export const MAX_PASSWORD_BYTES = 256;

// One measurement contract for field guidance and new-password validation.
// A malformed string must not be measured as a replacement-character password.
export function passwordMeasurements(value: unknown) {
  if (typeof value !== 'string' || !value.isWellFormed()) return null;
  return { characters: codePointLength(value), bytes: utf8Length(value) };
}

// Existing credentials are not required to meet today's creation minimum.
export function currentPasswordIssue(value: unknown) {
  if (value === '') return 'passwordRequired';
  if (typeof value !== 'string' || !value.isWellFormed()) return 'invalidUnicode';
  if (utf8Length(value) > MAX_PASSWORD_BYTES) return 'tooLong';
  return null;
}

// Mirror validPassword in password.go for immediate feedback only.
// The server remains authoritative for blocklist and authentication.
export function newPasswordIssue(value: unknown) {
  const measured = passwordMeasurements(value);
  if (!measured) return 'invalidUnicode';
  if (measured.characters < MIN_PASSWORD_CHARACTERS) return 'tooShort';
  if (measured.bytes > MAX_PASSWORD_BYTES) return 'tooLong';
  return null;
}
