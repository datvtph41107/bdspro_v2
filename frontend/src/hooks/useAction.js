import { useCallback, useLayoutEffect, useRef } from 'react';
import { useStore } from 'react-redux';
import { startOperation, finishOperation, selectBusy } from '../redux/slices/operation.slice.js';

// Explicit cancellation outcome for a scoped operation that could not continue.
// It is not a server rollback or authorization decision.
export const staleOperation = Symbol('staleOperation');

// A single exclusive UI operation, never an HTTP retry mechanism.
export function useAction({ capture, onStart, onError }) {
    const store = useStore();
    const isBusy = useCallback(() => selectBusy(store.getState()), [store]);
    const handlers = useRef({ capture, onStart, onError });

    useLayoutEffect(() => {
        handlers.current = { capture, onStart, onError };
    }, [capture, onStart, onError]);

    const perform = useCallback(async (action, intent, { isCurrent } = {}) => {
        // Reject a superseded caller before claiming admission or clearing feedback.
        // The caller must still guard continuation after any await.
        if (isCurrent && !isCurrent()) return { status: 'stale' };
        if (isBusy()) return { status: 'skipped' };

        store.dispatch(startOperation());
        const owner = handlers.current;
        let scope;
        try {
            scope = owner.capture(intent);
            owner.onStart();

            const value = await action();
            if (value === staleOperation) return { status: 'stale' };
            return { status: 'completed', value };
        } catch (error) {
            try {
                await owner.onError(error, scope);
            } catch {
                console.warn('BDSPro: operation feedback failed.');
            }
            return { status: 'failed' };
        } finally {
            store.dispatch(finishOperation());
        }
    }, [store, isBusy]);

    return { isBusy, perform };
}
