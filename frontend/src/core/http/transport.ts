import { httpConfig } from '../../config/http.config.ts';
import { isBoundedID } from './contract.ts';

export type RequestTransport =
    | Readonly<{ kind: 'public' }>
    | Readonly<{ kind: 'issuance' }>
    | Readonly<{ kind: 'session'; sessionId: string }>;

export const publicTransport = Object.freeze({ kind: 'public' as const });
export const issuanceTransport = Object.freeze({ kind: 'issuance' as const });

function validateSessionId(sessionId: unknown): string {
    if (!isBoundedID(sessionId)) throw new Error('invalid_session_id');
    return sessionId;
}

export function sessionTransport(sessionId: string): RequestTransport {
    return Object.freeze({ kind: 'session', sessionId: validateSessionId(sessionId) });
}

export function applyTransport(
    headers: Record<string, string>,
    transport: RequestTransport,
    method: string,
    path: string,
): void {
    switch (transport.kind) {
        case 'public': return;
        case 'issuance':
            if (method !== 'POST' || !httpConfig.issuancePaths.includes(path.slice(httpConfig.prefix.length))) {
                throw new Error('invalid_session_transport');
            }
            headers[httpConfig.transportHeader] = 'cookie';
            return;
        case 'session':
            headers[httpConfig.sessionHeader] = validateSessionId(transport.sessionId);
            return;
        default: throw new Error('invalid_request_policy');
    }
}
