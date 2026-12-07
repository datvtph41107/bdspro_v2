import { skipToken } from '@reduxjs/toolkit/query';
import { accountApi, useGetMFAStatusSummaryQuery } from '~/redux/api/account.api.ts';
import { useAccountScope } from './useAccountScope.ts';
import { useQueryRead } from './useQueryRead.ts';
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
    const args = record && cacheKey !== null
        ? { sessionId: record.id, scopeKey: cacheKey }
        : skipToken;
    const query = useGetMFAStatusSummaryQuery(args, { refetchOnMountOrArgChange: 15 });
    return useQueryRead({
        args, query,
        select: accountApi.endpoints.getMFAStatusSummary.select(args),
        current, onInvalidSession,
    });
}
