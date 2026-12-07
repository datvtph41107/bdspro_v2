import { baseApi, queryError } from './baseApi.ts';
import type { SessionQuery } from './baseApi.ts';
import { decodeSessions } from '~/schemas/session.schema.ts';
import type { SessionsResponse } from '~/schemas/session.schema.ts';

// Display reads only: never use this list as authentication evidence.
// queryFn can validate the requested selector before admitting a cache entry.
export const sessionApi = baseApi.injectEndpoints({
    endpoints: builder => ({
        getSessions: builder.query<SessionsResponse, SessionQuery>({
            keepUnusedDataFor: 60,
            providesTags: (_result, _error, { sessionId }) => [{ type: 'Sessions', id: sessionId }],
            async queryFn({ sessionId }, _api, _options, baseQuery) {
                const result = await baseQuery({ sessionId, url: '/me/sessions' });
                if (result.error !== undefined) return { error: result.error };
                try {
                    return { data: decodeSessions(result.data, sessionId) };
                } catch (error) {
                    return { error: queryError(error) };
                }
            },
        }),
    }),
});

export const { useGetSessionsQuery } = sessionApi;
