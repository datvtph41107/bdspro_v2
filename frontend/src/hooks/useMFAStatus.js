import { useAccountRead } from './useAccountRead.js';

const readMFAStatus = async () => {
    const { mfaService } = await import('../services/mfaService.js');
    return mfaService.mfaStatus;
};

// Fresh status belongs to the selected account, route visit and action.
// It is never a permission grant or shared authorization cache.
export function useMFAStatus({ enabled = true, scopeKey = '' } = {}) {
    const read = useAccountRead({ reader: readMFAStatus, enabled, scopeKey });
    return {
        security: read.data,
        securityError: Boolean(read.failure),
        retry: read.refresh,
        isReady: read.isReady,
    };
}
