import { httpConfig } from '../../config/http.config.js';
import { getSnapshot } from '../i18n/store.js';
import { ApiError } from './error.js';
import { applyPolicy, publicPolicy } from './policy.js';

/** Internal transport; callers use api.js, not fetch or header flags. */
export async function request(path, { method = 'GET', body, policy = publicPolicy, signal } = {}) {
  if (typeof path !== 'string' || !(path.startsWith(httpConfig.prefix + '/') || path === '/health' || path === '/ready') ||
      path.includes('#') || path.includes('\\') || /[\u0000-\u001f\u007f]/.test(path)) throw new Error('invalid_api_path');
  const target = new URL(path, 'https://bdspro.invalid');
  if (target.origin !== 'https://bdspro.invalid' || target.hash ||
      !(target.pathname.startsWith(httpConfig.prefix + '/') || target.pathname === '/ready' || target.pathname === '/health')) throw new Error('invalid_api_path');
  const headers = { Accept: 'application/json', 'Accept-Language': getSnapshot().locale };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  applyPolicy(headers, policy, method, target.pathname);
  const timeout = AbortSignal.timeout(httpConfig.timeout);
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  requestSignal.throwIfAborted();
  const payload = body === undefined ? undefined : JSON.stringify(body);
  let response;
  try {
    response = await fetch(path, {
      method, headers, body: payload,
      credentials: 'same-origin', redirect: 'error', cache: 'no-store',
      signal: requestSignal,
    });
  } catch (error) {
    requestSignal.throwIfAborted();
    if (error instanceof TypeError) throw new Error('network_error', { cause: error });
    throw error;
  }
  const requestId = response.headers.get('X-Request-ID');
  let data;
  try { data = await response.json(); }
  catch (error) {
    // Abort/timeout may occur after headers arrive, while reading the body.
    // Do not turn a cancellation into a server response or session invalidation.
    requestSignal.throwIfAborted();
    if (error?.name === 'AbortError' || error?.name === 'TimeoutError') throw error;
    throw new ApiError(response.status, { status: 'unexpected_response' }, 0, requestId);
  }
  requestSignal.throwIfAborted();
  if (!response.ok) throw new ApiError(response.status, data, Number(response.headers.get('Retry-After')) || 0, requestId);
  return data;
}
