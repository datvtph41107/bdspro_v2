import { matchPath } from 'react-router-dom';

// Public entry does not load or initialize the authenticated route registry.
export const publicRoutes = [
  {
    id: 'public-profile',
    path: '/u/:username',
    entry: 'src/views/account/PublicProfile/index.js',
    component: () => import('../views/account/PublicProfile/index.js'),
  },
];

export function matchPublicRoute(pathname) {
  const route = publicRoutes[0];
  const match = matchPath({ path: route.path, end: true, caseSensitive: false }, pathname);
  const username = match?.params.username;
  return username && /^[a-z0-9][a-z0-9_]{2,31}$/i.test(username) ? { route, username } : null;
}
