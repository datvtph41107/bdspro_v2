export class ApiError extends Error {
  constructor(status, body, retryAfter = 0, requestId = null) {
    super(typeof body?.status === 'string' ? body.status : 'unexpected_response');
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
    this.retryAfter = retryAfter;
    this.requestId = requestId;
    this.code = this.message;
  }
  isSessionInvalid() { return isSessionInvalid(this); }
  isRateLimited() { return this.status === 429; }
}

// Accept ordinary errors too; caller must never infer expiration from a network failure.
export function isSessionInvalid(error) {
  return error?.status === 401 && (error.code ?? error.message) === 'invalid_session';
}

// A deadline is not an authentication decision. In particular, a gateway
// timeout or an aborted response body says nothing about session validity.
export function isRequestTimeout(error) {
  return error?.name === 'TimeoutError' || error?.code === 'request_timeout' ||
    error?.status === 408 || error?.status === 504;
}

export function requestErrorCode(error) {
  if (isRequestTimeout(error)) return 'request_timeout';
  if (error instanceof TypeError && !error.code) return 'network_error';
  return error?.code || error?.message || 'network_error';
}
