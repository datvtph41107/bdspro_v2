import { newPasswordIssue } from '../../core/security/password.js';
import { isValidFactorCode } from '../../core/security/mfa-factor.js';
import { authService } from '../../services/authService.ts';
import { newMFABrowserToken } from '../../core/security/mfa-login.js';

export async function submitRegistration({ username,address,password }) {
  if (newPasswordIssue(password)) throw new Error('invalid_new_password');
  return authService.register({ username: username.trim(), email: address, password });
}

export async function submitLogin({ email,password,staySignedIn }) {
  const browserToken = newMFABrowserToken();
  const data = await authService.login({ identifier: email.trim(), password, staySignedIn, browserToken });
  return { data, browserToken };
}

export async function submitMFA(proof,{factor,code},isCurrent=()=>true) {
  if (!proof || Date.now() >= proof.deadline) throw new Error('invalid_or_expired_mfa_proof');
  if (!isValidFactorCode(factor,code)) throw new Error('invalid_mfa_code');
  const { mfaService } = await import('../../services/mfaService.ts');
  if (!isCurrent()) return null;
  if (Date.now() >= proof.deadline) throw new Error('invalid_or_expired_mfa_proof');
  return mfaService.completeMFA({loginProof:proof.loginProof,browserToken:proof.browserToken,factor,code});
}

export async function submitPasswordReset({ email,resetToken,password }) {
  if (newPasswordIssue(password)) throw new Error('invalid_new_password');
  return authService.reset({email,resetToken,password});
}
