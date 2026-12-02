export class ApiError extends Error {
  constructor(status, body, retryAfter) {
    super(body?.status || 'unexpected_response');
    this.status = status;
    this.body = body;
    this.retryAfter = retryAfter;
  }
}

export async function request(path, { method = 'GET', body, sessionId, cookieLogin = false } = {}) {
  // Only same-origin BDSPro API and health endpoints may receive transport headers.
  if (typeof path !== 'string' || !(path.startsWith('/api/v1/') || path === '/health' || path === '/ready') || path.includes('#') || path.includes('\\') || /[\u0000-\u001f\u007f]/.test(path)) throw new Error('invalid_api_path');
  const target = new URL(path, 'https://bdspro.invalid');
  if (target.origin !== 'https://bdspro.invalid' || target.hash ||
      !(target.pathname.startsWith('/api/v1/') || target.pathname === '/ready' || target.pathname === '/health')) throw new Error('invalid_api_path');
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (sessionId !== undefined && sessionId !== '') {
    if (typeof sessionId !== 'string' || !/^[1-9][0-9]{0,18}$/.test(sessionId) || cookieLogin) throw new Error('invalid_session_id');
    headers['X-BDSPro-Session'] = sessionId;
  }
  if (cookieLogin) headers['X-BDSPro-Transport'] = 'cookie';
  const response = await fetch(path, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(30000),
  });
  let data;
  try { data = await response.json(); }
  catch { throw new ApiError(response.status, { status: 'unexpected_response' }); }
  if (!response.ok) throw new ApiError(response.status, data, Number(response.headers.get('Retry-After')) || 0);
  return data;
}

