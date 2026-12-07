import { useEffect, useState } from 'react';

// Only the visible owner of a countdown or proof mounts this UI clock.
// Server expiration remains authoritative. Hidden tabs have no interval.
export function useLocalClock(until = 0, activeClock = false, proofUntil = 0) {
  const [now, setNow] = useState(Date.now);
  const running = activeClock || Math.max(until, proofUntil) > now;
  useEffect(() => {
    if (!running) return;
    let timer = null;
    const deadline = Math.max(until, proofUntil);
    function tick() {
      const time = Date.now();
      setNow(time);
      if (!activeClock && time >= deadline && timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    }
    function sync() {
      if (timer !== null) clearInterval(timer);
      timer = null;
      if (document.visibilityState === 'hidden') return;
      tick();
      if (activeClock || Date.now() < deadline) timer = setInterval(tick, 1000);
    }
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      if (timer !== null) clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [running, activeClock, until, proofUntil]);
  return { now, seconds: Math.max(0, Math.ceil((until - now) / 1000)) };
}
