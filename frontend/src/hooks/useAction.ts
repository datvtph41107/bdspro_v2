import { useCallback, useLayoutEffect, useRef } from 'react';
import { useAppStore } from '../redux/hooks.ts';
import { startOperation, finishOperation, selectBusy } from '../redux/slices/operation.slice.ts';
import { selectExpired } from '../redux/slices/session.slice.ts';

// This is a local continuation outcome, not an HTTP rollback.
export const staleOperation = Symbol('staleOperation');

export type OperationOptions = { isCurrent?: () => boolean };
export type OperationResult<T> =
    | { status: 'completed'; value: T }
    | { status: 'stale' | 'skipped' | 'failed' };

export type PerformOperation = <T>(
    action: () => T | typeof staleOperation | Promise<T | typeof staleOperation>,
    intent?: string,
    options?: OperationOptions,
) => Promise<OperationResult<Awaited<T>>>;

type OperationHandlers<S> = {
    capture: (intent?: string) => S;
    isScopeCurrent: (scope: S) => boolean;
    onStart: () => void;
    onError: (error: unknown, scope: S | undefined) => unknown;
};

// Redux owns exclusive admission. Callbacks and proofs remain in the closure.
export function useAction<S>({ capture, isScopeCurrent, onStart, onError }: OperationHandlers<S>) {
    const store = useAppStore();
    const isBusy = useCallback(() => selectBusy(store.getState()), [store]);
    const handlers = useRef({ capture, isScopeCurrent, onStart, onError });

    useLayoutEffect(() => {
        handlers.current = { capture, isScopeCurrent, onStart, onError };
    }, [capture, isScopeCurrent, onStart, onError]);

    const perform: PerformOperation = useCallback(function perform<T>(
        action: () => T | typeof staleOperation | Promise<T | typeof staleOperation>,
        intent?: string,
        { isCurrent }: OperationOptions = {},
    ): Promise<OperationResult<Awaited<T>>> {
        return store.dispatch(async (dispatch, getState): Promise<OperationResult<Awaited<T>>> => {
            if (isCurrent && !isCurrent()) return { status: 'stale' };
            const state = getState();
            if (selectBusy(state) || selectExpired(state)) return { status: 'skipped' };

            const owner = handlers.current;
            let scope: S | undefined;
            let acquired = false;
            try {
                // Capture before notifying synchronous store subscribers.
                scope = owner.capture(intent);
                acquired = true;
                dispatch(startOperation());

                if (selectExpired(getState()) || !owner.isScopeCurrent(scope) || (isCurrent && !isCurrent())) {
                    return { status: 'stale' };
                }
                owner.onStart();
                if (selectExpired(getState()) || !owner.isScopeCurrent(scope) || (isCurrent && !isCurrent())) {
                    return { status: 'stale' };
                }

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
                if (acquired) dispatch(finishOperation());
            }
        });
    }, [store]);

    return { isBusy, perform };
}
