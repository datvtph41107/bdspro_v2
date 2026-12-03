import { useLayoutEffect, useRef } from 'react';
import { useNavigation, useSession, useFeedback } from '../app/context.js';
import { sameRecord } from '../core/session/session-store.js';

// A mutation belongs to the mounted route and the selected server-confirmed
// session. Never replay it, and never apply a result to a replacement screen.
export function useRouteAction() {
  const { page, pageRef } = useNavigation();
  const { selection, selectedRef } = useSession();
  const { perform } = useFeedback();
  const mounted = useRef(false);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  return operation => perform(async () => {
    const record = selection;
    const current = () => mounted.current && pageRef.current === page && sameRecord(selectedRef.current, record);
    if (!current()) return;
    try {
      return await operation({ record, current, page });
    } catch (error) {
      if (current()) throw error;
    }
  });
}
