import { request } from '../core/http/request.js';

const loginPost = (path, body) => request('/api/v1/auth' + path, { method: 'POST', body, cookieLogin: true });

export const mfaService = {
  completeMFA: body => loginPost('/mfa/complete', body),
  mfaStatus: sessionId => request('/api/v1/me/mfa', { sessionId }),
  startMFAEnrollment: (body, sessionId) => request('/api/v1/me/mfa/enroll/start', { method: 'POST', body, sessionId }),
  confirmMFAEnrollment: (body, sessionId) => request('/api/v1/me/mfa/enroll/confirm', { method: 'POST', body, sessionId }),
  cancelMFAEnrollment: (body, sessionId) => request('/api/v1/me/mfa/enroll/cancel', { method: 'POST', body, sessionId }),
  regenerateRecoveryCodes: (body, sessionId) => request('/api/v1/me/mfa/recovery/regenerate', { method: 'POST', body, sessionId }),
  disableMFA: (body, sessionId) => request('/api/v1/me/mfa/disable', { method: 'POST', body, sessionId }),
};
