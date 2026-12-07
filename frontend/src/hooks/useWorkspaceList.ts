import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { workspaceApi, useGetWorkspacesQuery } from '~/redux/api/workspace.api.ts';
import type { SessionQuery } from '~/redux/api/baseApi.ts';
import { useAppStore } from '~/redux/hooks.ts';
import { isSessionInvalid } from '~/core/http/error.ts';
import { requestErrorMessage } from '~/core/i18n/index.js';
import type { useAccountScope } from './useAccountScope.ts';

type WorkspaceScope = Pick<ReturnType<typeof useAccountScope>,
    'record' | 'key' | 'current' | 'onInvalidSession'>;

// Three consumers share the membership read and the exact-request guard.
// RTK Query is the only data/loading owner; this hook retains no server snapshot.
export function useWorkspaceList(scope: WorkspaceScope, enabled = true, visit = 0) {
    const sessionId = scope.record?.id;
    const key = scope.key;
    const args = useMemo<SessionQuery | typeof skipToken>(() => enabled && sessionId && key !== null
        ? { sessionId, scopeKey: JSON.stringify([key, visit]) }
        : skipToken, [enabled, sessionId, key, visit]);
    const store = useAppStore();
    const query = useGetWorkspacesQuery(args, { refetchOnMountOrArgChange: true });
    const committed = useRef<typeof args | null>(null);
    useLayoutEffect(() => {
        committed.current = args;
        return () => { committed.current = null; };
    }, [args]);

    const current = () => args !== skipToken && committed.current === args && scope.current();
    const fetching = query.isFetching || query.isLoading;
    const data = args !== skipToken && !fetching && query.isSuccess && !query.isError
        ? query.currentData ?? null : null;
    const failure = args !== skipToken && !fetching && query.isError
        ? requestErrorMessage(query.error) : null;
    const loading = args !== skipToken && !data && !failure;
    const handledInvalid = useRef<string | null>(null);

    useEffect(() => {
        const requestId = query.requestId;
        if (args === skipToken || !requestId || handledInvalid.current === requestId ||
            !isSessionInvalid(query.error) || !current()) return;
        void Promise.resolve().then(() => {
            if (!current() || handledInvalid.current === requestId) return;
            const latest = workspaceApi.endpoints.getWorkspaces.select(args)(store.getState());
            if (!latest.isError || latest.requestId !== requestId || !isSessionInvalid(latest.error)) return;
            handledInvalid.current = requestId;
            return scope.onInvalidSession();
        }).catch(() => {
            if (current()) console.warn('BDSPro: workspace-list session reconciliation failed.');
        });
    }, [args, query.requestId, query.error, store, scope.current, scope.onInvalidSession]);

    function isReady() {
        if (args === skipToken || !data || !query.requestId || !current()) return false;
        const latest = workspaceApi.endpoints.getWorkspaces.select(args)(store.getState());
        return latest.isSuccess && latest.requestId === query.requestId && latest.data === data;
    }

    function refresh() {
        if (args === skipToken || !current() || query.isUninitialized) return false;
        const latest = workspaceApi.endpoints.getWorkspaces.select(args)(store.getState());
        if (latest.isUninitialized || latest.requestId !== query.requestId) return false;
        void query.refetch();
        return true;
    }

    return { data, failure, loading, requestId: query.requestId, isReady, refresh };
}
