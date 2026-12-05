import { useAppSelector, useAppStore } from '../redux/hooks.ts';
import { selectSelectedSession } from '~/redux/slices/session.slice.ts';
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
    const { checkSelected } = useSessionActions();
    const mounted = useMountedRef();

    const current = () => mounted.current &&
        revisionRef.current === revision &&
        sameRecord(selectSelectedSession(store.getState()), selection);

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
