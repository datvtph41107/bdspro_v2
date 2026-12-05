import { matchRoutes, generatePath } from 'react-router-dom';
import { isBoundedID } from '../core/http/contract.ts';
import { pages, durableRoutes, aliases, routePath } from './pages.js';
import { routePrivate } from '../config/routes.config.js';
import { teamIdParameter } from '../config/route.constants.js';
export { protectedPages } from './pages.js';
export const validTeamId = isBoundedID;
const browserRoutes = [...durableRoutes, ...aliases];

export function readRoute(pathname = location.pathname) {
  const match = matchRoutes(browserRoutes, pathname)?.at(-1);
  if (!match) return { page: null, teamId: null };
  const teamId = match.params.teamId ?? null;
  if (teamId !== null && !validTeamId(teamId)) return { page: null, teamId: null };
  return { page: match.route.id, teamId };
}
export const readPage = () => readRoute().page;
function resolvePath(path, teamId) {
  if (!path.includes(teamIdParameter)) return path;
  return validTeamId(teamId) ? generatePath(path, { teamId }) : routePrivate.workspaces.path;
}

export function pagePath(page, teamId = null) {
  return resolvePath(pages[page]?.path ?? '/', teamId);
}

export function renderPath(page, teamId = null) {
  return resolvePath(routePath(page), teamId);
}
