import React, { useEffect } from 'react';
import { Outlet, useRoutes } from 'react-router-dom';

import { useSelector, useStore } from 'react-redux';
import { selectSelectedSession, selectProfile } from '~/redux/slices/session.slice.js';
import { selectNavigation } from '~/redux/slices/navigation.slice.js';
import { sameRecord } from '~/core/session/session-store.js';
import { useNavigation } from '~/routes/context.js';
import { useSessionActions } from '~/app/context.js';
import { pages, routePath, routeCollection } from './pages.js';
import { RouteAccess, RouteCollection } from '~/config/route.constants.js';
import { renderPath } from './location.js';

function RequireSession() {
    const selection = useSelector(selectSelectedSession);
    const user = useSelector(state => selectProfile(state)?.user ?? null);
    return selection && user ? <Outlet /> : null;
}

function RequireGuest({ children }) {
    const store = useStore();
    const selection = useSelector(selectSelectedSession);
    const { choose } = useSessionActions();
    const { page, revision } = useNavigation();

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

/**
 * @typedef {{id: string, path: string, component: import('react').ElementType,
 * layout: import('react').ElementType}} RouteBinding
 */

// Compile each lazy collection once. Group by direct layout reference so
// navigation between workspace screens does not remount the workspace shell.
export function createRoutes(bindings, collection) {
    const expected = Object.values(pages).filter(route => routeCollection(route) === collection);
    const ids = new Set(bindings.map(route => route.id));
    if (ids.size !== bindings.length || expected.length !== ids.size ||
        expected.some(route => !ids.has(route.id))) throw new Error('invalid_route_group_bindings');

    const layouts = new Map();
    for (const { id, path, component: View, layout: Layout } of bindings) {
        const route = pages[id];
        if (!route || path !== routePath(id) || !View || !Layout)
            throw new Error('invalid_route_binding');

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

export function RouteRenderer({ routes }) {
    const { viewPage, teamId } = useNavigation();
    return useRoutes(routes, renderPath(viewPage, teamId));
}
