import { useLayoutEffect, useRef } from 'react';

// Guard local continuations on keyed feature unmount. Not a replacement
// for session, route, request-attempt or proof identity checks.
export function useMountedRef() {
  const mounted=useRef(false);
  useLayoutEffect(()=>{
    mounted.current=true;
    return()=>{mounted.current=false};
  },[]);
  return mounted;
}
