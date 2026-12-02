import { api } from '../core/http/api.js';
import { decodeCookieLogin } from './contracts/auth.contract.js';
import { decodeMFAStatus } from './contracts/mfa.contract.js';


export const mfaService = {
  completeMFA: body => api.issuance.post('/auth/mfa/complete', body).then(decodeCookieLogin),
  mfaStatus: (sessionId, options) => api.session(sessionId).get('/me/mfa', options).then(decodeMFAStatus),
  startMFAEnrollment: (body, sessionId) => api.session(sessionId).post('/me/mfa/enroll/start', body),
  confirmMFAEnrollment: (body, sessionId) => api.session(sessionId).post('/me/mfa/enroll/confirm', body),
  cancelMFAEnrollment: (body, sessionId) => api.session(sessionId).post('/me/mfa/enroll/cancel', body),
  regenerateRecoveryCodes: (body, sessionId) => api.session(sessionId).post('/me/mfa/recovery/regenerate', body),
  disableMFA: (body, sessionId) => api.session(sessionId).post('/me/mfa/disable', body),
};
