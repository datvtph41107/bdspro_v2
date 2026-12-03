import { matchRoutes, generatePath } from 'react-router-dom';

const publicProfilePath = '/u/:username';

// Public entry does not load or initialize the authenticated route registry.
export const publicRoutes = [
  {
    id: 'public-profile',
    path: publicProfilePath,
    entry: 'src/views/account/PublicProfile/index.js',
    component: () => import('../views/account/PublicProfile/index.js'),
    validParams: ({username}) => typeof username === 'string' && /^[a-z0-9][a-z0-9_]{2,31}$/i.test(username),
  },
];

export function matchPublicRoute(pathname) {
  const match = matchRoutes(publicRoutes, pathname)?.at(-1);
  if (!match || (match.route.validParams && !match.route.validParams(match.params))) return null;
  return { route: match.route, params: match.params };
}

export function publicProfileHref(username) {
  return generatePath(publicProfilePath, {username: encodeURIComponent(username)});
}
