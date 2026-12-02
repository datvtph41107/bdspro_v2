import { useEffect, useState } from 'react';

// UI clock only. Server proof and session expiration remain authoritative.
export function useCountdown(activeClock = false) {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(Date.now);
  const running = activeClock || until > now;

  useEffect(() => {
    if (!running) return;
    let timer=null;
    function tick(){
      if(document.visibilityState==='hidden')return;
      setNow(Date.now());
    }
    function synchronize(){
      if(timer!==null){clearInterval(timer);timer=null}
      if(document.visibilityState==='hidden')return;
      tick();
      timer=setInterval(tick,1000);
    }
    synchronize();
    document.addEventListener('visibilitychange',synchronize);
    return ()=>{
      if(timer!==null)clearInterval(timer);
      document.removeEventListener('visibilitychange',synchronize);
    };
  }, [running]);

  function cooldown(value = 60) {
    const start = Date.now();
    setNow(start);
    setUntil(start + Math.max(0, value) * 1000);
  }

  return {
    now,
    seconds: Math.max(0, Math.ceil((until - now) / 1000)),
    cooldown,
    clearCountdown: () => setUntil(0),
  };
}
