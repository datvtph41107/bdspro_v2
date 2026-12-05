import { authService } from '../../services/authService.js';
import { accountService } from '../../services/accountService.ts';

export async function submitGoogleLink(record, body, stepUp) {
  if (!record || !body?.code || !body?.state || !body?.browserToken) throw new Error('invalid_google_link_session');
  await authService.googleComplete({ ...body, ...(stepUp.factor ? { factor: stepUp.factor, mfaCode: stepUp.code } : {}) }, record.id);
}

export async function submitGoogleUnlink(record, currentPassword, stepUp, isCurrent) {
  if (!record) throw new Error('invalid_session');
  const proof = await authService.reauthenticate({ purpose: 'unlink_google', currentPassword, ...stepUp }, record.id);
  if (!isCurrent()) return false;
  await accountService.unlinkGoogle({ reauthToken: proof.reauthToken }, record.id);
  return true;
}
