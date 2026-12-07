import { useAppStore } from '../redux/hooks.ts';
import { clearFeedback, startOperation, finishOperation, selectBusy, setFailure, setFieldIssue } from '../redux/slices/operation.slice.ts';
import { selectExpired, selectSelectedSession, selectRestoreRevision } from '../redux/slices/session.slice.ts';
import { selectNavigation } from '../redux/slices/navigation.slice.ts';
import { startCooldown } from '../redux/slices/authentication.slice.ts';
import { routePublic, routePrivate } from '../config/routes.config.ts';
import { message, requestErrorMessage } from '../core/i18n/index.js';
import { isSessionInvalid, isRequestTimeout, isMutationOutcomeUnknown, requestErrorCode } from '../core/http/error.ts';
import { isObject } from '../core/http/contract.ts';
import { sameRecord } from '../core/session/sessionStorage.ts';
import { serverFieldIssue } from '../core/validation/server-errors.js';

import type { SessionRecord } from '../core/session/sessionStorage.ts';
import type { RootState, AppDispatch } from '../redux/store.ts';
import type { useRouteNavigation } from '../routes/useRouteNavigation.ts';

// A local continuation outcome, not an HTTP rollback.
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

type OperationScope = {
    record: SessionRecord | null;
    page: string;
    epoch: number;
    restoreRevision: number;
    intent?: string;
};
type ActionOptions = {
    checkSelected: (record: SessionRecord, confirmedUnauthorized: boolean) => Promise<unknown>;
    navigate: ReturnType<typeof useRouteNavigation>['commitRoute'];
};

function captureScope(state: RootState, intent?: string): OperationScope {
    const { page, revision } = selectNavigation(state);
    return { record: selectSelectedSession(state), page, epoch: revision,
        restoreRevision: selectRestoreRevision(state), intent };
}

function isScopeCurrent(state: RootState, scope: OperationScope) {
    const { page, revision } = selectNavigation(state);
    const record = selectSelectedSession(state);
    return scope.page === page && scope.epoch === revision &&
        scope.restoreRevision === selectRestoreRevision(state) &&
        ((!scope.record && !record) || sameRecord(record, scope.record));
}

// A single error contract for every operation. The captured identity still
// needs reconciliation after a committed route change; only feedback is scoped.
async function operationError(error: unknown, scope: OperationScope, dispatch: AppDispatch,
    getState: () => RootState, { checkSelected, navigate }: ActionOptions) {
    const current = () => isScopeCurrent(getState(), scope);
    if (isSessionInvalid(error) && scope.record) {
        const status = await checkSelected(scope.record, scope.page !== routePrivate.googleLink.id);
        if (status && current()) dispatch(setFailure(message('app.App.the_request_could_not_be')));
        return;
    }
    if (scope.record && scope.page === routePrivate.switchAccount.id && isMutationOutcomeUnknown(error)) {
        // A lost response may follow a committed replacement. Reconcile the
        // old expected session; never replay authentication automatically.
        await checkSelected(scope.record, true);
    }
    if (!current()) return;
    if (isObject(error) && typeof error.retryAfter === 'number' && error.retryAfter > 0) {
        dispatch(startCooldown(error.retryAfter));
    }
    if (!current()) return;
    const code = requestErrorCode(error);
    if (!scope.record && isRequestTimeout(error) &&
        (scope.page === routePublic.signIn.id || scope.intent === 'primary-auth')) {
        navigate(routePublic.signInTimeout.id, { replace: true });
        return;
    }
    const issue = serverFieldIssue(scope, scope.page, code);
    if (issue) {
        dispatch(setFieldIssue(issue));
        return;
    }
    dispatch(setFailure(scope.page === routePublic.signIn.id && code === 'invalid_credentials'
        ? message('errors.invalid_credentials') : requestErrorMessage(error)));
}

// The existing Redux thunk middleware owns admission and feedback. This hook
// binds only the two executable dependencies; it installs no provider,
// effect, ref, listener or per-view operation state.
export function useAction(options: ActionOptions): PerformOperation {
    const store = useAppStore();

    return function perform<T>(
        action: () => T | typeof staleOperation | Promise<T | typeof staleOperation>,
        intent?: string,
        { isCurrent }: OperationOptions = {},
    ): Promise<OperationResult<Awaited<T>>> {
        return store.dispatch(async (dispatch, getState): Promise<OperationResult<Awaited<T>>> => {
            if (isCurrent && !isCurrent()) return { status: 'stale' };
            const state = getState();
            if (selectBusy(state) || selectExpired(state)) return { status: 'skipped' };

            // Capture one store snapshot before notifying synchronous subscribers.
            const scope = captureScope(state, intent);
            const admitted = () => !selectExpired(getState()) && isScopeCurrent(getState(), scope) &&
                (isCurrent?.() ?? true);
            try {
                dispatch(startOperation());
                if (!admitted()) return { status: 'stale' };
                dispatch(clearFeedback());
                if (!admitted()) return { status: 'stale' };

                const value = await action();
                if (value === staleOperation) return { status: 'stale' };
                return { status: 'completed', value };
            } catch (error) {
                try {
                    await operationError(error, scope, dispatch, getState, options);
                } catch {
                    console.warn('BDSPro: operation feedback failed.');
                }
                return { status: 'failed' };
            } finally {
                dispatch(finishOperation());
            }
        });
    };
}
