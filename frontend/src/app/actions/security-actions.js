import { authService } from '../../services/authService.js';
import { accountService } from '../../services/accountService.js';
import { sameRecord } from '../../core/session/session-store.js';

export async function submitGoogleLink({ selectedRef,callback,stepUpBody,googleBody,password,signInMethodChanged,setCallback,setPassword,setMFACode,setPage }) {
  const record = selectedRef.current;
  if (!callback || !record) throw new Error('Phiên liên kết không hợp lệ.');
  try {
    const factor = stepUpBody();
    await authService.googleComplete({ ...googleBody(callback, password), ...(factor.factor ? {factor:factor.factor,mfaCode:factor.code} : {}) }, record.id);
    await signInMethodChanged(record, 'google_linked');
  } finally {
    setCallback(null); setPassword(''); setMFACode('');
    if (sameRecord(selectedRef.current, record)) setPage('account');
  }
  return;
}

export async function submitGoogleUnlink({ selectedRef,currentPassword,stepUpBody,signInMethodChanged,setCurrentPassword,setMFACode }) {
  const record = selectedRef.current;
  if (!record) throw new Error('invalid_session');
  try {
    const proof = await authService.reauthenticate({ purpose: 'unlink_google', currentPassword, ...stepUpBody() }, record.id);
    if (!sameRecord(selectedRef.current, record)) return;
    await accountService.unlinkGoogle({ reauthToken: proof.reauthToken }, record.id);
    await signInMethodChanged(record, 'google_unlinked');
  } finally { setCurrentPassword(''); setMFACode(''); }
  return;
}
