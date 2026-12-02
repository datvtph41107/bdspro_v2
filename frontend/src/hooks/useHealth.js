import { useEffect, useState } from 'react';
import { api } from '../core/http/api.js';

export function useHealth(enabled) {
  const [health, setHealth] = useState('checking');
  useEffect(() => {
    if(!enabled)return;
    const controller = new AbortController();
    api.ready({ signal: controller.signal }).then(() => {
      if (!controller.signal.aborted) setHealth('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setHealth('unavailable');
    });
    return () => controller.abort();
  }, [enabled]);
  return health;
}
