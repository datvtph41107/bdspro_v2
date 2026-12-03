import React, { useEffect } from 'react';
import { Outlet, useRoutes } from 'react-router-dom';
import { authRoutes, workspaceRoutes, routePath } from './pages.js';
import { renderPath } from './location.js';
import { AuthShell, WorkspaceShell, screenFeature } from './load.js';
import { useNavigation, useSession } from '../app/context.js';

function RequireSession({ children }) {
  const { selection, user } = useSession();
  return selection && user ? (children ?? <Outlet/>) : null;
}
function RequireGuest({ children }) {
  const { selection, choose } = useSession();
  const { page } = useNavigation();
  // Multi-account entry explicitly relinquishes the selected session, not its cookie.
  useEffect(() => { if (selection) choose(null, page); }, [selection, page]);
  return selection ? null : children;
}
function leaf([id, route]) {
  const Screen = screenFeature(route).Component;
  let element = <Screen/>;
  if (route.access === 'guest') element = <RequireGuest>{element}</RequireGuest>;
  if (route.access === 'session' && route.layout === 'auth') element = <RequireSession>{element}</RequireSession>;
  return { id, path: routePath(id), caseSensitive: true, element };
}
const Auth = AuthShell.Component, Workspace = WorkspaceShell.Component;
const routes = [
  { element: <Auth/>, children: authRoutes.map(leaf) },
  { element: <RequireSession/>, children: [
    { element: <Workspace/>, children: workspaceRoutes.map(leaf) },
  ] },
];

export default function AppRoutes() {
  const { viewPage, teamId } = useNavigation();
  // Durable pages match their browser path. Transient screens share "/" in
  // browser history and are matched only against an in-memory location.
  return useRoutes(routes, renderPath(viewPage, teamId));
}
