import { matchRoutes, generatePath } from 'react-router-dom';
import { usernameIssue } from '../core/validation/identity.js';

import { publicProfileRoute } from '../config/routes.config.js';

// Public entry does not load or initialize the authenticated route registry.
export const publicEntries = [
  {
    ...publicProfileRoute,
    entry: 'src/views/account/PublicProfile/index.js',
    component: () => import('../views/account/PublicProfile/index.js'),
    validParams: ({username}) => typeof username === 'string' && username === username.trim() && usernameIssue(username) === null,
  },
];

export function matchPublicRoute(pathname) {
  const match = matchRoutes(publicEntries, pathname)?.at(-1);
  if (!match || (match.route.validParams && !match.route.validParams(match.params))) return null;
  return { route: match.route, params: match.params };
}

export function publicProfileHref(username) {
  return generatePath(publicProfileRoute.path, {username: encodeURIComponent(username)});
}
