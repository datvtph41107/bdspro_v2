import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import type { SessionQuery } from '~/redux/api/baseApi.ts';
import { useAppStore } from '~/redux/hooks.ts';
import type { RootState } from '~/redux/store.ts';
import { isSessionInvalid } from '~/core/http/error.ts';
import { requestErrorMessage } from '~/core/i18n/index.js';

type QueryAttempt<T> = {
    requestId?: string;
    data?: T;
    error?: unknown;
    isSuccess: boolean;
    isError: boolean;
    isLoading: boolean;
    isUninitialized: boolean;
};

type QueryReadOptions<T> = {
    args: SessionQuery | typeof skipToken;
    query: QueryAttempt<T> & {
        currentData?: T;
        isFetching: boolean;
        refetch: () => unknown;
    };
    select: (state: RootState) => QueryAttempt<T>;
    current: () => boolean;
    onInvalidSession: () => unknown;
    retainWhileFetching?: boolean;
};

// RTK Query owns data, cache, subscriptions and network lifecycle.
// This hook only adapts display reads to BDSPro's exact-visit command admission.
export function useQueryRead<T>({ args, query, select, current: inScope, onInvalidSession, retainWhileFetching = false }: QueryReadOptions<T>) {
    const store = useAppStore();
    const key = args === skipToken ? null : JSON.stringify([args.sessionId, args.scopeKey]);
    const attempt = useMemo(() => ({ key }), [key]);
    const committed = useRef<typeof attempt | null>(null);
    const handled = useRef<string | null>(null);
    useLayoutEffect(() => {
        committed.current = attempt;
        return () => { committed.current = null; };
    }, [attempt]);

    const current = () => attempt.key !== null && committed.current === attempt && inScope();
    const latest = () => select(store.getState());
    const requestId = query.requestId;
    const fetching = query.isFetching || query.isLoading;
    // currentData is scoped to the current arguments, unlike query.data.
    // Opt-in display retention only; it must never admit a command.
    const data = key !== null && !query.isError && (query.isSuccess || fetching) &&
        (!fetching || retainWhileFetching) ? query.currentData ?? null : null;
    const failure = key !== null && !fetching && query.isError
        ? requestErrorMessage(query.error) : null;
    const loading = key !== null && data === null && failure === null;
    const refreshing = data !== null && fetching;

    useEffect(() => {
        if (!requestId || handled.current === requestId ||
            !isSessionInvalid(query.error) || !current()) return;
        let active = true;
        void Promise.resolve().then(() => {
            if (!active || !current() || handled.current === requestId) return;
            const value = latest();
            if (!value.isError || value.requestId !== requestId ||
                !isSessionInvalid(value.error)) return;
            handled.current = requestId;
            return onInvalidSession();
        }).catch(() => {
            if (active && current()) console.warn('BDSPro: query session reconciliation failed.');
        });
        return () => { active = false; };
    }, [requestId, query.error, current, latest, onInvalidSession]);

    function isReady() {
        if (data === null || fetching || !requestId || !current()) return false;
        const value = latest();
        return value.isSuccess && value.requestId === requestId && value.data === data;
    }

    function refresh() {
        if (!current() || query.isUninitialized || fetching) return false;
        const value = latest();
        if (value.isUninitialized || value.isLoading || value.requestId !== requestId) return false;
        void query.refetch();
        return true;
    }

    return { data, failure, loading, refreshing, requestId, isReady, refresh };
}
