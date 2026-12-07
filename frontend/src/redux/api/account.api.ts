import { baseApi, queryError } from './baseApi.ts';
import type { SessionQuery } from './baseApi.ts';
import { decodeSecurityHistory } from '~/schemas/account.schema.ts';
import type { SecurityHistory } from '~/schemas/account.schema.ts';

// Display-only account history, not fresh sign-in or export authorization.
export const accountApi = baseApi.injectEndpoints({
    endpoints: builder => ({
        getSecurityHistory: builder.query<SecurityHistory, SessionQuery>({
            async queryFn({ sessionId }, _api, _options, baseQuery) {
                const result = await baseQuery({ sessionId, url: '/me/security-history' });
                if (result.error !== undefined) return { error: result.error };
                try {
                    return { data: decodeSecurityHistory(result.data) };
                } catch (error) {
                    return { error: queryError(error) };
                }
            },
        }),
    }),
});

export const { useGetSecurityHistoryQuery } = accountApi;
