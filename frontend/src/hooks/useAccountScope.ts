import { useAppSelector, useAppStore } from '../redux/hooks.ts';
import { selectSelectedSession, selectRestoreRevision } from '~/redux/slices/session.slice.ts';
import { useNavigationActions } from '~/routes/navigation.context.ts';
import { selectNavigation } from '~/redux/slices/navigation.slice.ts';
import { useSessionActions } from '~/app/context.js';
import { sameRecord, sessionKey } from '~/core/session/sessionStorage.ts';
import { useMountedRef } from './useMountedRef.ts';

// This is a UI continuation guard, not authorization. It remains false
// after a route restart even if the same account and page are selected.
export function useAccountScope() {
    const { page, revision } = useAppSelector(selectNavigation);
    const { revisionRef } = useNavigationActions();
    const store = useAppStore();
    const selection = useAppSelector(selectSelectedSession);
    const restoreRevision = useAppSelector(selectRestoreRevision);
    const { checkSelected } = useSessionActions();
    const mounted = useMountedRef();

    const current = () => {
        const state = store.getState();
        return mounted.current && revisionRef.current === revision &&
            selectRestoreRevision(state) === restoreRevision &&
            sameRecord(selectSelectedSession(state), selection);
    };

    const onInvalidSession = () => {
        if (selection) return checkSelected(selection, true);
    };

    return {
        page,
        record: selection,
        key: selection ? JSON.stringify([revision, restoreRevision, sessionKey(selection)]) : null,
        // Server data survives route visits, never account/restore changes.
        cacheKey: selection ? JSON.stringify([restoreRevision, sessionKey(selection)]) : null,
        current,
        onInvalidSession,
    };
}
