import { newPasswordIssue } from '../../core/security/password.ts';
import { isValidFactorCode } from '../../core/security/mfaFactor.ts';
import { authService } from '../../services/authService.ts';
import { newMFABrowserToken } from '../../core/security/mfaLogin.ts';

import type { mfaLoginChallenge } from '../../core/security/mfaLogin.ts';
import type { mfaService } from '../../services/mfaService.ts';

type RegistrationInput = Omit<Parameters<typeof authService.register>[0], 'email'> & { address: string };
type LoginInput = Omit<Parameters<typeof authService.login>[0], 'identifier' | 'browserToken'> & { email: string };
type MFAInput = Pick<Parameters<typeof mfaService.completeMFA>[0], 'factor' | 'code'>;

export async function submitRegistration({ username, address, password }: RegistrationInput) {
  if (newPasswordIssue(password)) throw new Error('invalid_new_password');
  return authService.register({ username: username.trim(), email: address, password });
}

export async function submitLogin({ email, password, staySignedIn }: LoginInput) {
  const browserToken = newMFABrowserToken();
  const data = await authService.login({ identifier: email.trim(), password, staySignedIn, browserToken });
  return { data, browserToken };
}

export async function submitMFA(proof: ReturnType<typeof mfaLoginChallenge>, { factor, code }: MFAInput, isCurrent: () => boolean = () => true) {
  if (!proof || Date.now() >= proof.deadline) throw new Error('invalid_or_expired_mfa_proof');
  if (!isValidFactorCode(factor,code)) throw new Error('invalid_mfa_code');
  const { mfaService } = await import('../../services/mfaService.ts');
  if (!isCurrent()) return null;
  if (Date.now() >= proof.deadline) throw new Error('invalid_or_expired_mfa_proof');
  return mfaService.completeMFA({loginProof:proof.loginProof,browserToken:proof.browserToken,factor,code});
}

export async function submitPasswordReset({ email, resetToken, password }: Parameters<typeof authService.reset>[0]) {
  if (newPasswordIssue(password)) throw new Error('invalid_new_password');
  return authService.reset({email,resetToken,password});
}
