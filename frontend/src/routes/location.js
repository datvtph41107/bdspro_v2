import { matchRoutes, generatePath } from 'react-router-dom';
import { isBoundedID } from '../core/http/contract.ts';
import { pages, durableRoutes, aliases, routePath, routePrivate, routePublic } from '../config/routes.config.js';
import { teamIdParameter, RouteAccess } from '../config/route.constants.js';
const browserRoutes = [...durableRoutes, ...aliases];

export function readRoute(pathname = location.pathname) {
  const match = matchRoutes(browserRoutes, pathname)?.at(-1);
  if (!match) return { page: null, teamId: null };
  const teamId = match.params.teamId ?? null;
  if (teamId !== null && !isBoundedID(teamId)) return { page: null, teamId: null };
  return { page: match.route.id, teamId };
}
export const readPage = () => readRoute().page;
function resolvePath(path, teamId) {
  if (!path.includes(teamIdParameter)) return path;
  return isBoundedID(teamId) ? generatePath(path, { teamId }) : routePrivate.workspaces.path;
}

export function pagePath(page, teamId = null) {
  return resolvePath(pages[page]?.path ?? '/', teamId);
}

export function renderPath(page, teamId = null) {
  return resolvePath(routePath(page), teamId);
}

// Normalize a destination before any draft, history or Redux state changes.
// Unknown pages fall back to Sign In; a missing/invalid team ID falls back
// to the workspace list. Non-team routes never retain a team parameter.
/** @param {string} page @param {string | null} [teamId] */
export function normalizeRouteTarget(page, teamId = null) {
    if (!Object.hasOwn(pages, page)) page = routePublic.signIn.id;
    if (!pages[page]?.path?.includes(teamIdParameter)) return { page, teamId: null };
    return isBoundedID(teamId)
        ? { page, teamId }
        : { page: routePrivate.workspaces.id, teamId: null };
}

// A private request may be retained while its visible screen is Loading.
/** @param {string} page @param {boolean} sessionConfirmed */
export function visiblePage(page, sessionConfirmed) {
    return pages[page]?.access === RouteAccess.Session && !sessionConfirmed
        ? routePublic.loading.id : page;
}
