import { useEffect, useState } from 'react';
export function useCountdown() {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  function cooldown(value = 60) {
    const start = Date.now();
    setNow(start);
    setUntil(start + Math.max(0, value) * 1000);
  }
  return { now, seconds: Math.max(0, Math.ceil((until - now) / 1000)), cooldown, clearCountdown: () => setUntil(0) };
}
