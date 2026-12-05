import { useAppSelector, useAppStore } from '~/redux/hooks.ts';
import React, { useEffect } from 'react';
import { Outlet, useRoutes } from 'react-router-dom';

import { selectSelectedSession, selectSessionConfirmed } from '~/redux/slices/session.slice.ts';
import { selectNavigation, selectViewPage } from '~/redux/slices/navigation.slice.ts';
import { sameRecord } from '~/core/session/sessionStorage.ts';
import { useSessionActions } from '~/app/context.js';
import { pages, routeCollection } from './pages.js';
import { RouteAccess, RouteCollection } from '~/config/route.constants.js';
import { renderPath } from './location.js';

function RequireSession() {
    const confirmed = useAppSelector(selectSessionConfirmed);
    return confirmed ? <Outlet /> : null;
}

function RequireGuest({ children }) {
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

/**
 * @typedef {import('./route.types.ts').RouteBinding} RouteBinding
 */

// Compile each lazy collection once. Group by direct layout reference so
// navigation between workspace screens does not remount the workspace shell.
/** @param {readonly RouteBinding[]} bindings
 * @param {(typeof RouteCollection)[keyof typeof RouteCollection]} collection
 * @returns {import('react-router-dom').RouteObject[]}
 */
export function createRoutes(bindings, collection) {
    const expected = Object.values(pages).filter(route => routeCollection(route) === collection);
    const ids = new Set(bindings.map(({ route }) => route.id));
    if (ids.size !== bindings.length || expected.length !== ids.size ||
        expected.some(route => !ids.has(route.id))) throw new Error('invalid_route_group_bindings');

    const layouts = new Map();
    for (const { route, component: View, layout: Layout } of bindings) {
        const { id, renderPath: path } = route;
        if (pages[id] !== route || !View || !Layout)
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

/** @param {{routes: import('react-router-dom').RouteObject[]}} props */
export function RouteRenderer({ routes }) {
    const viewPage = useAppSelector(selectViewPage);
    const teamId = useAppSelector(state => selectNavigation(state).teamId);
    return useRoutes(routes, renderPath(viewPage, teamId));
}
