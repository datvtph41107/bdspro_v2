export class ApiError extends Error {
  constructor(status, body, retryAfter) {
    super(body?.status || 'unexpected_response');
    this.status = status;
    this.body = body;
    this.retryAfter = retryAfter;
  }
}

export async function request(path, { method = 'GET', body, sessionId, cookieLogin = false } = {}) {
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

