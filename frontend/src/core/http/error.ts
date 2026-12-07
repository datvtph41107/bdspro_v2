import { isObject } from './contract.ts';

// Error codes cross presentation and Redux boundaries; exception text does not.
function validErrorCode(value: unknown): value is string {
    return typeof value === 'string' && /^[a-z][a-z0-9_]{0,79}$/.test(value);
}

export class ApiError extends Error {
    readonly status: number;
    readonly body: unknown;
    readonly retryAfter: number;
    readonly requestId: string | null;
    readonly code: string;

    constructor(status: number, body: unknown, retryAfter = 0, requestId: string | null = null) {
        super(isObject(body) && validErrorCode(body.status) ? body.status : 'unexpected_response');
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
    return isObject(error) && error.name !== 'AbortError' && !isRequestTimeout(error) &&
        error.status === 401 && (error.code ?? error.message) === 'invalid_session';
}

// A deadline is not an authentication decision.
export function isRequestTimeout(error: unknown): boolean {
    return isObject(error) && error.name !== 'AbortError' && (error.name === 'TimeoutError' ||
        error.code === 'request_timeout' || error.status === 408 || error.status === 504);
}

export function requestErrorCode(error: unknown): string {
    if (!isObject(error) || error.name === 'AbortError') return 'network_error';
    if (isRequestTimeout(error)) return 'request_timeout';
    // A present but malformed server/local code must not fall through to
    // arbitrary exception text. Retain canonical local Error(code) callers.
    const code = error.code ?? error.message;
    if (code === undefined || code === null || code === '') return 'network_error';
    return validErrorCode(code) ? code : 'unexpected_response';
}

export function requestErrorStatus(error: unknown): number | undefined {
    if (!isObject(error) || error.name === 'AbortError' || error.name === 'TimeoutError') return undefined;
    const status = error.status;
    return typeof status === 'number' && Number.isInteger(status) && status >= 100 && status <= 599
        ? status : undefined;
}

// A transport/decoder/server failure does not prove a write rolled back.
// Use this to refresh read models, never to replay a mutation.
export function isMutationOutcomeUnknown(error: unknown): boolean {
    const status = requestErrorStatus(error);
    const code = requestErrorCode(error);
    return status === undefined || status < 400 || status >= 500 ||
        code === 'network_error' || code === 'request_timeout' || code === 'unexpected_response';
}
