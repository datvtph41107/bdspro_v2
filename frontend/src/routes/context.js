import { createContext, useContext, useMemo } from 'react';
import { useAppSelector } from '../redux/hooks.ts';
import { selectNavigation, selectViewPage } from '../redux/slices/navigation.slice.ts';

/** @typedef {ReturnType<typeof import('./useRouteNavigation.ts').useRouteNavigation>} RouteNavigation */
/** @typedef {Pick<RouteNavigation, 'pageRef' | 'teamIdRef' | 'revisionRef' | 'commitRoute'> & {navigate: RouteNavigation['commitRoute'], backToAccount: () => void}} NavigationActions */
/** @type {import('react').Context<NavigationActions | null>} */
export const NavigationContext = createContext(null);

// Command-only consumers need no route-state subscription.
export function useNavigationActions() {
    const actions = useContext(NavigationContext);
    if (!actions) throw new Error('Navigation provider missing');
    return actions;
}

// Redux owns the route snapshot; the context owns scoped commands only.
export function useNavigation() {
    const actions = useNavigationActions();
    const route = useAppSelector(selectNavigation);
    const viewPage = useAppSelector(selectViewPage);
    return useMemo(() => ({ ...actions, ...route, viewPage }), [actions, route, viewPage]);
}
