import { request } from '../core/http/request.js';


export const accountService = {
  me: sessionId => request('/api/v1/me', { sessionId }),
  deleteAccount: (body,sessionId) => request('/api/v1/me/delete',{method:'POST',body,sessionId}),
  securityHistory: sessionId => request('/api/v1/me/security-history',{sessionId}),
  exportAccountData: sessionId => request('/api/v1/me/data/export',{method:'POST',sessionId}),
  signInMethods: sessionId => request('/api/v1/me/sign-in-methods', { sessionId }),
  unlinkGoogle: (body, sessionId) => request('/api/v1/me/sign-in-methods/google/unlink', { method: 'POST', body, sessionId }),
  requestEmailChangeReauth: sessionId => request('/api/v1/me/email/change/reauth', { method: 'POST', sessionId }),
  requestEmailChange: (body, sessionId) => request('/api/v1/me/email/change/request', { method: 'POST', body, sessionId }),
  verifyEmailChange: (body, sessionId) => request('/api/v1/me/email/change/verify', { method: 'POST', body, sessionId }),
  changePassword: (body, sessionId) => request('/api/v1/me/password/change', { method: 'POST', body, sessionId }),
  profile: sessionId => request('/api/v1/me/profile', { sessionId }),
  saveProfile: (body, sessionId) => request('/api/v1/me/profile', { method: 'PUT', body, sessionId }),
};
