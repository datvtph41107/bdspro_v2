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
