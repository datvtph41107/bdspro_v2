import { staleOperation } from '~/hooks/useAction.ts';
import { useAccountScope } from '~/hooks/useAccountScope.ts';
import { isSessionInvalid } from '~/core/http/error.ts';
import { useOperation } from '~/app/context.js';

type RouteActionScope = Pick<ReturnType<typeof useAccountScope>, 'record' | 'current' | 'page'>;

// Stale callers cannot mutate replacement UI. A confirmed invalid session
// still reaches reconciliation for the affected record.
export function useRouteAction() {
    const { perform } = useOperation();
    const { record, current, page } = useAccountScope();

    return function run<T>(
        operation: (scope: RouteActionScope) => T | Promise<T>,
        intent?: string,
    ) {
        return perform(async () => {
            if (!current()) return staleOperation;
            try {
                return await operation({ record, current, page });
            } catch (error) {
                if (current() || isSessionInvalid(error)) throw error;
                return staleOperation;
            }
        }, intent, { isCurrent: current });
    };
}
