import { api } from '../core/http/api.ts';
import { decode } from '../core/http/contract.ts';
import { decodeUser, decodeProfile, decodeRestoreProfile, decodeSignInMethods, decodeSecurityHistory, decodeAccountExport, decodeDeletion, decodeEmailChangeRequest, decodeEmailChangeVerification, decodeSignInRequired, decodeProfileSaved, decodeEmailChangeReauth } from './contracts/account.contract.js';


export const accountService = {
  me: sessionId => api.session(sessionId).get('/me').then(decodeUser),
  deleteAccount: (body,sessionId) => api.session(sessionId).post('/me/delete', body).then(decodeDeletion),
  securityHistory: (sessionId, options) => api.session(sessionId).get('/me/security-history', options).then(decodeSecurityHistory),
  exportAccountData: sessionId => api.session(sessionId).post('/me/data/export').then(decodeAccountExport),
  signInMethods: (sessionId, options) => api.session(sessionId).get('/me/sign-in-methods', options).then(decodeSignInMethods),
  unlinkGoogle: (body, sessionId) => api.session(sessionId).post('/me/sign-in-methods/google/unlink', body).then(data=>decodeSignInRequired(data,'google_unlinked')),
  requestEmailChangeReauth: sessionId => api.session(sessionId).post('/me/email/change/reauth').then(decodeEmailChangeReauth),
  requestEmailChange: (body, sessionId) => {
    const email = body.newEmail.trim().toLowerCase();
    return api.session(sessionId).post('/me/email/change/request', body)
      .then(decodeEmailChangeRequest)
      .then(data => decode(data, value => value.newEmail === email));
  },
  verifyEmailChange: (body, sessionId) => {
    const email = body.newEmail.trim().toLowerCase();
    return api.session(sessionId).post('/me/email/change/verify', body)
      .then(decodeEmailChangeVerification)
      .then(data => decode(data, value => value.email === email));
  },
  changePassword: (body, sessionId) => api.session(sessionId).post('/me/password/change', body).then(data=>decodeSignInRequired(data,'password_changed')),
  profile: (sessionId, options) => api.session(sessionId).get('/me/profile', options).then(decodeProfile),
  restoreProfile: (sessionId, options) => api.session(sessionId).get('/me/profile', options).then(decodeRestoreProfile),
  saveProfile: (body, sessionId) => api.session(sessionId).put('/me/profile', body).then(decodeProfileSaved),
};
