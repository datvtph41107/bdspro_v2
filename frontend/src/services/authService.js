import { api } from '../core/http/api.ts';
import { decodeReauthentication, decodeRecoveryRequest, decodeResetLink, decodePasswordReset, decodePrimaryLogin, decodeGoogleStart, decodeRegistrationStatus, decodeVerifiedRegistration } from './contracts/auth.contract.js';

import { decodeSignInRequired } from './contracts/account.contract.js';

export const authService = {
  /** @param {import('./contracts/auth.contract.js').RegisterRequest} body */
  register: body => api.public.post('/auth/register', body),
  resendRegistration: body => api.public.post('/auth/register/resend', body),
  verifyRegistration: body => api.public.post('/auth/register/verify', body).then(data=>decodeVerifiedRegistration(data,body.email)),
  verifyRegistrationLink: body => api.public.post('/auth/register/verify/link', body).then(data=>decodeVerifiedRegistration(data,body.email)),
  registrationStatus: body => api.public.post('/auth/register/status', body).then(decodeRegistrationStatus),
  /** @param {import('./contracts/auth.contract.js').LoginRequest} body @returns {Promise<import('./contracts/auth.contract.js').LoginResponse>} */
  login: body => api.issuance.post('/auth/login', body).then(decodePrimaryLogin),
  /** @param {import('./contracts/auth.contract.js').ResetPasswordRequest} body */
  reset: body => api.public.post('/auth/password/reset', body).then(decodePasswordReset),
  reauthenticate: (body, sessionId) => api.session(sessionId).post('/auth/reauth', body).then(decodeReauthentication),
  forgotLink: body => api.public.post('/auth/password/forgot', body).then(decodeRecoveryRequest),
  validateResetLink: (body, options) => api.public.post('/auth/password/reset/link/validate', body, options).then(decodeResetLink),
  googleStart: (intent, sessionId, staySignedIn = false) =>
    (intent === 'link' ? api.session(sessionId) : api.public).post('/auth/google/start', { intent, staySignedIn }).then(decodeGoogleStart),
  googleComplete: (body, sessionId) =>
    (sessionId ? api.session(sessionId) : api.issuance).post('/auth/google/complete', body).then(sessionId ? data=>decodeSignInRequired(data,'google_linked') : decodePrimaryLogin),
};
