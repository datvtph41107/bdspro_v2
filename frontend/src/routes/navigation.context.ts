import { createContext, useContext, useMemo } from 'react';
import { useAppSelector } from '../redux/hooks.ts';
import { selectNavigation, selectViewPage } from '../redux/slices/navigation.slice.ts';

import type { useRouteNavigation } from './useRouteNavigation.ts';

type RouteNavigation = ReturnType<typeof useRouteNavigation>;
export type NavigationActions = Pick<RouteNavigation, 'pageRef' | 'teamIdRef' | 'workspaceIdRef' | 'revisionRef' | 'commitRoute'> & {
    navigate: RouteNavigation['commitRoute'];
    backToAccount: () => void;
};

export const NavigationContext = createContext<NavigationActions | null>(null);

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
