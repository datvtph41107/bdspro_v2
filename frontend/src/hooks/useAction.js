import { useRef, useState } from 'react';

// An exclusive UI operation, not an HTTP retry mechanism.
// Capture the operation's scope before the first await.
export function useAction({ capture, onStart, onError }) {
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  async function perform(action, intent) {
    if (inFlight.current) return { status: 'skipped' };
    inFlight.current = true;
    let scope;
    try {
      scope = capture(intent);
      setBusy(true);
      onStart();
      const value = await action();
      return { status: 'completed', value };
    } catch (error) {
      await onError(error, scope);
      return { status: 'failed' };
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return { busy, inFlight, perform };
}
