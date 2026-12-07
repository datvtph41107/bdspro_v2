import { useAppSelector, useAppStore } from '../redux/hooks.ts';
import { useCallback, useRef, useMemo, useLayoutEffect } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { commitNavigation, selectNavigation } from '../redux/slices/navigation.slice.ts';
import { readRoute, pagePath, normalizeRouteTarget } from './location.ts';
import { pages, routePrivate } from '../config/routes.config.ts';
import { RouteAccess } from '../config/route.constants.ts';
import { selectSelectedSession, selectSessionConfirmed, selectProfile } from '../redux/slices/session.slice.ts';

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
    const onLocationChange = useRef<((page: string | null, teamId: string | null) => void) | null>(null);
    const seenLocation = useRef(browserLocation.key);
    const latest = useRef({ prepare, navigate });
    useLayoutEffect(() => {
        latest.current = { prepare, navigate };
    }, [prepare, navigate]);

    // Guest navigation cannot release a selected session. Explicit account
    // commands change selection before committing their intended route.
    const resolveTarget = useCallback((next: string, teamId: string | null = null) => {
        const target = normalizeRouteTarget(next, teamId);
        const state = store.getState();
        if (pages[target.page]?.access !== RouteAccess.Guest || !selectSelectedSession(state)) return target;
        if (!selectSessionConfirmed(state)) {
            const pending = selectNavigation(state);
            return pages[pending.page]?.access === RouteAccess.Session
                ? normalizeRouteTarget(pending.page, pending.teamId)
                : normalizeRouteTarget(routePrivate.account.id);
        }
        return normalizeRouteTarget(selectProfile(state)?.onboardingCompleted
            ? routePrivate.account.id : routePrivate.onboarding.id);
    }, [store]);

    const commitRoute = useCallback((next: string, { replace = false, teamId = null, restart = false }: RouteOptions = {}) => {
        const target = resolveTarget(next, teamId);
        if (target.page !== next) {
            replace = true;
            restart = false;
        }
        const current = selectNavigation(store.getState());
        if (restart || target.page !== current.page || target.teamId !== current.teamId) {
            latest.current.prepare(target.page);
            store.dispatch(commitNavigation(target));
        }
        const path = pagePath(target.page, target.teamId);
        if (location.pathname !== path || location.search || location.hash) {
            latest.current.navigate(path, { replace });
        }
    }, [store, resolveTarget]);

    useLayoutEffect(() => {
        const { page, teamId } = selectNavigation(store.getState());
        // Startup retains the real private destination, including team ID.
        // Canonicalize aliases/guest URLs without mounting an unconfirmed view.
        commitRoute(page, { replace: true, teamId });
    }, [store, commitRoute]);

    useLayoutEffect(() => {
        if (seenLocation.current === browserLocation.key) return;
        seenLocation.current = browserLocation.key;
        // Internal commands commit the screen before updating browser history.
        // Native Link/navigate PUSH or REPLACE with a different destination
        // must also be admitted through the same proof/session checks as POP.
        const current = selectNavigation(store.getState());
        if (navigationType !== 'POP' &&
            browserLocation.pathname === pagePath(current.page, current.teamId) &&
            !browserLocation.search && !browserLocation.hash) return;
        const next = readRoute(browserLocation.pathname);
        onLocationChange.current?.(next.page ?? null, next.teamId);
    }, [store, browserLocation.key, browserLocation.pathname, browserLocation.search, browserLocation.hash, navigationType]);

    return { ...route, pageRef, teamIdRef, revisionRef, resolveTarget, commitRoute, onLocationChange };
}
