import { httpConfig } from '../../config/http.config.js';
import { request } from './request.js';
import { decode } from './contract.js';
import { publicTransport, issuanceTransport, sessionTransport } from './transport.js';

/** @typedef {{signal?:AbortSignal}} RequestOptions */
/**
 * @typedef {object} HttpClient
 * @property {<T=unknown>(path:string, options?:RequestOptions)=>Promise<T>} get
 * @property {<T=unknown>(path:string, body?:unknown, options?:RequestOptions)=>Promise<T>} post
 * @property {<T=unknown>(path:string, body:unknown, options?:RequestOptions)=>Promise<T>} put
 * @property {<T=unknown>(path:string, body:unknown, options?:RequestOptions)=>Promise<T>} patch
 * @property {<T=unknown>(path:string, options?:RequestOptions)=>Promise<T>} delete
 */

function apiPath(path) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) throw new Error('invalid_api_path');
  return httpConfig.prefix + path;
}

/** @returns {HttpClient} */
function createClient(transport) {
  const send = (method, path, body, options) =>
    request(apiPath(path), { method, body, transport, signal: options?.signal });
  return Object.freeze({
    get: (path, options) => send('GET', path, undefined, options),
    post: (path, body, options) => send('POST', path, body, options),
    put: (path, body, options) => send('PUT', path, body, options),
    patch: (path, body, options) => send('PATCH', path, body, options),
    delete: (path, options) => send('DELETE', path, undefined, options),
  });
}

const issuance = createClient(issuanceTransport);
export const api = Object.freeze({
  public: createClient(publicTransport),
  issuance: Object.freeze({ post: issuance.post }),
  // Capture the explicit session ID; never resolve a mutable global session during a write.
  session: sessionId => createClient(sessionTransport(sessionId)),
  ready: options => request('/ready', { signal: options?.signal })
    .then(data => decode(data, value => value?.status === 'ready')),
});
