import { httpConfig } from '../../config/http.config.ts';
import { request } from './request.ts';
import type { RequestOptions } from './request.ts';
import { decode, isObject } from './contract.ts';
import { publicTransport, issuanceTransport, discoveryTransport, sessionTransport } from './transport.ts';
import type { HttpMethod, RequestTransport } from './transport.ts';

export type { RequestOptions } from './request.ts';

// Compile-time shape only; apiPath and request still validate untyped callers.
export type ApiPath = `/${string}`;
export type IssuancePath = (typeof httpConfig.issuancePaths)[number];

function apiPath(path: ApiPath): string {
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) {
        throw new Error('invalid_api_path');
    }
    return httpConfig.prefix + path;
}

// All clients use this one transport entry. The caller cannot supply
// arbitrary request headers, credentials, redirect behavior or session flags.
// Every command rejects through its Promise, including invalid relative paths.
// Session client construction still rejects an invalid selector synchronously.
async function send(transport: RequestTransport, method: HttpMethod, path: ApiPath, body: unknown, options?: RequestOptions): Promise<unknown> {
    return request(apiPath(path), { method, body, transport, signal: options?.signal });
}

// Public and selected-session clients share the methods they actually use.
function createReadPostClient(transport: RequestTransport) {
    return {
        get: (path: ApiPath, options?: RequestOptions) =>
            send(transport, 'GET', path, undefined, options),
        post: (path: ApiPath, body?: unknown, options?: RequestOptions) =>
            send(transport, 'POST', path, body, options),
    };
}

function createSessionClient(sessionId: string) {
    // Validate and capture the explicit ID before creating commands.
    const transport = sessionTransport(sessionId);
    return Object.freeze({
        ...createReadPostClient(transport),
        put: (path: ApiPath, body: unknown, options?: RequestOptions) =>
            send(transport, 'PUT', path, body, options),
        delete: (path: ApiPath, options?: RequestOptions) =>
            send(transport, 'DELETE', path, undefined, options),
    });
}

// Coordinate cookie initialization and issuance between cooperating same-origin
// tabs. Server binding/transactions remain the security boundary.
function browserAuth<T>(run: () => Promise<T>, signal?: AbortSignal): Promise<T> {
    const locks = globalThis.navigator?.locks;
    return locks ? locks.request('bdspro-browser-auth', { ...(signal ? { signal } : {}) }, run) : run();
}
const discoverBrowser = (options?: RequestOptions) =>
    send(discoveryTransport, 'GET', httpConfig.discoveryPath, undefined, options);

export const api = Object.freeze({
    public: Object.freeze(createReadPostClient(publicTransport)),
    issuance: Object.freeze({
        post: (path: IssuancePath, body?: unknown, options?: RequestOptions) =>
            browserAuth(async () => {
                // Establish the opaque context before password, Google or MFA issuance.
                await discoverBrowser(options);
                return send(issuanceTransport, 'POST', path, body, options);
            }, options?.signal),
    }),
    browserSessions: (options?: RequestOptions) => browserAuth(() => discoverBrowser(options), options?.signal),
    session: createSessionClient,
    ready: (options?: RequestOptions) => request('/ready', { signal: options?.signal })
        .then(data => decode(data, value => isObject(value) && value.status === 'ready')),
});
