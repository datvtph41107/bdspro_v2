import { useAppSelector, useAppStore } from '../redux/hooks.ts';
import { useCallback, useRef, useMemo, useLayoutEffect } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { commitNavigation, selectNavigation } from '../redux/slices/navigation.slice.ts';
import { readRoute, pagePath, resolveRouteTarget, sameRouteTarget, visiblePage } from './location.ts';
import { pages, protectedPages } from '../config/routes.config.ts';
import { writeLastRoute } from '../core/session/sessionStorage.ts';
import { selectSelectedSession, selectSessionConfirmed, selectProfile } from '../redux/slices/session.slice.ts';

// React Router owns browser history. Redux owns the internal screen and
// revision, including temporary screens that share one browser URL.
export type RouteOptions = {
    replace?: boolean;
    teamId?: string | null;
    workspaceId?: string | null;
    restart?: boolean;
};

export function useRouteNavigation(prepare: (page: string) => void) {
    const store = useAppStore();
    const route = useAppSelector(selectNavigation);
    const selected = useAppSelector(selectSelectedSession);
    const confirmed = useAppSelector(selectSessionConfirmed);
    const browserLocation = useLocation();
    const navigationType = useNavigationType();
    const navigate = useNavigate();
    // Existing async consumers capture render values and read live values.
    // These accessors read one store snapshot; they do not copy route state.
    const { pageRef, teamIdRef, workspaceIdRef, revisionRef } = useMemo(() => ({
        pageRef: { get current() { return selectNavigation(store.getState()).page; } },
        teamIdRef: { get current() { return selectNavigation(store.getState()).teamId; } },
        workspaceIdRef: { get current() { return selectNavigation(store.getState()).workspaceId; } },
        revisionRef: { get current() { return selectNavigation(store.getState()).revision; } },
    }), [store]);
    const onLocationChange = useRef<((page: string | null, teamId: string | null, workspaceId: string | null) => void) | null>(null);
    const seenLocation = useRef(browserLocation.key);
    const latest = useRef({ prepare, navigate });
    useLayoutEffect(() => {
        latest.current = { prepare, navigate };
    }, [prepare, navigate]);

    // Guest navigation cannot release a selected session. Explicit account
    // commands change selection before committing their intended route.
    const resolveTarget = useCallback((next: string, teamId: string | null = null, workspaceId: string | null = null) => {
        const state = store.getState();
        return resolveRouteTarget(next, teamId, selectNavigation(state),
            Boolean(selectSelectedSession(state)), selectProfile(state)?.onboardingCompleted, workspaceId);
    }, [store]);

    const commitRoute = useCallback((next: string, { replace = false, teamId = null, workspaceId = null, restart = false }: RouteOptions = {}) => {
        const target = resolveTarget(next, teamId, workspaceId);
        if (target.page !== next) {
            replace = true;
            restart = false;
        }
        const current = selectNavigation(store.getState());
        if (restart || !sameRouteTarget(target, current)) {
            // Required imports follow the admitted visible route. An unconfirmed
            // private destination must not bypass the optional warming gate.
            latest.current.prepare(visiblePage(target.page, selectSessionConfirmed(store.getState())));
            store.dispatch(commitNavigation(target));
        }
        const path = pagePath(target.page, target.teamId, target.workspaceId);
        // Canonical URL derives from the admitted target, not a second ref.
        if (location.pathname !== path || location.search || location.hash) {
            latest.current.navigate(path, { replace: replace || location.pathname === path });
        }
    }, [store, resolveTarget]);

    // A full document navigation cannot keep React mounted. Remember only a
    // durable route hint for the exact confirmed tab selection, not view data.
    useLayoutEffect(() => {
        if (confirmed && selected && protectedPages.includes(route.page)) {
            writeLastRoute(selected, pagePath(route.page, route.teamId, route.workspaceId));
        }
    }, [confirmed, selected, route.page, route.teamId, route.workspaceId]);

    useLayoutEffect(() => {
        const { page, teamId, workspaceId } = selectNavigation(store.getState());
        // Startup retains the real private destination, including team ID.
        // Canonicalize aliases/guest URLs without mounting an unconfirmed view.
        commitRoute(page, { replace: true, teamId, workspaceId });
    }, [store, commitRoute]);

    useLayoutEffect(() => {
        if (seenLocation.current === browserLocation.key) return;
        seenLocation.current = browserLocation.key;
        // Internal commands commit the screen before updating browser history.
        // Native Link/navigate PUSH or REPLACE with a different destination
        // must also be admitted through the same proof/session checks as POP.
        const current = selectNavigation(store.getState());
        // POP to a durable same-target entry does not restart the visit.
        // Transient proof screens retain their existing history handling.
        if ((navigationType !== 'POP' || pages[current.page]?.path) &&
            browserLocation.pathname === pagePath(current.page, current.teamId, current.workspaceId) &&
            !browserLocation.search && !browserLocation.hash) return;
        const next = readRoute(browserLocation.pathname);
        onLocationChange.current?.(next.page ?? null, next.teamId, next.workspaceId ?? null);
    }, [store, browserLocation.key, browserLocation.pathname, browserLocation.search, browserLocation.hash, navigationType]);

    return { ...route, pageRef, teamIdRef, workspaceIdRef, revisionRef, resolveTarget, commitRoute, onLocationChange };
}
