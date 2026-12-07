import { useEffect, useRef, useState } from 'react';
import { api } from '../core/http/api.ts';

// Local diagnostics are explicit commands, never route-mount requests.
export function useHealth(enabled) {
    const [health, setHealth] = useState(null);
    const pending = useRef(null);

    useEffect(() => {
        return () => {
            pending.current?.abort();
            pending.current = null;
        };
    }, [enabled]);

    async function check() {
        if (!enabled || pending.current) return;
        const controller = new AbortController();
        pending.current = controller;
        setHealth('checking');
        try {
            await api.ready({ signal: controller.signal });
            if (!controller.signal.aborted) setHealth('ready');
        } catch {
            if (!controller.signal.aborted) setHealth('unavailable');
        } finally {
            if (pending.current === controller) pending.current = null;
        }
    }

    return { health: enabled ? health : null, check };
}
