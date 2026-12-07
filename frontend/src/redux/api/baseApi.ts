import { createApi } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn } from '@reduxjs/toolkit/query';
import { api } from '~/core/http/api.ts';
import type { ApiPath } from '~/core/http/api.ts';
import { requestErrorCode, requestErrorStatus } from '~/core/http/error.ts';

type QueryError = { code: string; status?: number };
// scopeKey isolates data by session/restore identity (or an explicitly fresh
// visit for security history). Only sessionId and url reach the transport.
export type SessionQuery = Readonly<{ sessionId: string; scopeKey: string }>;
type SessionRead = Readonly<{ sessionId: string; url: ApiPath }>;

export function queryError(error: unknown): QueryError {
    const status = requestErrorStatus(error);
    return {
        code: requestErrorCode(error),
        ...(status === undefined ? {} : { status }),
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
    // Retention is opt-in per display endpoint; fresh reads stay uncached.
    keepUnusedDataFor: 0,
    tagTypes: ['Workspaces', 'Sessions', 'NotificationPreferences', 'MFAStatus'],
    endpoints: () => ({}),
});
