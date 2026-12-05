import { useSelector, useStore } from 'react-redux';
import { selectSelectedSession } from '~/redux/slices/session.slice.ts';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions } from '~/app/context.js';
import { sameRecord, sessionKey } from '~/core/session/sessionStorage.ts';
import { useMountedRef } from './useMountedRef.js';

// This is a UI continuation guard, not authorization. It remains false
// after a route restart even if the same account and page are selected.
export function useAccountScope() {
    const { page, revision, revisionRef } = useNavigation();
    const store = useStore();
    const selection = useSelector(selectSelectedSession);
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
