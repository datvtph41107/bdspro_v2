import { z } from 'zod';
import { decodeSchema, isBoundedID, isDate, isID } from '../core/http/contract.ts';

const date = z.string().refine(isDate);
export const sessionSchema = z.object({
    id: z.string().refine(isBoundedID),
    mode: z.enum(['short', 'remembered']),
    authMethod: z.string(),
    secondFactor: z.string(),
    userAgent: z.string(),
    current: z.boolean(),
    idleTimeoutSeconds: z.number().refine(value => Number.isInteger(value) && value > 0),
    createdAt: date,
    authenticatedAt: date,
    lastSeenAt: date,
    idleExpiresAt: date,
    expiresAt: date,
});

export type Session = z.infer<typeof sessionSchema>;

const browserSessionSchema = sessionSchema.pick({ id: true, createdAt: true, mode: true }).extend({
    user: z.object({ id: z.string().refine(isID), email: z.string(), displayName: z.string() }),
});
const browserSessionsSchema = z.object({ sessions: z.array(browserSessionSchema).max(16) })
    .refine(({ sessions }) => new Set(sessions.map(session => session.id)).size === sessions.length);

export function decodeBrowserSessions(data: unknown) {
    return decodeSchema(data, browserSessionsSchema).sessions;
}

export function isSession(value: unknown): value is Session {
    return sessionSchema.safeParse(value).success;
}

const activeSessionSchema = z.object({
    status: z.literal('active'),
    session: sessionSchema.refine(value => value.current),
});

export type SessionResponse = z.infer<typeof activeSessionSchema>;

export function decodeSession(data: unknown): SessionResponse {
    return decodeSchema(data, activeSessionSchema);
}

const sessionsSchema = z.object({
    sessions: z.array(sessionSchema),
}).refine(({ sessions }) =>
    new Set(sessions.map(item => item.id)).size === sessions.length &&
    sessions.filter(item => item.current).length <= 1,
);

export type SessionsResponse = z.infer<typeof sessionsSchema>;

export function decodeSessions(data: unknown, sessionId?: string): SessionsResponse {
    const result = decodeSchema(data, sessionsSchema);
    if (sessionId !== undefined && (
        !result.sessions.some(item => item.current && item.id === sessionId) ||
        !result.sessions.every(item => item.current === (item.id === sessionId))
    )) throw new Error('unexpected_response');
    return result;
}

const revocationSchema = z.object({
    status: z.literal('sessions_revoked'),
    count: z.number().refine(value => Number.isSafeInteger(value) && value >= 0),
});

export function decodeRevocation(data: unknown) {
    return decodeSchema(data, revocationSchema);
}

type SessionAcknowledgement = 'logged_out' | 'activity_recorded' | 'session_revoked';

export function decodeSessionAcknowledgement<S extends SessionAcknowledgement>(data: unknown, status: S) {
    return decodeSchema(data, z.object({ status: z.literal(status) }));
}
