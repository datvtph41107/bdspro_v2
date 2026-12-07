import { httpConfig } from '../../config/http.config.ts';
import { getSnapshot } from '../i18n/store.js';
import { ApiError } from './error.ts';
import { applyTransport, publicTransport } from './transport.ts';
import type { HttpMethod, RequestTransport } from './transport.ts';
import { isObject } from './contract.ts';

export type RequestOptions = Readonly<{ signal?: AbortSignal }>;
type TransportOptions = RequestOptions & {
  method?: HttpMethod;
  body?: unknown;
  transport?: RequestTransport;
};

// Retry-After permits delay-seconds or an HTTP date. Never turn malformed
// or negative values into a client cooldown.
function retryAfterSeconds(value: string | null): number {
  if (!value) return 0;
  if (/^\d+$/.test(value)) {
    const seconds = Number(value);
    return Number.isSafeInteger(seconds) && Number.isSafeInteger(Date.now() + seconds * 1000) ? seconds : 0;
  }
  // Require the HTTP-date form, rather than Date.parse's loose numeric dates.
  if (!/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(value)) return 0;
  const deadline = Date.parse(value);
  // Date.parse normalizes invalid dates and ignores a mismatched weekday.
  if (!Number.isFinite(deadline) || new Date(deadline).toUTCString() !== value) return 0;
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

// An external signal may carry any reason, including an object shaped like
// an HTTP rejection. Only this request's own deadline is a timeout; all
// other signal cancellations must be non-HTTP AbortErrors.
function throwIfCancelled(signal: AbortSignal, timeout: AbortSignal): void {
  if (!signal.aborted) return;
  if (timeout.aborted && signal.reason === timeout.reason) {
    throw new DOMException('Request timed out', 'TimeoutError');
  }
  throw new DOMException('Request aborted', 'AbortError');
}

/** Internal transport; callers use api.ts, not fetch or header flags. */
export async function request(path: string, { method = 'GET', body, transport = publicTransport, signal }: TransportOptions = {}): Promise<unknown> {
  if (typeof path !== 'string' || !(path.startsWith(httpConfig.prefix + '/') || path === '/health' || path === '/ready') ||
      path.includes('#') || path.includes('\\') || /[\u0000-\u001f\u007f]/.test(path)) throw new Error('invalid_api_path');
  const target = new URL(path, 'https://bdspro.invalid');
  const apiRequest = path.startsWith(httpConfig.prefix + '/');
  // Reject browser path normalization rather than admitting a different
  // endpoint (including literal and percent-encoded dot segments).
  if (target.origin !== 'https://bdspro.invalid' || target.hash ||
      target.pathname !== path.split('?')[0] ||
      (apiRequest ? !target.pathname.startsWith(httpConfig.prefix + '/') : target.pathname !== path)) throw new Error('invalid_api_path');
  if (!apiRequest && (method !== 'GET' || body !== undefined || transport.kind !== 'public')) {
    throw new Error('invalid_session_transport');
  }
  // Enforce the same command shape for JavaScript callers of the internal entry.
  if ((method === 'GET' || method === 'DELETE') && body !== undefined) {
    throw new Error('invalid_request_body');
  }
  const headers: Record<string, string> = { Accept: 'application/json', 'Accept-Language': getSnapshot().locale };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  applyTransport(headers, transport, method, target.pathname);
  const timeout = AbortSignal.timeout(httpConfig.timeout);
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  throwIfCancelled(requestSignal, timeout);
  const payload = body === undefined ? undefined : JSON.stringify(body);
  // Serialization may synchronously invoke a toJSON callback. Recheck the
  // combined signal before invoking Fetch so cancelled work is not admitted.
  throwIfCancelled(requestSignal, timeout);
  let response: Response;
  try {
    response = await fetch(path, {
      method, headers, body: payload,
      mode: 'same-origin', credentials: 'same-origin', redirect: 'error', cache: 'no-store',
      // The document uses no-referrer. For non-CORS POST/DELETE that can
      // serialize Origin as null. Share only the origin (never the URL path
      // or proof), preserving the server's exact-origin CSRF check.
      referrerPolicy: 'strict-origin',
      signal: requestSignal,
    });
  } catch (error) {
    throwIfCancelled(requestSignal, timeout);
    if (error instanceof TypeError) throw new Error('network_error');
    throw error;
  }
  throwIfCancelled(requestSignal, timeout);
  const requestId = response.headers.get('X-Request-ID');
  const retryAfter = response.ok ? 0 : retryAfterSeconds(response.headers.get('Retry-After'));
  let data: unknown;
  try { data = await response.json(); }
  catch (error) {
    // Abort/timeout may occur after headers arrive, while reading the body.
    // Do not turn a cancellation into a server response or session invalidation.
    throwIfCancelled(requestSignal, timeout);
    if (isObject(error) && (error.name === 'AbortError' || error.name === 'TimeoutError')) throw error;
    // Body-stream failure is not a parsed server rejection. Preserve the
    // request ID without treating an interrupted 401 body as invalid_session.
    if (error instanceof TypeError) throw new ApiError(response.status, { status: 'network_error' }, retryAfter, requestId);
    throw new ApiError(response.status, { status: 'unexpected_response' }, retryAfter, requestId);
  }
  throwIfCancelled(requestSignal, timeout);
  if (!response.ok) throw new ApiError(response.status, data, retryAfter, requestId);
  return data;
}
