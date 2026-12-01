export class ApiError extends Error {
  constructor(status, body, retryAfter) {
    super(body?.status || 'unexpected_response');
    this.status = status;
    this.body = body;
    this.retryAfter = retryAfter;
  }
}

export async function api(path, { method = 'GET', body, sessionId, cookieLogin = false } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (sessionId !== undefined && sessionId !== '') {
    if (typeof sessionId !== 'string' || !/^[1-9][0-9]{0,18}$/.test(sessionId) || cookieLogin) throw new Error('invalid_session_id');
    headers['X-BDSPro-Session'] = sessionId;
  }
  if (cookieLogin) headers['X-BDSPro-Transport'] = 'cookie';
  const response = await fetch(path, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(30000),
  });
  let data;
  try { data = await response.json(); }
  catch { throw new ApiError(response.status, { status: 'unexpected_response' }); }
  if (!response.ok) throw new ApiError(response.status, data, Number(response.headers.get('Retry-After')) || 0);
  return data;
}

const root = '/api/v1/auth';
const post = (path, body, sessionId) => api(root + path, { method: 'POST', body, sessionId });
const loginPost = (path, body) => api(root + path, { method: 'POST', body, cookieLogin: true });

export const auth = {
  register: body => post('/register', body),
  resendRegistration: body => post('/register/resend', body),
  verifyRegistration: body => post('/register/verify', body),
  verifyRegistrationLink: body => post('/register/verify/link', body),
  registrationStatus: body => post('/register/status', body),
  login: body => loginPost('/login', body),
  completeMFA: body => loginPost('/mfa/complete', body),
  reset: body => post('/password/reset', body),
  me: sessionId => api('/api/v1/me', { sessionId }),
  workspaces: sessionId => api('/api/v1/me/workspaces', { sessionId }),
  createWorkspace: (body,sessionId) => api('/api/v1/me/workspaces',{method:'POST',body,sessionId}),
  workspace: (id,sessionId) => api('/api/v1/me/workspaces/'+encodeURIComponent(id),{sessionId}),
  enterWorkspace: (id,sessionId) => api('/api/v1/me/workspaces/'+encodeURIComponent(id)+'/access',{method:'POST',sessionId}),
  changeWorkspace: (id,body,sessionId) => api('/api/v1/me/workspaces/'+encodeURIComponent(id),{method:'POST',body,sessionId}),
  respondInvitation: (id,body,sessionId) => api('/api/v1/me/workspace-invitations/'+encodeURIComponent(id),{method:'POST',body,sessionId}),
  deleteAccount: (body,sessionId) => api('/api/v1/me/delete',{method:'POST',body,sessionId}),
  securityHistory: sessionId => api('/api/v1/me/security-history',{sessionId}),
  exportAccountData: sessionId => api('/api/v1/me/data/export',{method:'POST',sessionId}),
  mfaStatus: sessionId => api('/api/v1/me/mfa', { sessionId }),
  startMFAEnrollment: (body, sessionId) => api('/api/v1/me/mfa/enroll/start', { method: 'POST', body, sessionId }),
  confirmMFAEnrollment: (body, sessionId) => api('/api/v1/me/mfa/enroll/confirm', { method: 'POST', body, sessionId }),
  cancelMFAEnrollment: (body, sessionId) => api('/api/v1/me/mfa/enroll/cancel', { method: 'POST', body, sessionId }),
  regenerateRecoveryCodes: (body, sessionId) => api('/api/v1/me/mfa/recovery/regenerate', { method: 'POST', body, sessionId }),
  disableMFA: (body, sessionId) => api('/api/v1/me/mfa/disable', { method: 'POST', body, sessionId }),
  reauthenticate: (body, sessionId) => post('/reauth', body, sessionId),
  signInMethods: sessionId => api('/api/v1/me/sign-in-methods', { sessionId }),
  unlinkGoogle: (body, sessionId) => api('/api/v1/me/sign-in-methods/google/unlink', { method: 'POST', body, sessionId }),
  requestEmailChangeReauth: sessionId => api('/api/v1/me/email/change/reauth', { method: 'POST', sessionId }),
  requestEmailChange: (body, sessionId) => api('/api/v1/me/email/change/request', { method: 'POST', body, sessionId }),
  verifyEmailChange: (body, sessionId) => api('/api/v1/me/email/change/verify', { method: 'POST', body, sessionId }),
  changePassword: (body, sessionId) => api('/api/v1/me/password/change', { method: 'POST', body, sessionId }),
  profile: sessionId => api('/api/v1/me/profile', { sessionId }),
  saveProfile: (body, sessionId) => api('/api/v1/me/profile', { method: 'PUT', body, sessionId }),
  forgotLink: body => post('/password/forgot', body),
  validateResetLink: body => post('/password/reset/link/validate', body),
  logout: sessionId => post('/logout', undefined, sessionId),
  session: sessionId => api(root + '/session', { sessionId }),
  activity: sessionId => post('/session/activity', undefined, sessionId),
  sessions: sessionId => api('/api/v1/me/sessions', { sessionId }),
  revokeSession: (id, sessionId) => api('/api/v1/me/sessions/' + encodeURIComponent(id), { method: 'DELETE', sessionId }),
  revokeOthers: sessionId => api('/api/v1/me/sessions/revoke-others', { method: 'POST', sessionId }),
  revokeAll: sessionId => api('/api/v1/me/sessions/revoke-all', { method: 'POST', sessionId }),
  googleStart: (intent, sessionId, staySignedIn = false) => post('/google/start', { intent, staySignedIn }, sessionId),
  googleComplete: (body, sessionId) => sessionId ? post('/google/complete', body, sessionId) : loginPost('/google/complete', body),
};
