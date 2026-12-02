import { request } from '../core/http/request.js';

const post = (path, body, sessionId) => request('/api/v1/auth' + path, { method: 'POST', body, sessionId });
const loginPost = (path, body) => request('/api/v1/auth' + path, { method: 'POST', body, cookieLogin: true });

export const authService = {
  register: body => post('/register', body),
  resendRegistration: body => post('/register/resend', body),
  verifyRegistration: body => post('/register/verify', body),
  verifyRegistrationLink: body => post('/register/verify/link', body),
  registrationStatus: body => post('/register/status', body),
  login: body => loginPost('/login', body),
  reset: body => post('/password/reset', body),
  reauthenticate: (body, sessionId) => post('/reauth', body, sessionId),
  forgotLink: body => post('/password/forgot', body),
  validateResetLink: body => post('/password/reset/link/validate', body),
  googleStart: (intent, sessionId, staySignedIn = false) => post('/google/start', { intent, staySignedIn }, sessionId),
  googleComplete: (body, sessionId) => sessionId ? post('/google/complete', body, sessionId) : loginPost('/google/complete', body),
};
