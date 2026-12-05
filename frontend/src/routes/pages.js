import { routePublic, routePrivate, transientRoutePath } from '../config/routes.config.js';
import { RouteGroup, RouteAccess, RouteCollection, teamIdParameter } from '../config/route.constants.js';
import { isBoundedID } from '../core/http/contract.ts';

// Navigation and matching are derived from config, never from React views.
/** @type {Readonly<Record<string, import('../config/routes.config.js').RouteDefinition>>} */
export const pages = Object.freeze(Object.assign(Object.create(null), Object.fromEntries(
    [...Object.values(routePublic), ...Object.values(routePrivate)].map(route => [route.id, route]),
)));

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

export const workspacePages = Object.keys(pages).filter(id=>pages[id].layout===RouteGroup.Workspace);
export const activityPages = Object.values(routePrivate).map(route => route.id);
export const pagePaths = Object.freeze(Object.fromEntries(Object.entries(pages).filter(([,page])=>page.path).map(([id,page])=>[id,page.path])));
export const protectedPages = workspacePages.filter(id=>Boolean(pages[id].path));
export function canRenderWorkspace(page, selection, user) {
  return Boolean(selection && user && pages[page]?.layout===RouteGroup.Workspace);
}
export function isActivityPage(page) { return pages[page]?.access === RouteAccess.Session; }

// Browser paths are resumable; temporary verification screens exist only in the render location.
export const durableRoutes = Object.entries(pages).filter(([,route]) => route.path)
  .map(([id,route]) => ({ id, path: route.path, caseSensitive: true }));
export const aliases = Object.freeze([
  { id: routePrivate.account.id, path: '/account/data', caseSensitive: true },
  { id: routePrivate.authorizedApps.id, path: '/account/sign-in-methods', caseSensitive: true },
]);
export const routePath = id => pages[id]?.renderPath ?? transientRoutePath(id);

export function routeCollection(route) {
  return route?.access === RouteAccess.Session ? RouteCollection.Private : RouteCollection.Public;
}

