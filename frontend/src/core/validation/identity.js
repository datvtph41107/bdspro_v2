import { newPasswordIssue, MAX_PASSWORD_BYTES } from '../security/password.ts';
import { utf8Length } from './text.ts';

// Presentation checks mirror the current backend limits. Server-side
// identity, password and email validation remains authoritative.
const usernamePattern = /^[A-Za-z0-9][A-Za-z0-9_]*$/;

export function emailIssue(value) {
  const address = value.trim();
  if (!address) return 'emailRequired';
  if (!address.isWellFormed() || utf8Length(address) > 254 || !/^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+$/.test(address)) return 'emailInvalid';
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
  if (typeof value !== 'string' || !value.isWellFormed()) return 'invalidUnicode';
  if (utf8Length(value) > MAX_PASSWORD_BYTES) return 'tooLong';
  return null;
}

export const currentPasswordIssue = value => passwordIssue(value);
const newPasswordRule = value => passwordIssue(value, true);
export const signInRules = Object.freeze({ email: identifierIssue, password: currentPasswordIssue });
export const signUpRules = Object.freeze({ email: emailIssue, username: usernameIssue, password: newPasswordRule });
export const recoveryRules = Object.freeze({ email: emailIssue });
export const resetPasswordRules = Object.freeze({ password: newPasswordRule });

export const changePasswordRules = Object.freeze({
  currentPassword: currentPasswordIssue,
  password: newPasswordRule,
  confirmPassword: (value, values) => !value ? 'confirmPasswordRequired' :
    value !== values.password ? 'passwordMismatch' : null,
});
export function changedEmailIssue(value, values) {
  return emailIssue(value) || (value.trim().toLowerCase() === values.currentEmail?.trim().toLowerCase() ? 'emailUnchanged' : null);
}
export const changeEmailRules = Object.freeze({ newEmail: changedEmailIssue, currentPassword: currentPasswordIssue });
export const mailboxEmailRules = Object.freeze({ newEmail: changedEmailIssue });
export const deleteAccountRules = Object.freeze({
  currentPassword: currentPasswordIssue,
  email: (value, values) => emailIssue(value) || (value.trim().toLowerCase() !== values.currentEmail?.trim().toLowerCase() ? 'emailConfirmationMismatch' : null),
});
export const currentPasswordRules = Object.freeze({ password: currentPasswordIssue });
