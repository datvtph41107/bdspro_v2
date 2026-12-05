import { useAppStore } from '../redux/hooks.ts';
import { useCallback, useLayoutEffect, useRef } from 'react';
import { startOperation, finishOperation, selectBusy } from '../redux/slices/operation.slice.ts';

// Explicit cancellation outcome for a scoped operation that could not continue.
// It is not a server rollback or authorization decision.
export const staleOperation = Symbol('staleOperation');

/** @typedef {{isCurrent?: () => boolean}} OperationOptions */
/** @template T
 * @typedef {{status: 'completed', value: T} | {status: 'stale' | 'skipped' | 'failed'}} OperationResult
 */
/** @template S
 * @typedef {{capture: (intent?: string) => S, isScopeCurrent: (scope: S) => boolean, onStart: () => void, onError: (error: unknown, scope: S | undefined) => unknown}} OperationHandlers
 */

// A single exclusive UI operation, never an HTTP retry mechanism.
/** @template S @param {OperationHandlers<S>} options */
export function useAction({ capture, isScopeCurrent, onStart, onError }) {
    const store = useAppStore();
    const isBusy = useCallback(() => selectBusy(store.getState()), [store]);
    const handlers = useRef({ capture, isScopeCurrent, onStart, onError });

    useLayoutEffect(() => {
        handlers.current = { capture, isScopeCurrent, onStart, onError };
    }, [capture, isScopeCurrent, onStart, onError]);

    // configureStore already installs thunk middleware. The callback and
    // captured scope stay in this closure, never in a Redux action payload.
    const perform = useCallback(
        /** @template T
         * @param {() => T | Promise<T>} action
         * @param {string} [intent]
         * @param {OperationOptions} [options]
         * @returns {Promise<OperationResult<Exclude<Awaited<T>, typeof staleOperation>>>}
         */
        function perform(action, intent, { isCurrent } = {}) {
        return store.dispatch(async (dispatch, getState) => {
            if (isCurrent && !isCurrent()) return { status: 'stale' };
            if (selectBusy(getState())) return { status: 'skipped' };

            const owner = handlers.current;
            /** @type {S | undefined} */
            let scope;
            let acquired = false;
            try {
                // Capture before dispatch: subscribers can synchronously
                // change the selected account or route after a reduction.
                scope = owner.capture(intent);
                acquired = true;
                dispatch(startOperation());

                // A dispatch may have superseded the originating caller.
                if (!owner.isScopeCurrent(scope) || (isCurrent && !isCurrent())) {
                    return { status: 'stale' };
                }

                owner.onStart();
                if (!owner.isScopeCurrent(scope) || (isCurrent && !isCurrent())) {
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
