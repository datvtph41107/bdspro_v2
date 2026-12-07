import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { isSessionInvalid } from '../core/http/error.ts';
import { requestErrorMessage } from '../core/i18n/index.js';

type ReadScopeKey = string | number | boolean | null;
type ReadAttempt = { scopeKey: ReadScopeKey; revision: number };
type ReadOptions<T> = {
    scopeKey: ReadScopeKey;
    read: (options: { signal: AbortSignal; current: () => boolean }) => T | Promise<T>;
    isCurrent?: () => boolean;
    onInvalidSession?: () => unknown;
};
type ReadSnapshot<T> =
    | { attempt: ReadAttempt; data: T; failure: null }
    | { attempt: ReadAttempt; data: null; failure: ReturnType<typeof requestErrorMessage> };

// Fresh scoped snapshots, not a server-state cache or authorization decision.
// Each scope change/retry creates a different attempt, including A -> B -> A.
export function useScopedRead<T>({ scopeKey, read, isCurrent, onInvalidSession }: ReadOptions<T>) {
    const [revision, setRevision] = useState(0);
    const revisionRef = useRef(0);
    const [result, setResult] = useState<ReadSnapshot<T> | null>(null);
    const attempt = useMemo(() => ({ scopeKey, revision }), [scopeKey, revision]);
    const committed = useRef<ReadAttempt | null>(null);
    const callbacks = useRef({ read, isCurrent, onInvalidSession });

    useLayoutEffect(() => {
        callbacks.current = { read, isCurrent, onInvalidSession };
    });
    useLayoutEffect(() => {
        committed.current = attempt;
        return () => { committed.current = null; };
    }, [attempt]);

    useEffect(() => {
        // Dropping a scope (including disabling a sensitive panel) must also
        // release its snapshot, not merely hide it from the current render.
        // The functional update preserves any result of the current attempt.
        setResult(previous => previous && previous.attempt !== attempt ? null : previous);
        if (scopeKey === null) return;
        const controller = new AbortController();
        const { signal } = controller;
        const owner = callbacks.current;
        const current = () => !signal.aborted && committed.current === attempt &&
            revisionRef.current === attempt.revision && (owner.isCurrent?.() ?? true);

        async function load() {
            try {
                if (!current()) return;
                const data = await owner.read({ signal, current });
                if (current()) setResult({ attempt, data, failure: null });
            } catch (error) {
                if (!current()) return;
                setResult({ attempt, data: null, failure: requestErrorMessage(error) });
                if (isSessionInvalid(error)) await owner.onInvalidSession?.();
            }
        }

        void load().catch(() => {
            if (current()) console.warn('BDSPro: scoped read reconciliation failed.');
        });
        return () => controller.abort();
    }, [attempt, scopeKey]);

    const value = scopeKey !== null && result?.attempt === attempt ? result : null;
    const refresh = useCallback(() => {
        if (attempt.scopeKey === null || committed.current !== attempt ||
            revisionRef.current !== attempt.revision ||
            !(callbacks.current.isCurrent?.() ?? true)) return false;
        setRevision(++revisionRef.current);
        return true;
    }, [attempt]);

    // Only a canonical acknowledgement for the originating ready attempt
    // may replace its snapshot. Never replay a mutation.
    function isReady() {
        return Boolean(scopeKey !== null && value && !value.failure &&
            committed.current === attempt && revisionRef.current === attempt.revision &&
            (isCurrent?.() ?? true));
    }
    function accept(data: T) {
        if (!isReady()) return false;
        setResult({ attempt, data, failure: null });
        return true;
    }

    return {
        data: value?.data ?? null,
        loading: scopeKey !== null && !value,
        failure: value?.failure ?? null,
        refresh, accept, isReady,
    };
}
