import { useEffect, useState } from 'react';
import { api } from '../core/http/api.js';

export function useHealth() {
  const [health, setHealth] = useState('checking');
  useEffect(() => {
    const controller = new AbortController();
    api.ready({ signal: controller.signal }).then(() => {
      if (!controller.signal.aborted) setHealth('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setHealth('unavailable');
    });
    return () => controller.abort();
  }, []);
  return health;
}
