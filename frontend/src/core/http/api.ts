import { httpConfig } from '../../config/http.config.ts';
import { request } from './request.ts';
import type { HttpMethod, RequestOptions } from './request.ts';
import { decode, isObject } from './contract.ts';
import { publicTransport, issuanceTransport, sessionTransport } from './transport.ts';
import type { RequestTransport } from './transport.ts';

export type { RequestOptions } from './request.ts';

function apiPath(path: string): string {
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) {
        throw new Error('invalid_api_path');
    }
    return httpConfig.prefix + path;
}

// All clients use this one transport entry. The caller cannot supply
// arbitrary request headers, credentials, redirect behavior or session flags.
// Every command rejects through its Promise, including invalid relative paths.
// Session client construction still rejects an invalid selector synchronously.
async function send(transport: RequestTransport, method: HttpMethod, path: string, body: unknown, options?: RequestOptions): Promise<unknown> {
    return request(apiPath(path), { method, body, transport, signal: options?.signal });
}

// Public and selected-session clients share the methods they actually use.
function createReadPostClient(transport: RequestTransport) {
    return {
        get: (path: string, options?: RequestOptions) =>
            send(transport, 'GET', path, undefined, options),
        post: (path: string, body?: unknown, options?: RequestOptions) =>
            send(transport, 'POST', path, body, options),
    };
}

function createSessionClient(sessionId: string) {
    // Validate and capture the explicit ID before creating commands.
    const transport = sessionTransport(sessionId);
    return Object.freeze({
        ...createReadPostClient(transport),
        put: (path: string, body: unknown, options?: RequestOptions) =>
            send(transport, 'PUT', path, body, options),
        delete: (path: string, options?: RequestOptions) =>
            send(transport, 'DELETE', path, undefined, options),
    });
}

export const api = Object.freeze({
    public: Object.freeze(createReadPostClient(publicTransport)),
    issuance: Object.freeze({
        post: (path: string, body?: unknown, options?: RequestOptions) =>
            send(issuanceTransport, 'POST', path, body, options),
    }),
    session: createSessionClient,
    ready: (options?: RequestOptions) => request('/ready', { signal: options?.signal })
        .then(data => decode(data, value => isObject(value) && value.status === 'ready')),
});
