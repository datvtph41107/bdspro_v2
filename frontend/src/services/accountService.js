import { api } from '../core/http/api.js';
import { decodeUser, decodeProfile, decodePublicProfile, decodeSignInMethods, decodeSecurityHistory, decodeAccountExport, decodeDeletion } from './contracts/account.contract.js';


export const accountService = {
  me: sessionId => api.session(sessionId).get('/me').then(decodeUser),
  deleteAccount: (body,sessionId) => api.session(sessionId).post('/me/delete', body).then(decodeDeletion),
  securityHistory: sessionId => api.session(sessionId).get('/me/security-history').then(decodeSecurityHistory),
  exportAccountData: sessionId => api.session(sessionId).post('/me/data/export').then(decodeAccountExport),
  signInMethods: (sessionId, options) => api.session(sessionId).get('/me/sign-in-methods', options).then(decodeSignInMethods),
  unlinkGoogle: (body, sessionId) => api.session(sessionId).post('/me/sign-in-methods/google/unlink', body),
  requestEmailChangeReauth: sessionId => api.session(sessionId).post('/me/email/change/reauth'),
  requestEmailChange: (body, sessionId) => api.session(sessionId).post('/me/email/change/request', body),
  verifyEmailChange: (body, sessionId) => api.session(sessionId).post('/me/email/change/verify', body),
  changePassword: (body, sessionId) => api.session(sessionId).post('/me/password/change', body),
  profile: (sessionId, options) => api.session(sessionId).get('/me/profile', options).then(decodeProfile),
  publicProfile: (username,options) => api.public.get('/profiles/'+encodeURIComponent(username),options).then(decodePublicProfile),
  saveProfile: (body, sessionId) => api.session(sessionId).put('/me/profile', body),
};
