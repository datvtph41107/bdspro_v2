import { newPasswordIssue } from '../../core/security/password.ts';
import { authService } from '../../services/authService.ts';
import { accountService } from '../../services/accountService.ts';
import { matchesProfile } from '../../core/session/sessionStorage.ts';

export async function submitMailboxProof(record) {
  if (!record) throw new Error('invalid_session');
  await accountService.requestEmailChangeReauth(record.id);
}

export async function submitEmailAuthorization(record, link, newEmail, isCurrent) {
  if (!record || record.id !== link?.id || !link?.token) throw new Error('invalid_or_expired_reauth_proof');
  const snapshot = await accountService.restoreProfile(record.id);
  if (!matchesProfile(record, snapshot)) throw new Error('invalid_or_expired_reauth_proof');
  const profile = snapshot.user;
  if (profile.hasPassword) throw new Error('mailbox_reauth_unavailable');
  if (!isCurrent()) return null;
  return accountService.requestEmailChange({ newEmail: newEmail.trim().toLowerCase(), reauthToken: link.token }, record.id);
}

export async function submitEmailChange(record, input, stepUp, isCurrent) {
  if (!record) throw new Error('invalid_session');
  const proof = await authService.reauthenticate({ purpose: 'change_email', currentPassword: input.currentPassword, ...stepUp }, record.id);
  if (!isCurrent()) return null;
  return accountService.requestEmailChange({ newEmail: input.newEmail.trim().toLowerCase(), reauthToken: proof.reauthToken }, record.id);
}

export async function submitEmailVerification(record, link, isCurrent) {
  // The caller captures candidate metadata before admission. Cookie and server
  // proof, not the fragment or local registry, authorize the mutation.
  if (!record || record.id !== link?.id || !link?.token || !link.email) throw new Error('invalid_or_expired_email_change_link');
  const snapshot = await accountService.restoreProfile(record.id);
  if (!matchesProfile(record, snapshot)) throw new Error('invalid_or_expired_email_change_link');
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
  await accountService.saveProfile({ displayName: displayName.trim(), occupation, ...(username !== undefined ? { username: username.trim() } : {}), ...(details ? { details } : {}) }, record.id);
  if (!isCurrent()) return null;
  // Read canonical server normalization rather than applying speculative metadata.
  return accountService.restoreProfile(record.id);
}

export async function submitAccountDeletion(record, input, stepUp) {
  if (!record || !input.confirmed || input.email.trim().toLowerCase() !== record.user.email) {
    throw new Error('confirmation_email_mismatch');
  }
  await accountService.deleteAccount({ currentPassword: input.currentPassword, confirmEmail: input.email, ...stepUp }, record.id);
}
