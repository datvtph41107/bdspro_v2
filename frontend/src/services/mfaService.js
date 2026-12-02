import { api } from '../core/http/api.js';
import { decodeCookieLogin } from './contracts/auth.contract.js';
import { decodeMFAStatus } from './contracts/mfa.contract.js';
import { decodeSignInRequired } from './contracts/account.contract.js';
import { parseEnrollment, readRecoverySet } from '../core/security/mfa-enrollment.js';
import { decode } from '../core/http/contract.js';


export const mfaService = {
  completeMFA: body => api.issuance.post('/auth/mfa/complete', body).then(decodeCookieLogin),
  mfaStatus: (sessionId, options) => api.session(sessionId).get('/me/mfa', options).then(decodeMFAStatus),
  startMFAEnrollment: (body, sessionId) => api.session(sessionId).post('/me/mfa/enroll/start', body).then(data=>({...parseEnrollment(data),uri:data.provisioningURI})),
  confirmMFAEnrollment: (body, sessionId) => api.session(sessionId).post('/me/mfa/enroll/confirm', body).then(data=>readRecoverySet(data,'mfa_enabled')),
  cancelMFAEnrollment: (body, sessionId) => api.session(sessionId).post('/me/mfa/enroll/cancel', body).then(data=>decode(data,value=>value?.status==='mfa_enrollment_canceled')),
  regenerateRecoveryCodes: (body, sessionId) => api.session(sessionId).post('/me/mfa/recovery/regenerate', body).then(data=>readRecoverySet(data,'recovery_codes_regenerated')),
  disableMFA: (body, sessionId) => api.session(sessionId).post('/me/mfa/disable', body).then(data=>decodeSignInRequired(data,'mfa_disabled')),
};
