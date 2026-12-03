import { newPasswordIssue } from '../security/password.js';

// Presentation checks mirror the current backend limits. Server-side
// identity, password and email validation remains authoritative.
const encoder = new TextEncoder();
const bytes = value => encoder.encode(value).length;
const usernamePattern = /^[A-Za-z0-9][A-Za-z0-9_]*$/;

export function emailIssue(value) {
  const address = value.trim();
  if (!address) return 'emailRequired';
  if (bytes(address) > 254 || !/^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+$/.test(address)) return 'emailInvalid';
  return null;
}

export function usernameIssue(value) {
  const name = value.trim();
  if (!name) return 'usernameRequired';
  if (name.length < 3 || name.length > 32) return 'usernameLength';
  if (!usernamePattern.test(name)) return 'usernameInvalid';
  return null;
}

export function identifierIssue(value) {
  if (!value.trim()) return 'identifierRequired';
  return value.includes('@')
    ? emailIssue(value) ? 'identifierInvalid' : null
    : usernameIssue(value) ? 'identifierInvalid' : null;
}

export function passwordIssue(value, isNew = false) {
  if (!value) return 'passwordRequired';
  if (isNew) return newPasswordIssue(value);
  if (bytes(value) > 256) return 'tooLong';
  return null;
}

export const registrationErrorFields = Object.freeze({
  email_already_exists: 'email',
  invalid_username: 'username',
  username_already_exists: 'username',
  invalid_new_password: 'password',
  password_blocked: 'password',
});

export const signInRules = Object.freeze({ email: identifierIssue, password: passwordIssue });
export const signUpRules = Object.freeze({ email: emailIssue, username: usernameIssue, password: value => passwordIssue(value, true) });
export const recoveryRules = Object.freeze({ email: emailIssue });
export const resetPasswordRules = Object.freeze({ password: signUpRules.password });
