import { routePublic, routePrivate, transientRoutePath } from '../config/routes.config.js';
import { RouteGroup, RouteAccess, RouteCollection } from '../config/route.constants.js';

// Navigation and matching are derived from config, never from React views.
export const pages = Object.freeze(Object.fromEntries(
    [...Object.values(routePublic), ...Object.values(routePrivate)].map(route => [route.id, route]),
));

export const workspacePages = Object.keys(pages).filter(id=>pages[id].layout===RouteGroup.Workspace);
export const activityPages = Object.keys(pages).filter(id=>pages[id].activity);
export const pagePaths = Object.freeze(Object.fromEntries(Object.entries(pages).filter(([,page])=>page.path).map(([id,page])=>[id,page.path])));
export const protectedPages = workspacePages.filter(id=>Boolean(pages[id].path));
export function canRenderWorkspace(page, selection, user) {
  return Boolean(selection && user && pages[page]?.layout===RouteGroup.Workspace);
}
export function isActivityPage(page) { return pages[page]?.activity === true; }
export function preservesProofOnSessionChange(page) { return pages[page]?.preserveProofOnSessionChange === true; }
export function inspectsCandidates(page) { return pages[page]?.inspectCandidates === true; }

// Browser paths are resumable; flow paths exist only in the in-memory render location.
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

// Existing source-check compatibility; canonical presentation definition lives in AuthLayout.
export { compactPageIds as simplePages } from '../layouts/AuthLayout/presentation.js';
