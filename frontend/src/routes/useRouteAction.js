import { staleOperation } from '~/hooks/useAction.js';
import { useAccountScope } from '~/hooks/useAccountScope.js';
import { isSessionInvalid } from '~/core/http/error.js';
import { useFeedback } from '~/app/context.js';

// The originating account scope must remain current for local effects.
// A confirmed unauthorized response must still reach session reconciliation.
export function useRouteAction() {
    const { perform } = useFeedback();
    const { record, current, page } = useAccountScope();

    return (operation, intent) => perform(async () => {
        if (!current()) return staleOperation;
        try {
            return await operation({ record, current, page });
        } catch (error) {
            if (current() || isSessionInvalid(error)) throw error;
            return staleOperation;
        }
    }, intent, { isCurrent: current });
}
