import { baseApi, queryError } from './baseApi.ts';
import type { SessionQuery } from './baseApi.ts';
import { decodeSecurityHistory } from '~/schemas/account.schema.ts';
import type { SecurityHistory } from '~/schemas/account.schema.ts';
import { decodeMFAStatus } from '~/schemas/mfa.schema.ts';
import type { MFAStatus } from '~/schemas/mfa.schema.ts';

// Display-only account history, not fresh sign-in or export authorization.
export const accountApi = baseApi.injectEndpoints({
    endpoints: builder => ({
        // Display only. Sensitive commands use the fresh service read.
        getMFAStatusSummary: builder.query<MFAStatus, SessionQuery>({
            keepUnusedDataFor: 30,
            providesTags: (_result, _error, { sessionId }) => [{ type: 'MFAStatus', id: sessionId }],
            async queryFn({ sessionId }, _api, _options, baseQuery) {
                const result = await baseQuery({ sessionId, url: '/me/mfa' });
                if (result.error !== undefined) return { error: result.error };
                try {
                    return { data: decodeMFAStatus(result.data) };
                } catch (error) {
                    return { error: queryError(error) };
                }
            },
        }),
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

export const { useGetSecurityHistoryQuery, useGetMFAStatusSummaryQuery } = accountApi;
