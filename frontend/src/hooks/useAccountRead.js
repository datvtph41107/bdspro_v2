import { useAccountScope } from './useAccountScope.js';
import { useScopedRead } from './useScopedRead.js';

// Connected account query: feature supplies its reader and enable policy.
// The scope owns the selected session and originating route identity.
/** @template T
 * @param {{reader?: () => Promise<(sessionId: string, options: {signal: AbortSignal}) => Promise<T>>, enabled?: boolean, scopeKey?: string | number | boolean}} options
 */
export function useAccountRead({ reader, enabled = true, scopeKey = '' }) {
    const scope = useAccountScope();

    return useScopedRead({
        scopeKey: reader && enabled && scope.record && scope.key !== null ? JSON.stringify([scope.key, scopeKey]) : null,
        isCurrent: scope.current,
        read: async ({ signal, current }) => {
            const record = scope.record;
            if (!reader || !record || !current()) return null;
            const service = await reader();
            if (!current()) return null;
            return service(record.id, { signal });
        },
        onInvalidSession: scope.onInvalidSession,
    });
}
