import { matchRoutes, generatePath } from 'react-router-dom';
import { isBoundedID } from '../core/http/contract.js';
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
export function pagePath(page, teamId = null) {
  const path = pages[page]?.path ?? '/';
  return path.includes(teamIdParameter)
    ? (validTeamId(teamId) ? generatePath(path, { teamId }) : routePrivate.workspaces.path)
    : path;
}
export function renderPath(page, teamId = null) {
  const path = routePath(page);
  return path.includes(teamIdParameter) ? pagePath(page, teamId) : path;
}
