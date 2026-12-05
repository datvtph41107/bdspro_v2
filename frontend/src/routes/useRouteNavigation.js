import { useAppSelector, useAppStore } from '../redux/hooks.ts';
import { useCallback, useRef, useMemo, useLayoutEffect } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { commitNavigation, selectNavigation } from '../redux/slices/navigation.slice.ts';
import { readRoute, pagePath, validTeamId } from './location.js';
import { teamIdParameter } from '../config/route.constants.js';
import { pages } from './pages.js';
import { routePublic, routePrivate } from '../config/routes.config.js';

// React Router owns browser history. Redux owns the internal screen and
// revision, including temporary screens that share one browser URL.
/** @typedef {{replace?: boolean, teamId?: string | null, restart?: boolean}} RouteOptions */
/** @param {(page: string) => void} prepare */
export function useRouteNavigation(prepare) {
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
    const onBack = useRef(/** @type {((page: string | null, teamId: string | null) => void) | null} */ (null));
    const seenLocation = useRef(browserLocation.key);
    const latest = useRef({ prepare, navigate });
    latest.current = { prepare, navigate };

    const commitRoute = useCallback(/** @param {string} next @param {RouteOptions} [options] */ (next, { replace = false, teamId = null, restart = false } = {}) => {
        if (!Object.hasOwn(pages, next)) next = routePublic.signIn.id;
        if (pages[next].path?.includes(teamIdParameter)) {
            if (!validTeamId(teamId)) {
                next = routePrivate.workspaces.id;
                teamId = null;
            }
        } else teamId = null;

        const current = selectNavigation(store.getState());
        if (restart || next !== current.page || teamId !== current.teamId) {
            latest.current.prepare(next);
            store.dispatch(commitNavigation({ page: next, teamId }));
        }
        const path = pagePath(next, teamId);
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
    }, [browserLocation.key, navigationType]);

    return { ...route, pageRef, teamIdRef, revisionRef, commitRoute, onBack };
}
