export class ApiError extends Error {
  constructor(status, body, retryAfter) {
    super(body?.status || 'unexpected_response');
    this.status = status;
    this.body = body;
    this.retryAfter = retryAfter;
  }
}

export async function api(path, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(path, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store', signal: AbortSignal.timeout(30000),
  });
  let data;
  try { data = await response.json(); }
  catch { throw new ApiError(response.status, { status: 'unexpected_response' }); }
  if (!response.ok) throw new ApiError(response.status, data, Number(response.headers.get('Retry-After')) || 0);
  return data;
}

const root = '/api/v1/auth';
const post = (path, body, token) => api(root + path, { method: 'POST', body, token });

export const auth = {
  register: body => post('/register', body),
  resendRegistration: body => post('/register/resend', body),
  verifyRegistration: body => post('/register/verify', body),
  login: body => post('/login', body),
  forgot: body => post('/password/forgot', body),
  resendReset: body => post('/password/reset/resend', body),
  verifyReset: body => post('/password/reset/verify', body),
  reset: body => post('/password/reset', body),
  me: token => api('/api/v1/me', { token }),
  reauthenticate: (body, token) => post('/reauth', body, token),
  signInMethods: token => api('/api/v1/me/sign-in-methods', { token }),
  unlinkGoogle: (body, token) => api('/api/v1/me/sign-in-methods/google/unlink', { method: 'POST', body, token }),
  requestEmailChange: (body, token) => api('/api/v1/me/email/change/request', { method: 'POST', body, token }),
  verifyEmailChange: (body, token) => api('/api/v1/me/email/change/verify', { method: 'POST', body, token }),
  changePassword: (body, token) => api('/api/v1/me/password/change', { method: 'POST', body, token }),
  profile: token => api('/api/v1/me/profile', { token }),
  saveProfile: (body, token) => api('/api/v1/me/profile', { method: 'PUT', body, token }),
  forgotLink: body => post('/password/forgot/link', body),
  validateResetLink: body => post('/password/reset/link/validate', body),
  logout: token => post('/logout', undefined, token),
  session: token => api(root + '/session', { token }),
  activity: token => post('/session/activity', undefined, token),
  sessions: token => api('/api/v1/me/sessions', { token }),
  revokeSession: (id, token) => api('/api/v1/me/sessions/' + encodeURIComponent(id), { method: 'DELETE', token }),
  revokeOthers: token => api('/api/v1/me/sessions/revoke-others', { method: 'POST', token }),
  revokeAll: token => api('/api/v1/me/sessions/revoke-all', { method: 'POST', token }),
  googleStart: (intent, token) => post('/google/start', { intent }, token),
  googleComplete: (body, token) => post('/google/complete', body, token),
};
