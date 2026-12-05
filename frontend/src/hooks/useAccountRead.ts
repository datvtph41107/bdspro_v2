import { useAccountScope } from './useAccountScope.ts';
import { useScopedRead } from './useScopedRead.ts';
import type { RequestOptions } from '../core/http/api.ts';

type AccountReadOptions<T> = {
    reader?: () => Promise<(sessionId: string, options: RequestOptions) => Promise<T>>;
    enabled?: boolean;
    scopeKey?: string | number | boolean;
};

// The feature supplies the reader; the selected account and route own admission.
export function useAccountRead<T>({ reader, enabled = true, scopeKey = '' }: AccountReadOptions<T>) {
    const scope = useAccountScope();

    return useScopedRead<T | null>({
        scopeKey: reader && enabled && scope.record && scope.key !== null
            ? JSON.stringify([scope.key, scopeKey]) : null,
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
