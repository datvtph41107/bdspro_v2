import { httpConfig } from '../../config/http.config.ts';
import { request } from './request.ts';
import type { HttpMethod, RequestOptions } from './request.ts';
export type { RequestOptions } from './request.ts';
import { decode, isObject } from './contract.ts';
import { publicTransport, issuanceTransport, sessionTransport } from './transport.ts';
import type { RequestTransport } from './transport.ts';

export type HttpClient = Readonly<{
    get(path: string, options?: RequestOptions): Promise<unknown>;
    post(path: string, body?: unknown, options?: RequestOptions): Promise<unknown>;
    put(path: string, body: unknown, options?: RequestOptions): Promise<unknown>;
    patch(path: string, body: unknown, options?: RequestOptions): Promise<unknown>;
    delete(path: string, options?: RequestOptions): Promise<unknown>;
}>;

function apiPath(path: string): string {
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) {
        throw new Error('invalid_api_path');
    }
    return httpConfig.prefix + path;
}

function createClient(transport: RequestTransport): HttpClient {
    const send = (method: HttpMethod, path: string, body: unknown, options?: RequestOptions) =>
        request(apiPath(path), { method, body, transport, signal: options?.signal });
    const client: HttpClient = {
        get: (path, options) => send('GET', path, undefined, options),
        post: (path, body, options) => send('POST', path, body, options),
        put: (path, body, options) => send('PUT', path, body, options),
        patch: (path, body, options) => send('PATCH', path, body, options),
        delete: (path, options) => send('DELETE', path, undefined, options),
    };
    return Object.freeze(client);
}

const issuance = createClient(issuanceTransport);
export const api = Object.freeze({
    public: createClient(publicTransport),
    issuance: Object.freeze({ post: issuance.post }),
    // Capture the explicit session ID; never resolve a mutable global session during a write.
    session: (sessionId: string) => createClient(sessionTransport(sessionId)),
    ready: (options?: RequestOptions) => request('/ready', { signal: options?.signal })
        .then(data => decode(data, value => isObject(value) && value.status === 'ready')),
});
