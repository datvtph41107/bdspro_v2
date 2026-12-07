import { httpConfig } from '../../config/http.config.ts';
import { isBoundedID } from './contract.ts';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export type RequestTransport =
    | Readonly<{ kind: 'public' }>
    | Readonly<{ kind: 'issuance' }>
    | Readonly<{ kind: 'discovery' }>
    | Readonly<{ kind: 'session'; sessionId: string }>;

export const publicTransport = Object.freeze({ kind: 'public' as const });
export const issuanceTransport = Object.freeze({ kind: 'issuance' as const });
export const discoveryTransport = Object.freeze({ kind: 'discovery' as const });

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
    method: HttpMethod,
    path: string,
): void {
    // Types are erased in the browser; preserve admission for JS callers.
    if (method !== 'GET' && method !== 'POST' && method !== 'PUT' && method !== 'DELETE') {
        throw new Error('invalid_request_method');
    }
    switch (transport.kind) {
        case 'public':
            if (method !== 'GET' && method !== 'POST') throw new Error('invalid_session_transport');
            return;
        case 'issuance':
            if (method !== 'POST' || !httpConfig.issuancePaths.some(endpoint => path === httpConfig.prefix + endpoint)) {
                throw new Error('invalid_session_transport');
            }
            headers[httpConfig.transportHeader] = 'cookie';
            return;
        case 'discovery':
            if (method !== 'GET' || path !== httpConfig.prefix + httpConfig.discoveryPath) throw new Error('invalid_session_transport');
            headers[httpConfig.transportHeader] = 'discover';
            return;
        case 'session':
            // Expected session assertion, never a choice of credential.
    headers[httpConfig.sessionHeader] = validateSessionId(transport.sessionId);
            return;
        default: throw new Error('invalid_request_policy');
    }
}
