import { useSession } from '~/redux/hooks.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions } from '~/app/context.js';
import { sameRecord, sessionKey } from '~/core/session/session-store.js';
import { useMountedRef } from './useMountedRef.js';

// This is a UI continuation guard, not authorization. It remains false
// after a route restart even if the same account and page are selected.
export function useAccountScope() {
    const { page, revision, revisionRef } = useNavigation();
    const { selection, selectedRef } = useSession();
    const { checkSelected } = useSessionActions();
    const mounted = useMountedRef();

    const current = () => mounted.current &&
        revisionRef.current === revision &&
        sameRecord(selectedRef.current, selection);

    const onInvalidSession = () => {
        if (selection) return checkSelected(selection, true);
    };

    return {
        page,
        record: selection,
        key: selection ? JSON.stringify([revision, sessionKey(selection)]) : null,
        current,
        onInvalidSession,
    };
}
