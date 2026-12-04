import { useAccountScope } from './useAccountScope.js';
import { useScopedRead } from './useScopedRead.js';

// Connected account query: feature supplies its reader and enable policy.
// The scope owns the selected session and originating route identity.
export function useAccountRead({ reader, enabled = true, scopeKey = '' }) {
    const scope = useAccountScope();

    return useScopedRead({
        scopeKey: reader && enabled && scope.key !== null ? JSON.stringify([scope.key, scopeKey]) : null,
        isCurrent: scope.current,
        read: async ({ signal, current }) => {
            const service = await reader();
            if (!current()) return null;
            return service(scope.record.id, { signal });
        },
        onInvalidSession: scope.onInvalidSession,
    });
}
