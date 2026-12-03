import { useLayoutEffect, useRef, useContext } from 'react';
import { FlowContext } from '../context.js';

// The parent owns only a cancellation callback, never the feature's state.
export function useFlowLifecycle(clear) {
  const control = useContext(FlowContext);
  const latest = useRef(clear);
  latest.current = clear;
  useLayoutEffect(() => {
    const cancel = () => latest.current();
    control.cancel.current = cancel;
    control.startup.current = {};
    return () => {
      if (control.cancel.current === cancel) control.cancel.current = null;
    };
  }, [control]);
}
