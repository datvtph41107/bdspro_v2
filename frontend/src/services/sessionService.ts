import { api } from '../core/http/api.ts';
import type { RequestOptions } from '../core/http/request.ts';
import {
    decodeSession,
    decodeSessions,
    decodeRevocation,
    decodeSessionAcknowledgement,
} from '../schemas/session.schema.ts';

// Authentication evidence and revocation remain explicit server operations.
export const sessionService = {
    logout: (sessionId: string) =>
        api.session(sessionId).post('/auth/logout')
            .then(data => decodeSessionAcknowledgement(data, 'logged_out')),
    session: (sessionId: string) =>
        api.session(sessionId).get('/auth/session').then(decodeSession),
    activity: (sessionId: string) =>
        api.session(sessionId).post('/auth/session/activity')
            .then(data => decodeSessionAcknowledgement(data, 'activity_recorded')),
    sessions: (sessionId: string, options?: RequestOptions) =>
        api.session(sessionId).get('/me/sessions', options)
            .then(data => decodeSessions(data, sessionId)),
    revokeSession: (id: string, sessionId: string) =>
        api.session(sessionId).delete('/me/sessions/' + encodeURIComponent(id))
            .then(data => decodeSessionAcknowledgement(data, 'session_revoked')),
    revokeOthers: (sessionId: string) =>
        api.session(sessionId).post('/me/sessions/revoke-others').then(decodeRevocation),
    revokeAll: (sessionId: string) =>
        api.session(sessionId).post('/me/sessions/revoke-all').then(decodeRevocation),
};
