import { createApi } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn } from '@reduxjs/toolkit/query';
import { api } from '~/core/http/api.ts';
import type { ApiPath } from '~/core/http/api.ts';
import { requestErrorCode } from '~/core/http/error.ts';

type QueryError = { code: string; status?: number };
type SessionRead = Readonly<{ sessionId: string; url: ApiPath }>;

export function queryError(error: unknown): QueryError {
    const code: unknown = requestErrorCode(error);
    const status = typeof error === 'object' && error !== null && 'status' in error
        ? error.status
        : undefined;
    return {
        code: typeof code === 'string' && /^[a-z][a-z0-9_]{0,79}$/.test(code)
            ? code
            : 'unexpected_response',
        ...(typeof status === 'number' && Number.isInteger(status) ? { status } : {}),
    };
}

// Only ordinary, session-scoped reads use this adapter. The explicit
// session ID and RTK cancellation signal reach the existing secure client.
// Proof-bearing operations and writes remain in explicit services.
const sessionRead: BaseQueryFn<SessionRead, unknown, QueryError> = async (
    { sessionId, url },
    { signal },
) => {
    try {
        return { data: await api.session(sessionId).get(url, { signal }) };
    } catch (error) {
        return { error: queryError(error) };
    }
};

export const baseApi = createApi({
    reducerPath: 'api',
    baseQuery: sessionRead,
    // Do not expose raw schema issues or response payloads in Redux errors.
    catchSchemaFailure: (): QueryError => ({ code: 'unexpected_response' }),
    keepUnusedDataFor: 0,
    endpoints: () => ({}),
});
