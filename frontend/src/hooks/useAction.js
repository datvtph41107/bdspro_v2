import { useRef, useState } from 'react';

// An exclusive UI operation, not an HTTP retry mechanism.
// Capture the operation's scope before the first await.
export function useAction({ capture, onStart, onError }) {
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  async function perform(action) {
    if (inFlight.current) return;
    inFlight.current = true;
    let scope;
    try {
      scope = capture();
      setBusy(true);
      onStart();
      await action();
    } catch (error) {
      await onError(error, scope);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return { busy, inFlight, perform };
}
