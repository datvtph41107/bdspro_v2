import { useAppSelector } from '~/redux/hooks.ts';
import type { ComponentType, ReactNode } from 'react';
import { Outlet, useRoutes } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';
import type { RouteBinding } from './route.types.ts';

import { selectSelectedSession, selectSessionConfirmed } from '~/redux/slices/session.slice.ts';
import { selectNavigation, selectViewPage } from '~/redux/slices/navigation.slice.ts';
import PageVisitBoundary from '~/app/PageVisitBoundary.tsx';
import { pages, routeCollection, routePublic } from '~/config/routes.config.ts';
import { RouteAccess, RouteCollection } from '~/config/route.constants.ts';
import type { RouteCollectionValue } from '~/config/route.constants.ts';
import { renderPath } from './location.ts';

function RequireSession() {
    const confirmed = useAppSelector(selectSessionConfirmed);
    return confirmed ? <Outlet /> : null;
}

function RequireGuest({ children }: { children: ReactNode }) {
    const selection = useAppSelector(selectSelectedSession);
    return selection ? null : children;
}

// Compile native route objects once per lazy collection; shared layouts
// retain their shell across navigation. Resolve IDs/access from config paths.
export function createRoutes(
    bindings: readonly RouteBinding[],
    collection: RouteCollectionValue,
): RouteObject[] {
    const expected = Object.values(pages).filter(route =>
        route.id !== routePublic.loading.id && routeCollection(route) === collection);
    // Loading is rendered by AppRoutes before route matching.
    const definitions = new Map(expected.map(route => [route.renderPath, route]));
    const paths = new Set(bindings.map(binding => binding.path));
    if (definitions.size !== expected.length || paths.size !== bindings.length ||
        definitions.size !== paths.size || [...paths].some(path => !definitions.has(path))) {
        throw new Error('invalid_route_group_bindings');
    }

    const layouts = new Map<ComponentType, RouteObject[]>();
    for (const { path, component: View, layout: Layout } of bindings) {
        const route = definitions.get(path);
        if (!route || !View || !Layout) throw new Error('invalid_route_binding');
        const { id } = route;

        let group = layouts.get(Layout);
        if (!group) {
            group = [];
            layouts.set(Layout, group);
        }
        let element = <View />;
        if (route.access === RouteAccess.Guest) element = <RequireGuest>{element}</RequireGuest>;
        group.push({ id, path, caseSensitive: true, element });
    }

    const routes = [...layouts].map(([Layout, children]) => ({
        element: <Layout />,
        children: [{
            element: <PageVisitBoundary><Outlet /></PageVisitBoundary>,
            children,
        }],
    }));
    return collection === RouteCollection.Private
        ? [{ element: <RequireSession />, children: routes }]
        : routes;
}

export function RouteRenderer({ routes }: { routes: RouteObject[] }) {
    const viewPage = useAppSelector(selectViewPage);
    const teamId = useAppSelector(state => selectNavigation(state).teamId);
    const workspaceId = useAppSelector(state => selectNavigation(state).workspaceId);
    return useRoutes(routes, renderPath(viewPage, teamId, workspaceId));
}
