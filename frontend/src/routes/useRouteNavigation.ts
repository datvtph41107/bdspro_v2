import { useAppSelector, useAppStore } from '../redux/hooks.ts';
import { useCallback, useRef, useMemo, useLayoutEffect } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { commitNavigation, selectNavigation } from '../redux/slices/navigation.slice.ts';
import { readRoute, pagePath, normalizeRouteTarget } from './location.ts';
import { routePublic } from '../config/routes.config.ts';

// React Router owns browser history. Redux owns the internal screen and
// revision, including temporary screens that share one browser URL.
export type RouteOptions = {
    replace?: boolean;
    teamId?: string | null;
    restart?: boolean;
};

export function useRouteNavigation(prepare: (page: string) => void) {
    const store = useAppStore();
    const route = useAppSelector(selectNavigation);
    const browserLocation = useLocation();
    const navigationType = useNavigationType();
    const navigate = useNavigate();
    // Existing async consumers capture render values and read live values.
    // These accessors read one store snapshot; they do not copy route state.
    const { pageRef, teamIdRef, revisionRef } = useMemo(() => ({
        pageRef: { get current() { return selectNavigation(store.getState()).page; } },
        teamIdRef: { get current() { return selectNavigation(store.getState()).teamId; } },
        revisionRef: { get current() { return selectNavigation(store.getState()).revision; } },
    }), [store]);
    const onBack = useRef<((page: string | null, teamId: string | null) => void) | null>(null);
    const seenLocation = useRef(browserLocation.key);
    const latest = useRef({ prepare, navigate });
    useLayoutEffect(() => {
        latest.current = { prepare, navigate };
    }, [prepare, navigate]);

    const commitRoute = useCallback((next: string, { replace = false, teamId = null, restart = false }: RouteOptions = {}) => {
        const target = normalizeRouteTarget(next, teamId);
        const current = selectNavigation(store.getState());
        if (restart || target.page !== current.page || target.teamId !== current.teamId) {
            latest.current.prepare(target.page);
            store.dispatch(commitNavigation(target));
        }
        const path = pagePath(target.page, target.teamId);
        if (location.pathname !== path || location.search || location.hash) {
            latest.current.navigate(path, { replace });
        }
    }, [store]);

    useLayoutEffect(() => {
        const { page, teamId } = selectNavigation(store.getState());
        // Do not overwrite a requested deep link during session restoration.
        if (page !== routePublic.loading.id) commitRoute(page, { replace: true, teamId });
    }, [store, commitRoute]);

    useLayoutEffect(() => {
        if (seenLocation.current === browserLocation.key) return;
        seenLocation.current = browserLocation.key;
        if (navigationType !== 'POP') return;
        const next = readRoute(browserLocation.pathname);
        onBack.current?.(next.page ?? null, next.teamId);
    }, [browserLocation.key, browserLocation.pathname, navigationType]);

    return { ...route, pageRef, teamIdRef, revisionRef, commitRoute, onBack };
}
