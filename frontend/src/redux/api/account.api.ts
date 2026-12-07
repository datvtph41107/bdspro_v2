import { baseApi } from './baseApi.ts';
import type { SessionQuery } from './baseApi.ts';
import { securityHistorySchema } from '~/schemas/account.schema.ts';
import type { SecurityHistory } from '~/schemas/account.schema.ts';
import { mfaStatusSchema } from '~/schemas/mfa.schema.ts';
import type { MFAStatus } from '~/schemas/mfa.schema.ts';

// Display-only account history, not fresh sign-in or export authorization.
export const accountApi = baseApi.injectEndpoints({
    endpoints: builder => ({
        // Display only. Sensitive commands use the fresh service read.
        getMFAStatusSummary: builder.query<MFAStatus, SessionQuery>({
            keepUnusedDataFor: 30,
            providesTags: (_result, _error, { sessionId }) => [{ type: 'MFAStatus', id: sessionId }],
            query: ({ sessionId }) => ({ sessionId, url: '/me/mfa' }),
            responseSchema: mfaStatusSchema,
        }),
        getSecurityHistory: builder.query<SecurityHistory, SessionQuery>({
            query: ({ sessionId }) => ({ sessionId, url: '/me/security-history' }),
            responseSchema: securityHistorySchema,
        }),
    }),
});

export const { useGetSecurityHistoryQuery, useGetMFAStatusSummaryQuery } = accountApi;
