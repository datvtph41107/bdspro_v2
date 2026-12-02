import { newPasswordIssue } from '../../core/security/password.js';
import { authService } from '../../services/authService.js';
import { accountService } from '../../services/accountService.js';
import { sessionService } from '../../services/sessionService.js';
import { records, matchesSession } from '../../core/session/session-store.js';

export async function submitMailboxProof(record) {
  if (!record) throw new Error('invalid_session');
  await accountService.requestEmailChangeReauth(record.id);
}

export async function submitEmailAuthorization(link, newEmail, isCurrent) {
  const record = records().find(item => item.id === link?.id);
  if (!record || !link?.token) throw new Error('invalid_or_expired_reauth_proof');
  const status = await sessionService.session(record.id);
  if (!matchesSession(record, status.session)) throw new Error('invalid_or_expired_reauth_proof');
  const profile = await accountService.me(record.id);
  if (profile.id !== record.user.id || profile.email !== record.user.email || profile.hasPassword) throw new Error('mailbox_reauth_unavailable');
  if (!isCurrent()) return null;
  return accountService.requestEmailChange({ newEmail: newEmail.trim().toLowerCase(), reauthToken: link.token }, record.id);
}

export async function submitEmailChange(record, input, stepUp, isCurrent) {
  if (!record) throw new Error('invalid_session');
  const proof = await authService.reauthenticate({ purpose: 'change_email', currentPassword: input.currentPassword, ...stepUp }, record.id);
  if (!isCurrent()) return null;
  return accountService.requestEmailChange({ newEmail: input.newEmail.trim().toLowerCase(), reauthToken: proof.reauthToken }, record.id);
}

export async function submitEmailVerification(link, isCurrent) {
  // The fragment selects public metadata. Cookie and server proof authorize the mutation.
  const record = records().find(item => item.id === link?.id);
  if (!record || !link.token || !link.email) throw new Error('invalid_or_expired_email_change_link');
  const status = await sessionService.session(record.id);
  if (!matchesSession(record, status.session)) throw new Error('invalid_or_expired_email_change_link');
  const profile = await accountService.me(record.id);
  if (profile.id !== record.user.id || profile.email !== record.user.email) throw new Error('invalid_or_expired_email_change_link');
  if (!isCurrent()) return null;
  const result = await accountService.verifyEmailChange({ newEmail: link.email, linkToken: link.token }, record.id);
  return { record, email: result.email };
}

export async function submitPasswordChange(record, input, stepUp, isCurrent) {
  if (!record) throw new Error('invalid_session');
  if (newPasswordIssue(input.password)) throw new Error('invalid_new_password');
  if (input.password !== input.confirmPassword) throw new Error('password_confirmation_mismatch');
  const proof = await authService.reauthenticate({ purpose: 'change_password', currentPassword: input.currentPassword, ...stepUp }, record.id);
  if (!isCurrent(record)) return false;
  await accountService.changePassword({ reauthToken: proof.reauthToken, newPassword: input.password, signOutOthers: input.signOutOthers }, record.id);
  return true;
}

export async function submitProfile(record, input, isCurrent) {
  if (!record) throw new Error('invalid_session');
  const { displayName, occupation, username, details } = input;
  await accountService.saveProfile({ displayName: displayName.trim(), occupation, username: username.trim(), ...(details ? { details } : {}) }, record.id);
  if (!isCurrent()) return null;
  // Read canonical server normalization rather than applying speculative metadata.
  return accountService.profile(record.id);
}

export async function submitAccountDeletion(record, input, stepUp) {
  if (!record || !input.confirmed || input.email.trim().toLowerCase() !== record.user.email) {
    throw new Error('confirmation_email_mismatch');
  }
  await accountService.deleteAccount({ currentPassword: input.currentPassword, confirmEmail: input.email, ...stepUp }, record.id);
}
