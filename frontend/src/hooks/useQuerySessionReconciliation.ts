import { useEffect, useRef } from 'react';
import { isSessionInvalid } from '~/core/http/error.ts';

type QueryAttempt = {
    requestId?: string;
    error?: unknown;
    isError: boolean;
};

type ReconciliationOptions = {
    requestId?: string;
    error?: unknown;
    current: () => boolean;
    latest: () => QueryAttempt;
    onInvalidSession: () => unknown;
};

// The generated query owns request state. Reconcile only a live failed
// attempt, once, after checking the store again at the continuation boundary.
export function useQuerySessionReconciliation({
    requestId, error, current, latest, onInvalidSession,
}: ReconciliationOptions) {
    const handled = useRef<string | null>(null);
    useEffect(() => {
        if (!requestId || handled.current === requestId ||
            !isSessionInvalid(error) || !current()) return;
        let active = true;
        void Promise.resolve().then(() => {
            if (!active || !current() || handled.current === requestId) return;
            const attempt = latest();
            if (!attempt.isError || attempt.requestId !== requestId ||
                !isSessionInvalid(attempt.error)) return;
            handled.current = requestId;
            return onInvalidSession();
        }).catch(() => {
            if (active && current()) console.warn('BDSPro: query session reconciliation failed.');
        });
        return () => { active = false; };
    }, [requestId, error, current, latest, onInvalidSession]);
}
