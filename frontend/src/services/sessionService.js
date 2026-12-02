import { api } from '../core/http/api.js';
import { decodeSession, decodeSessions } from './contracts/session.contract.js';


export const sessionService = {
  logout: sessionId => api.session(sessionId).post('/auth/logout'),
  session: sessionId => api.session(sessionId).get('/auth/session').then(decodeSession),
  activity: sessionId => api.session(sessionId).post('/auth/session/activity'),
  sessions: (sessionId, options) => api.session(sessionId).get('/me/sessions', options).then(decodeSessions),
  revokeSession: (id, sessionId) => api.session(sessionId).delete('/me/sessions/' + encodeURIComponent(id)),
  revokeOthers: sessionId => api.session(sessionId).post('/me/sessions/revoke-others'),
  revokeAll: sessionId => api.session(sessionId).post('/me/sessions/revoke-all'),
};
