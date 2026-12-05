import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { isSessionInvalid } from '../core/http/error.js';
import { requestErrorMessage } from '../core/i18n/index.js';

// Scoped snapshot lifecycle. A scope is a stable primitive key or null
// (disabled). Every scope change/retry creates a new attempt, even A -> B -> A.
// Reads and explicit canonical acknowledgements only. No cache, polling,
// mutation execution/replay, or authorization decision.
export function useScopedRead({scopeKey, read, isCurrent, onInvalidSession}) {
  const [revision,setRevision] = useState(0);
  const revisionRef = useRef(0);
  const [result,setResult] = useState(null);
  const attempt = useMemo(()=>({scopeKey,revision}),[scopeKey,revision]);
  const committed = useRef(null);
  const callbacks = useRef(null);

  useLayoutEffect(()=>{
    callbacks.current = {read,isCurrent,onInvalidSession};
  });
  useLayoutEffect(()=>{
    committed.current = attempt;
    return ()=>{committed.current = null};
  },[attempt]);

  useEffect(()=>{
    if(scopeKey === null)return;
    const controller = new AbortController();
    const {signal} = controller;
    const owner = callbacks.current;
    const current = ()=>!signal.aborted && committed.current === attempt && revisionRef.current === attempt.revision &&
      (owner.isCurrent?.() ?? true);

    async function load(){
      try {
        if(!current())return;
        const data = await owner.read({signal,current});
        if(current())setResult({attempt,data,failure:null});
      } catch(error) {
        if(!current())return;
        setResult({attempt,data:null,failure:requestErrorMessage(error)});
        if (isSessionInvalid(error)) {
          // Reconcile through the callback captured at read admission, not a
          // replacement route/account's callback.
          await owner.onInvalidSession?.();
        }
      }
    }
    void load().catch(() => {
      if (current()) console.warn('BDSPro: scoped read reconciliation failed.');
    });
    return ()=>controller.abort();
  },[attempt,scopeKey]);

  const value = scopeKey !== null && result?.attempt === attempt ? result : null;
  const refresh = useCallback(() => {
    // An old event or post-mutation callback cannot invalidate a newer read.
    if (attempt.scopeKey === null || committed.current !== attempt || revisionRef.current !== attempt.revision ||
        !(callbacks.current?.isCurrent?.() ?? true)) return false;
    setRevision(++revisionRef.current);
    return true;
  }, [attempt]);
  // Accept a canonical response returned by a feature-owned mutation only
  // for the ready read attempt that initiated it. Never replay a write.
  function isReady() {
    return Boolean(scopeKey !== null && value && !value.failure && committed.current === attempt &&
      revisionRef.current === attempt.revision && (isCurrent?.() ?? true));
  }
  function accept(data) {
    if (!isReady()) return false;
    setResult({attempt,data,failure:null});
    return true;
  }
  return {data:value?.data ?? null,loading:scopeKey !== null && !value,
    failure:value?.failure ?? null,refresh,accept,isReady};
}
