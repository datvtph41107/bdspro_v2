import { useAppSelector, useAppStore } from '../redux/hooks.ts';
import { useCallback, useRef, useMemo, useLayoutEffect, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { commitNavigation, selectNavigation } from '../redux/slices/navigation.slice.ts';
import { readRoute, pagePath, resolveRouteTarget, sameRouteTarget } from './location.ts';
import { pages, protectedPages, routePublic } from '../config/routes.config.ts';
import { writeLastRoute } from '../core/session/sessionStorage.ts';
import { createAuthInteraction } from '../core/security/authInteraction.ts';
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
    const selected = useAppSelector(selectSelectedSession);
    const confirmed = useAppSelector(selectSessionConfirmed);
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
    const [authInteraction] = useState(() => createAuthInteraction());
    const committedURL = useRef<string | null>(null);
    const latest = useRef({ prepare, navigate });
    useLayoutEffect(() => {
        latest.current = { prepare, navigate };
    }, [prepare, navigate]);

    // Guest navigation cannot release a selected session. Explicit account
    // commands change selection before committing their intended route.
    const resolveTarget = useCallback((next: string, teamId: string | null = null) => {
        const state = store.getState();
        return resolveRouteTarget(next, teamId, selectNavigation(state),
            Boolean(selectSelectedSession(state)), selectProfile(state)?.onboardingCompleted);
    }, [store]);

    const commitRoute = useCallback((next: string, { replace = false, teamId = null, restart = false }: RouteOptions = {}) => {
        const target = resolveTarget(next, teamId);
        if (target.page !== next) {
            replace = true;
            restart = false;
        }
        const current = selectNavigation(store.getState());
        if (restart || !sameRouteTarget(target, current)) {
            latest.current.prepare(target.page);
            store.dispatch(commitNavigation(target));
        }
        const pathname = pagePath(target.page, target.teamId);
        const identityEntry = !selectSelectedSession(store.getState()) &&
            (target.page === routePublic.signIn.id || target.page === routePublic.continueAccount.id);
        const path = authInteraction.path(pathname, identityEntry);
        const actual = location.pathname + location.search + location.hash;
        committedURL.current = path;
        if (actual !== path) {
            // Adding or repairing query metadata must not create a second
            // history entry or restart the admitted React visit.
            latest.current.navigate(path, { replace: replace || location.pathname === pathname });
        }
    }, [store, resolveTarget, authInteraction]);

    // A full document navigation cannot keep React mounted. Remember only a
    // durable route hint for the exact confirmed tab selection, not view data.
    useLayoutEffect(() => {
        if (confirmed && selected && protectedPages.includes(route.page)) {
            writeLastRoute(selected, pagePath(route.page, route.teamId));
        }
    }, [confirmed, selected, route.page, route.teamId]);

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
        // POP to a durable same-target entry does not restart the visit.
        // Transient proof screens retain their existing history handling.
        if ((navigationType !== 'POP' || pages[current.page]?.path) &&
            browserLocation.pathname === pagePath(current.page, current.teamId) &&
            browserLocation.pathname + browserLocation.search + browserLocation.hash === committedURL.current) return;
        const next = readRoute(browserLocation.pathname);
        onLocationChange.current?.(next.page ?? null, next.teamId);
    }, [store, browserLocation.key, browserLocation.pathname, browserLocation.search, browserLocation.hash, navigationType]);

    return { ...route, pageRef, teamIdRef, revisionRef, resolveTarget, commitRoute, onLocationChange };
}
