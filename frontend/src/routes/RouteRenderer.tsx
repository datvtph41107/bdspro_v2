import { useAppSelector, useAppStore } from '~/redux/hooks.ts';
import { useEffect } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { Outlet, useRoutes } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';
import type { RouteBinding } from './route.types.ts';

import { selectSelectedSession, selectSessionConfirmed } from '~/redux/slices/session.slice.ts';
import { selectNavigation, selectViewPage } from '~/redux/slices/navigation.slice.ts';
import { sameRecord } from '~/core/session/sessionStorage.ts';
import { useSessionActions } from '~/app/context.js';
import { pages, routeCollection } from '~/config/routes.config.ts';
import { RouteAccess, RouteCollection } from '~/config/route.constants.ts';
import type { RouteCollectionValue } from '~/config/route.constants.ts';
import { renderPath } from './location.ts';

function RequireSession() {
    const confirmed = useAppSelector(selectSessionConfirmed);
    return confirmed ? <Outlet /> : null;
}

function RequireGuest({ children }: { children: ReactNode }) {
    const store = useAppStore();
    const selection = useAppSelector(selectSelectedSession);
    const { choose } = useSessionActions();
    const { page, revision } = useAppSelector(selectNavigation);

    // Release selection, not the remembered account's cookie. A passive
    // effect from an earlier guest screen must not release a newer selection.
    useEffect(() => {
        if (!selection) return;
        const state = store.getState();
        const current = selectNavigation(state);
        if (current.page !== page || current.revision !== revision ||
            pages[current.page]?.access !== RouteAccess.Guest ||
            !sameRecord(selection, selectSelectedSession(state))) return;
        choose(null, page);
    }, [store, selection, page, revision, choose]);

    return selection ? null : children;
}

// Compile native route objects once per lazy collection; shared layouts
// retain their shell across navigation. Resolve IDs/access from config paths.
export function createRoutes(
    bindings: readonly RouteBinding[],
    collection: RouteCollectionValue,
): RouteObject[] {
    const expected = Object.values(pages).filter(route => routeCollection(route) === collection);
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
        children,
    }));
    return collection === RouteCollection.Private
        ? [{ element: <RequireSession />, children: routes }]
        : routes;
}

export function RouteRenderer({ routes }: { routes: RouteObject[] }) {
    const viewPage = useAppSelector(selectViewPage);
    const teamId = useAppSelector(state => selectNavigation(state).teamId);
    return useRoutes(routes, renderPath(viewPage, teamId));
}
