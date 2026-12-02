import { newPasswordIssue } from '../../core/security/password.js';
import { authService } from '../../services/authService.js';
import { mfaService } from '../../services/mfaService.js';
import { records, publishSessionChange } from '../../core/session/session-store.js';
import { rememberedAccounts, rememberAccount } from '../../core/session/remembered-accounts.js';
import { newMFABrowserToken } from '../../core/security/mfa-login.js';

export async function submitRegistration({ username,address,password,beginRegistration }) {
  if (newPasswordIssue(password)) throw new Error('invalid_new_password');
  try { beginRegistration(await authService.register({ username: username.trim(), email: address, password }), address); }
  catch (err) {
    if (err.status === 503 && err.body?.browserToken) {
      beginRegistration(err.body, address);
    }
    throw err;
  }
  return;
}

export async function submitLogin({ email,password,staySignedIn,acceptPrimaryLogin }) {
  const browserToken = newMFABrowserToken();
  await acceptPrimaryLogin(await authService.login({ identifier: email.trim(), password, staySignedIn, browserToken }), browserToken);
  return;
}

export async function submitMFA({ mfaLogin,navigate,mfaFactor,mfaCode,clearProof,acceptSession,setMFACode }) {
  if (!mfaLogin || Date.now() >= mfaLogin.deadline) {
    navigate('login');
    throw new Error('invalid_or_expired_mfa_proof');
  }
  try {
    const data = await mfaService.completeMFA({
      loginProof: mfaLogin.loginProof, browserToken: mfaLogin.browserToken,
      factor: mfaFactor, code: mfaCode,
    });
    // Completion must be an authenticated response, never a new challenge.
    clearProof();
    await acceptSession(data);
  } catch (err) {
    if (err.message === 'invalid_or_expired_mfa_proof') navigate('login');
    throw err;
  } finally { setMFACode(''); }
  return;
}

export async function submitForgotPassword({ address,setEmail,cooldown,setPage }) {
  await authService.forgotLink({ email: address }); setEmail(address); cooldown(); setPage('email-sent');
  return;
}

export async function submitPasswordReset({ email,resetToken,password,selectedRef,checkSelected,verifyCandidates,refreshRegistry,choose,setEmail,navigate }) {
  if (newPasswordIssue(password)) throw new Error('invalid_new_password');
  const resetEmail = email;
  await authService.reset({ email: resetEmail, resetToken, password });
  // The server invalidates this account's old sessions. Do not clear
  // another account or a new session issued concurrently after reset.
  const record = selectedRef.current;
  if (record?.user.email === resetEmail) await checkSelected(record);
  await verifyCandidates();
  const saved = rememberedAccounts().find(a => a.email === resetEmail);
  if (saved && !records().some(item => item.user.email === resetEmail)) rememberAccount(saved, 'expired');
  refreshRegistry();
  publishSessionChange();
  choose(null, 'reset-success');
  setEmail(resetEmail); navigate('reset-success');
  return;
}
