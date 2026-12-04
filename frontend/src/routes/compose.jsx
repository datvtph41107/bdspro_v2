import React, { useEffect } from 'react';
import { Outlet, useRoutes } from 'react-router-dom';

import { useNavigation, useSession, useSessionActions } from '~/app/context.js';
import { pages, routePath } from './pages.js';
import { renderPath } from './location.js';

function RequireSession({ children }) {
    const { selection, user } = useSession();
    return selection && user ? (children ?? <Outlet />) : null;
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

// Compile once per loaded route group. Route transitions do not rebuild
// the route objects or recreate their layout component identity.
export function createRouteGroup(group, bindings) {
    const ids = Object.keys(pages).filter(id => pages[id].layout === group);
    if (Object.keys(bindings).length !== ids.length || ids.some(id => !bindings[id])) {
        throw new Error('invalid_route_group_bindings');
    }

    const Layout = bindings[ids[0]].layout;
    // The binding map is the only visual-heading declaration; no inference
    // from access policy or feature name. Compile once with the route group.
    const headings = Object.freeze(Object.fromEntries(ids.map(id => [id, bindings[id].heading])));
    const children = ids.map(id => {
        const policy = pages[id];
        const { component: View, layout } = bindings[id];
        if (layout !== Layout || !View || (headings[id] !== null && typeof headings[id] !== 'function')) throw new Error('invalid_route_binding');

        let element = <View />;
        if (policy.access === 'guest') {
            element = <RequireGuest>{element}</RequireGuest>;
        } else if (policy.access === 'session' && group === 'auth') {
            element = <RequireSession>{element}</RequireSession>;
        }

        return { id, path: routePath(id), caseSensitive: true, element };
    });

    const routes = group === 'workspace'
        ? [{ element: <RequireSession />, children: [{ element: <Layout headings={headings} />, children }] }]
        : [{ element: <Layout headings={headings} />, children }];

    return function RouteGroup() {
        const { viewPage, teamId } = useNavigation();
        return useRoutes(routes, renderPath(viewPage, teamId));
    };
}
