import { api } from '../core/http/api.ts';
import { decode } from '../core/http/contract.ts';
import { decodeSession, decodeSessions, decodeRevocation } from './contracts/session.contract.js';


export const sessionService = {
  logout: sessionId => api.session(sessionId).post('/auth/logout').then(data=>decode(data,value=>value?.status==='logged_out')),
  session: sessionId => api.session(sessionId).get('/auth/session').then(decodeSession),
  activity: sessionId => api.session(sessionId).post('/auth/session/activity').then(data=>decode(data,value=>value?.status==='activity_recorded')),
  sessions: (sessionId, options) => api.session(sessionId).get('/me/sessions', options).then(data => decodeSessions(data, sessionId)),
  revokeSession: (id, sessionId) => api.session(sessionId).delete('/me/sessions/' + encodeURIComponent(id)).then(data=>decode(data,value=>value?.status==='session_revoked')),
  revokeOthers: sessionId => api.session(sessionId).post('/me/sessions/revoke-others').then(decodeRevocation),
  revokeAll: sessionId => api.session(sessionId).post('/me/sessions/revoke-all').then(decodeRevocation),
};
