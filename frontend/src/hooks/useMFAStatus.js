import { useEffect, useRef, useState } from 'react';
import { isSessionInvalid } from '../core/http/error.js';
import { mfaService } from '../services/mfaService.js';

// Fresh status per mounted consumer/session/action. Never a shared cache
// or authorization grant. A response for an obsolete scope is not displayed.
export function useMFAStatus({sessionId, enabled=true, scopeKey='', onInvalidSession}) {
  const [revision,setRevision] = useState(0);
  const [result,setResult] = useState(null);
  const invalid = useRef(onInvalidSession);
  invalid.current = onInvalidSession;
  const scope = enabled && sessionId ? JSON.stringify([sessionId,scopeKey,revision]) : null;

  useEffect(()=>{
    setResult(null);
    if(scope === null)return;
    const controller = new AbortController();
    const {signal} = controller;
    mfaService.mfaStatus(sessionId,{signal}).then(data=>{
      if(!signal.aborted)setResult({scope,data,failed:false});
    }).catch(error=>{
      if(signal.aborted)return;
      setResult({scope,data:null,failed:true});
      if(isSessionInvalid(error))invalid.current?.();
    });
    return ()=>controller.abort();
  },[scope,sessionId]);

  const current = scope !== null && result?.scope === scope ? result : null;
  return {
    security:current?.data ?? null,
    securityError:current?.failed ?? false,
    retry:()=>setRevision(value=>value+1),
  };
}
