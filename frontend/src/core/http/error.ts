import { isObject, isString } from './contract.ts';

export class ApiError extends Error {
    readonly status: number;
    readonly body: unknown;
    readonly retryAfter: number;
    readonly requestId: string | null;
    readonly code: string;

    constructor(status: number, body: unknown, retryAfter = 0, requestId: string | null = null) {
        super(isObject(body) && isString(body.status) ? body.status : 'unexpected_response');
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

// Accept ordinary errors too; a network failure is not session expiry.
export function isSessionInvalid(error: unknown): boolean {
    return isObject(error) && error.status === 401 &&
        (error.code ?? error.message) === 'invalid_session';
}

// A deadline is not an authentication decision.
export function isRequestTimeout(error: unknown): boolean {
    return isObject(error) && (error.name === 'TimeoutError' ||
        error.code === 'request_timeout' || error.status === 408 || error.status === 504);
}

export function requestErrorCode(error: unknown): string {
    if (!isObject(error) || error.name === 'AbortError') return 'network_error';
    if (isRequestTimeout(error)) return 'request_timeout';
    if (isString(error.code) && error.code) return error.code;
    if (isString(error.message) && error.message) return error.message;
    return 'network_error';
}
