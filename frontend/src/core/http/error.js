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
  isSessionInvalid() { return this.status === 401 && this.code === 'invalid_session'; }
  isRateLimited() { return this.status === 429; }
}

// Accept ordinary errors too; caller must never infer expiration from a network failure.
export function isSessionInvalid(error) {
  return error?.status === 401 && (error.code ?? error.message) === 'invalid_session';
}
