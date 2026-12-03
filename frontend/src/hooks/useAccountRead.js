import { sameRecord, sessionKey } from '../core/session/session-store.js';
import { useScopedRead } from './useScopedRead.js';

// Route adapter retains full selected-record and page guards, including
// the check before executing a lazily loaded service.
export function useAccountRead({page,pageRef,selection,selectedRef,enabled,reader,onInvalidSession}) {
  const scopeKey = reader && selection && enabled
    ? JSON.stringify([page,sessionKey(selection)]) : null;
  return useScopedRead({
    scopeKey,
    isCurrent:()=>pageRef.current === page && sameRecord(selectedRef.current,selection),
    read:async ({signal,current})=>{
      const service = await reader();
      if(!current())return null;
      return service(selection.id,{signal});
    },
    onInvalidSession:()=>onInvalidSession(selection),
  });
}
