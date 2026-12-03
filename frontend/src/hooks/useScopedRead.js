import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { isSessionInvalid } from '../core/http/error.js';
import { requestErrorMessage } from '../core/i18n/index.js';

// Read-only request lifecycle. A scope is a stable primitive key or null
// (disabled). Every scope change/retry creates a new attempt, even A -> B -> A.
// No cache, polling, mutation replay, or authorization decision.
export function useScopedRead({scopeKey, read, isCurrent, onInvalidSession}) {
  const [revision,setRevision] = useState(0);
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
    const current = ()=>!signal.aborted && committed.current === attempt &&
      (owner.isCurrent?.() ?? true);

    async function load(){
      try {
        if(!current())return;
        const data = await owner.read({signal,current});
        if(current())setResult({attempt,data,failure:null});
      } catch(error) {
        if(!current())return;
        setResult({attempt,data:null,failure:requestErrorMessage(error)});
        if(isSessionInvalid(error))callbacks.current.onInvalidSession?.();
      }
    }
    void load();
    return ()=>controller.abort();
  },[attempt,scopeKey]);

  const value = scopeKey !== null && result?.attempt === attempt ? result : null;
  const refresh = useCallback(()=>setRevision(previous=>previous+1),[]);
  return {data:value?.data ?? null,loading:scopeKey !== null && !value,
    failure:value?.failure ?? null,refresh};
}
