import { api } from '../core/http/api.js';
import { decodeReauthentication, decodeResetLink, decodePasswordReset, decodePrimaryLogin, decodeGoogleStart } from './contracts/auth.contract.js';

import { decodeSignInRequired } from './contracts/account.contract.js';

export const authService = {
  /** @param {import('./contracts/auth.contract.js').RegisterRequest} body */
  register: body => api.public.post('/auth/register', body),
  resendRegistration: body => api.public.post('/auth/register/resend', body),
  verifyRegistration: body => api.public.post('/auth/register/verify', body),
  verifyRegistrationLink: body => api.public.post('/auth/register/verify/link', body),
  registrationStatus: body => api.public.post('/auth/register/status', body),
  /** @param {import('./contracts/auth.contract.js').LoginRequest} body @returns {Promise<import('./contracts/auth.contract.js').LoginResponse>} */
  login: body => api.issuance.post('/auth/login', body).then(decodePrimaryLogin),
  /** @param {import('./contracts/auth.contract.js').ResetPasswordRequest} body */
  reset: body => api.public.post('/auth/password/reset', body).then(decodePasswordReset),
  reauthenticate: (body, sessionId) => api.session(sessionId).post('/auth/reauth', body).then(decodeReauthentication),
  forgotLink: body => api.public.post('/auth/password/forgot', body),
  validateResetLink: (body, options) => api.public.post('/auth/password/reset/link/validate', body, options).then(decodeResetLink),
  googleStart: (intent, sessionId, staySignedIn = false) =>
    (intent === 'link' ? api.session(sessionId) : api.public).post('/auth/google/start', { intent, staySignedIn }).then(decodeGoogleStart),
  googleComplete: (body, sessionId) =>
    (sessionId ? api.session(sessionId) : api.issuance).post('/auth/google/complete', body).then(sessionId ? data=>decodeSignInRequired(data,'google_linked') : decodePrimaryLogin),
};
