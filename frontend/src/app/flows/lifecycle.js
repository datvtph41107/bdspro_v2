import { useLayoutEffect, useRef } from 'react';
import { useFlowControl } from '../context.js';

// The parent owns only a cancellation callback, never the feature's state.
export function useFlowLifecycle(clear) {
  const control = useFlowControl();
  const latest = useRef(clear);
  useLayoutEffect(() => { latest.current = clear; }, [clear]);
  useLayoutEffect(() => {
    const cancel = () => latest.current();
    control.cancel.current = cancel;
    control.startup.current = {};
    return () => {
      if (control.cancel.current === cancel) control.cancel.current = null;
    };
  }, [control]);
}
