import { request } from '../core/http/request.js';

const post = (path, body, sessionId) => request('/api/v1/auth' + path, { method: 'POST', body, sessionId });

export const sessionService = {
  logout: sessionId => post('/logout', undefined, sessionId),
  session: sessionId => request('/api/v1/auth' + '/session', { sessionId }),
  activity: sessionId => post('/session/activity', undefined, sessionId),
  sessions: sessionId => request('/api/v1/me/sessions', { sessionId }),
  revokeSession: (id, sessionId) => request('/api/v1/me/sessions/' + encodeURIComponent(id), { method: 'DELETE', sessionId }),
  revokeOthers: sessionId => request('/api/v1/me/sessions/revoke-others', { method: 'POST', sessionId }),
  revokeAll: sessionId => request('/api/v1/me/sessions/revoke-all', { method: 'POST', sessionId }),
};
