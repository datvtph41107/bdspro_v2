import { useEffect, useState } from 'react';

// Only the visible owner of a countdown or proof mounts this UI clock.
// Server expiration remains authoritative. Hidden tabs have no interval.
export function useLocalClock(until = 0, activeClock = false) {
  const [now, setNow] = useState(Date.now);
  const running = activeClock || until > now;
  useEffect(() => {
    if (!running) return;
    let timer = null;
    function sync() {
      if (timer !== null) clearInterval(timer);
      timer = null;
      if (document.visibilityState === 'hidden') return;
      setNow(Date.now());
      timer = setInterval(() => setNow(Date.now()), 1000);
    }
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      if (timer !== null) clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [running, until]);
  return { now, seconds: Math.max(0, Math.ceil((until - now) / 1000)) };
}
