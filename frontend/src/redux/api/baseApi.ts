import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import { requestErrorCode } from '~/core/http/error.ts';

type QueryError = { code: string; status?: number };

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

// Domain endpoints use the existing secure HTTP transport through queryFn.
// No generic retry, bearer token, or raw response/error body in Redux.
export const baseApi = createApi({
    reducerPath: 'api',
    baseQuery: fakeBaseQuery<QueryError>(),
    keepUnusedDataFor: 0,
    endpoints: () => ({}),
});
