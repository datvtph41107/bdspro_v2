import { matchRoutes, generatePath } from 'react-router-dom';
import { usernameIssue } from '../core/validation/identity.js';

const publicProfilePath = '/u/:username';

// Public entry does not load or initialize the authenticated route registry.
export const publicRoutes = [
  {
    id: 'public-profile',
    path: publicProfilePath,
    entry: 'src/views/account/PublicProfile/index.js',
    component: () => import('../views/account/PublicProfile/index.js'),
    validParams: ({username}) => typeof username === 'string' && username === username.trim() && usernameIssue(username) === null,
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
