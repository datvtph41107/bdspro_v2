import { message } from '../../core/i18n/index.js';
import { authService } from '../../services/authService.js';
import { accountService } from '../../services/accountService.js';
import { sessionService } from '../../services/sessionService.js';
import { records, removeRecord, sameRecord, matchesSession, publishSessionChange } from '../../core/session/session-store.js';
import { rememberAccount, removeRememberedAccounts } from '../../core/session/remembered-accounts.js';

export async function submitMailboxProof({ selectedRef,setPage }) {
  const record = selectedRef.current;
  if (!record) throw new Error('invalid_session');
  await accountService.requestEmailChangeReauth(record.id);
  if (sameRecord(selectedRef.current, record)) setPage('change-email-mailbox-sent');
  return;
}

export async function submitEmailAuthorization({ emailChangeAuthorization,newEmail,setNewEmail,cooldown,setPage,setNotice,setEmailChangeAuthorization }) {
  const link = emailChangeAuthorization;
  const record = records().find(item => item.id === link?.id);
  if (!record || !link?.token) throw new Error('invalid_or_expired_reauth_proof');
  try {
    const status = await sessionService.session(record.id);
    if (!matchesSession(record, status.session)) throw new Error('invalid_or_expired_reauth_proof');
    const profile = await accountService.me(record.id);
    if (profile.id !== record.user.id || profile.email !== record.user.email || profile.hasPassword) throw new Error('mailbox_reauth_unavailable');
    const result = await accountService.requestEmailChange({ newEmail: newEmail.trim().toLowerCase(), reauthToken: link.token }, record.id);
    setNewEmail(result.newEmail);
    cooldown(result.retryAfter || 60);
    setPage('change-email-sent');
    setNotice(message('feedback.account-actions.verification_link_sent_to_your'));
  } finally { setEmailChangeAuthorization(null); }
  return;
}

export async function submitEmailChange({ selectedRef,user,currentPassword,stepUpBody,newEmail,setNewEmail,cooldown,setPage,setNotice,setCurrentPassword,setMFACode }) {
  const record = selectedRef.current;
  if (!record || !user?.hasPassword) throw new Error('password_not_set');
  try {
    const proof = await authService.reauthenticate({ purpose: 'change_email', currentPassword, ...stepUpBody() }, record.id);
    if (!sameRecord(selectedRef.current, record)) return;
    const result = await accountService.requestEmailChange({ newEmail: newEmail.trim().toLowerCase(), reauthToken: proof.reauthToken }, record.id);
    if (!sameRecord(selectedRef.current, record)) return;
    setNewEmail(result.newEmail);
    cooldown(result.retryAfter || 60);
    setPage('change-email-sent');
    setNotice(message('feedback.account-actions.verification_link_sent_to_your'));
  } catch (err) {
    if (err.message === 'email_already_exists') throw new Error('email_belongs_to_another_account');
    throw err;
  } finally { setCurrentPassword(''); setMFACode(''); }
  return;
}

export async function submitEmailVerification({ emailChangeLink,forgetInvalid,verifyCandidates,refreshRegistry,selectedRef,setExpired,choose,setEmail,clearProof,setEmailChangeLink }) {
  // The fragment selects only public metadata. The HttpOnly cookie
  // and the server's session-bound link proof authorize the mutation.
  const link = emailChangeLink;
  const record = records().find(item => item.id === link?.id);
  if (!record || !link.token || !link.email) throw new Error('invalid_or_expired_email_change_link');
  try {
    const status = await sessionService.session(record.id);
    if (!matchesSession(record, status.session)) throw new Error('invalid_or_expired_email_change_link');
    const profile = await accountService.me(record.id);
    if (profile.id !== record.user.id || profile.email !== record.user.email) throw new Error('invalid_or_expired_email_change_link');
    const result = await accountService.verifyEmailChange({ newEmail: link.email, linkToken: link.token }, record.id);
    forgetInvalid(record, 'email_changed');
    publishSessionChange();
    await verifyCandidates();
    // This response is from the successful authenticated mutation;
    // other tabs do not learn the new address from an expired token.
    const newSession = records().find(item => item.user.id === record.user.id && item.user.email === result.email);
    rememberAccount({ ...record.user, email: result.email }, newSession ? 'active' : 'expired', true);
    refreshRegistry();
    if (sameRecord(selectedRef.current, record) || !selectedRef.current) {
      setExpired(null); choose(null, 'email-changed'); setEmail(result.email); clearProof();
    }
  } catch (err) {
    if (err.message === 'email_already_exists') throw new Error('email_belongs_to_another_account');
    throw err;
  } finally { setEmailChangeLink(null); }
  return;
}

