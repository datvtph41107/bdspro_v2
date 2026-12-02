import { api } from '../core/http/api.js';


export const accountService = {
  me: sessionId => api.session(sessionId).get('/me'),
  deleteAccount: (body,sessionId) => api.session(sessionId).post('/me/delete', body),
  securityHistory: sessionId => api.session(sessionId).get('/me/security-history'),
  exportAccountData: sessionId => api.session(sessionId).post('/me/data/export'),
  signInMethods: sessionId => api.session(sessionId).get('/me/sign-in-methods'),
  unlinkGoogle: (body, sessionId) => api.session(sessionId).post('/me/sign-in-methods/google/unlink', body),
  requestEmailChangeReauth: sessionId => api.session(sessionId).post('/me/email/change/reauth'),
  requestEmailChange: (body, sessionId) => api.session(sessionId).post('/me/email/change/request', body),
  verifyEmailChange: (body, sessionId) => api.session(sessionId).post('/me/email/change/verify', body),
  changePassword: (body, sessionId) => api.session(sessionId).post('/me/password/change', body),
  profile: sessionId => api.session(sessionId).get('/me/profile'),
  saveProfile: (body, sessionId) => api.session(sessionId).put('/me/profile', body),
};
