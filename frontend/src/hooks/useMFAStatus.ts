import { skipToken } from '@reduxjs/toolkit/query';
import { accountApi, useGetMFAStatusSummaryQuery } from '~/redux/api/account.api.ts';
import { useAppStore } from '~/redux/hooks.ts';
import { requestErrorMessage } from '~/core/i18n/index.js';
import { useAccountScope } from './useAccountScope.ts';
import { useQuerySessionReconciliation } from './useQuerySessionReconciliation.ts';
import { useAccountRead } from './useAccountRead.ts';

const readMFAStatus = async () => {
    const { mfaService } = await import('../services/mfaService.ts');
    return mfaService.mfaStatus;
};

// Fresh status belongs to the selected account, route visit and action.
// It is never a permission grant or shared authorization cache.
export function useMFAStatus({ enabled = true, scopeKey = '' }: { enabled?: boolean; scopeKey?: string | number | boolean } = {}) {
    return useAccountRead({ reader: readMFAStatus, enabled, scopeKey });
}

// Display-only summary shared by AccountSettings and MFASettings.
// Never supply this snapshot to a password/factor/step-up command.
export function useMFAStatusSummary() {
    const { record, cacheKey, current, onInvalidSession } = useAccountScope();
    const store = useAppStore();
    const args = record && cacheKey !== null
        ? { sessionId: record.id, scopeKey: cacheKey }
        : skipToken;
    const query = useGetMFAStatusSummaryQuery(args, { refetchOnMountOrArgChange: 15 });
    const loading = args !== skipToken && (query.isLoading || query.isFetching || query.isUninitialized);
    const data = args !== skipToken && !loading && query.isSuccess && !query.isError
        ? query.currentData ?? null : null;
    const failure = query.isError ? requestErrorMessage(query.error) : null;

    useQuerySessionReconciliation({
        requestId: query.requestId,
        error: query.error,
        current: () => args !== skipToken && current(),
        latest: () => accountApi.endpoints.getMFAStatusSummary.select(args)(store.getState()),
        onInvalidSession,
    });

    // Navigation affordances only, not evidence of fresh authentication.
    function isReady() {
        if (args === skipToken || !data || !query.requestId || !current()) return false;
        const latest = accountApi.endpoints.getMFAStatusSummary.select(args)(store.getState());
        return latest.isSuccess && latest.requestId === query.requestId && latest.data === data;
    }

    function refresh() {
        if (args === skipToken || !current() || query.isUninitialized) return;
        const latest = accountApi.endpoints.getMFAStatusSummary.select(args)(store.getState());
        if (!latest.isUninitialized && latest.requestId === query.requestId) void query.refetch();
    }

    return { data, loading, failure, refresh, isReady };
}
