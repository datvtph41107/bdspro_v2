import React, { useEffect } from 'react';
import { Outlet, useRoutes } from 'react-router-dom';

import { useNavigation, useSession, useSessionActions } from '~/app/context.js';
import { pages, routePath, routeCollection } from './pages.js';
import { RouteAccess, RouteCollection } from '~/config/route.constants.js';
import { renderPath } from './location.js';

function RequireSession() {
    const { selection, user } = useSession();
    return selection && user ? <Outlet /> : null;
}

function RequireGuest({ children }) {
    const { selection } = useSession();
    const { choose } = useSessionActions();
    const { page } = useNavigation();

    // Release selection, not the remembered account's cookie.
    useEffect(() => {
        if (selection) choose(null, page);
    }, [selection, page]);

    return selection ? null : children;
}

/**
 * @typedef {{id: string, path: string, component: import('react').ElementType,
 * layout: import('react').ElementType, heading: import('react').ElementType | null}} RouteBinding
 */

// Compile each lazy collection once. Group by direct layout reference so
// navigation between workspace screens does not remount the workspace shell.
export function createRoutes(bindings, collection) {
    const expected = Object.values(pages).filter(route => routeCollection(route) === collection);
    const ids = new Set(bindings.map(route => route.id));
    if (ids.size !== bindings.length || expected.length !== ids.size ||
        expected.some(route => !ids.has(route.id))) throw new Error('invalid_route_group_bindings');

    const layouts = new Map();
    for (const { id, path, component: View, layout: Layout, heading } of bindings) {
        const policy = pages[id];
        if (!policy || path !== routePath(id) || !View || !Layout || (heading !== null && typeof heading !== 'function'))
            throw new Error('invalid_route_binding');

        let group = layouts.get(Layout);
        if (!group) {
            group = { headings: {}, children: [] };
            layouts.set(Layout, group);
        }
        group.headings[id] = heading;
        let element = <View />;
        if (policy.access === RouteAccess.Guest) element = <RequireGuest>{element}</RequireGuest>;
        group.children.push({ id, path, caseSensitive: true, element });
    }

    const routes = [...layouts].map(([Layout, { headings, children }]) => ({
        element: <Layout headings={Object.freeze(headings)} />,
        children,
    }));
    return collection === RouteCollection.Private
        ? [{ element: <RequireSession />, children: routes }]
        : routes;
}

export function RouteRenderer({ routes }) {
    const { viewPage, teamId } = useNavigation();
    return useRoutes(routes, renderPath(viewPage, teamId));
}