export async function submitPasswordChange({ selectedRef,user,password,confirmPassword,currentPassword,stepUpBody,setCurrentPassword,signOutOthers,forgetInvalid,verifyCandidates,setExpired,choose,setEmail,clearProof,setPassword,setConfirmPassword,setMFACode }) {
  const record = selectedRef.current;
  if (!record || !user?.hasPassword) throw new Error('password_not_set');
  if (password !== confirmPassword) throw new Error('password_confirmation_mismatch');
  try {
    const proof = await authService.reauthenticate({ purpose: 'change_password', currentPassword, ...stepUpBody() }, record.id);
    setCurrentPassword('');
    if (!sameRecord(selectedRef.current, record)) return;
    await accountService.changePassword({ reauthToken: proof.reauthToken, newPassword: password, signOutOthers }, record.id);
    forgetInvalid(record, 'password_changed');
    publishSessionChange();
    await verifyCandidates();
    if (sameRecord(selectedRef.current, record) || !selectedRef.current) {
      setExpired(null);
      choose(null, 'password-changed');
      setEmail(record.user.email);
      clearProof();
    }
  } finally {
    setCurrentPassword(''); setPassword(''); setConfirmPassword(''); setMFACode('');
  }
  return;
}

export async function submitProfile({ selectedRef,displayName,occupation,username,profileDetails,applyProfile,setPage,page,setNotice }) {
  const record = selectedRef.current;
  if (!record) throw new Error('invalid_session');
  await accountService.saveProfile({ displayName: displayName.trim(), occupation, username: username.trim(), ...(page==='profile'?{details:profileDetails}:{}) }, record.id);
  if (!sameRecord(selectedRef.current, record)) return;
  // A committed profile change is safe to repeat if the following read
  // fails. Do not guess server normalization or update another account.
  const data = await accountService.profile(record.id);
  if (!applyProfile(record, data)) return;
  setPage(page==='profile'?'profile':'account');
  setNotice(message('feedback.account-actions.profile_saved'));
  return;
}

export async function submitAccountDeletion({ selectedRef,user,deleteConfirmed,deleteEmail,currentPassword,stepUpBody,choose,clearProof,setEmail,setExpired,setNotice,refreshRegistry,setCurrentPassword,setMFACode }) {
  const record=selectedRef.current;
  if(!record||!user?.hasPassword||!deleteConfirmed||deleteEmail.trim().toLowerCase()!==record.user.email) throw new Error('confirmation_email_mismatch');
  try {
    const result=await accountService.deleteAccount({currentPassword,confirmEmail:deleteEmail,...stepUpBody()},record.id);
    for(const candidate of records()) if(candidate.user.id===record.user.id) removeRecord(candidate);
    removeRememberedAccounts(a=>a.id===record.user.id||a.email===record.user.email);
    publishSessionChange();
    if(sameRecord(selectedRef.current,record)||!selectedRef.current){
      choose(null,'login');clearProof();setEmail('');setExpired(null);setNotice(message('feedback.account-actions.your_account_was_permanently_deleted'));
    }else refreshRegistry();
  } finally {setCurrentPassword('');setMFACode('')}
  return;
}
