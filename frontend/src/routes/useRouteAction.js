import { staleOperation } from '../hooks/useAction.js';
import { useMountedRef } from '../hooks/useMountedRef.js';
import { useNavigation, useSession, useFeedback } from '../app/context.js';
import { sameRecord } from '../core/session/session-store.js';

// A mutation belongs to the mounted route and the selected server-confirmed
// session. Never replay it, and never apply a result to a replacement screen.
export function useRouteAction() {
  const { page, revision, revisionRef } = useNavigation();
  const { selection, selectedRef } = useSession();
  const { perform } = useFeedback();
  const mounted = useMountedRef();

  return (operation, intent) => perform(async () => {
    const record = selection;
    const current = () => mounted.current && revisionRef.current === revision && sameRecord(selectedRef.current, record);
    if (!current()) return staleOperation;
    try {
      return await operation({ record, current, page });
    } catch (error) {
      if (current()) throw error;
      return staleOperation;
    }
  }, intent);
}
