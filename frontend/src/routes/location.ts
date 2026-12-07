import { matchRoutes, generatePath } from 'react-router-dom';
import { isBoundedID } from '../core/http/contract.ts';
import { pages, durableRoutes, aliases, routePath, routePrivate, routePublic } from '../config/routes.config.ts';
import { teamIdParameter, RouteAccess } from '../config/route.constants.ts';
const browserRoutes = [...durableRoutes, ...aliases];

export type RouteTarget = { page: string; teamId: string | null };
export type MatchedRoute = { page: string | null; teamId: string | null };

export function readRoute(pathname = location.pathname): MatchedRoute {
  const match = matchRoutes(browserRoutes, pathname)?.at(-1);
  if (!match) return { page: null, teamId: null };
  const teamId = match.params.teamId ?? null;
  if (teamId !== null && !isBoundedID(teamId)) return { page: null, teamId: null };
  return { page: match.route.id ?? null, teamId };
}
export const readPage = () => readRoute().page;
function resolvePath(path: string, teamId: string | null): string {
  if (!path.includes(teamIdParameter)) return path;
  return isBoundedID(teamId) ? generatePath(path, { teamId }) : routePrivate.workspaces.path;
}

export function pagePath(page: string, teamId: string | null = null): string {
  return resolvePath(pages[page]?.path ?? '/', teamId);
}

export function renderPath(page: string, teamId: string | null = null): string {
  return resolvePath(routePath(page), teamId);
}

// Normalize a destination before any draft, history or Redux state changes.
// Unknown pages fall back to Sign In; a missing/invalid team ID falls back
// to the workspace list. Non-team routes never retain a team parameter.
export function normalizeRouteTarget(page: string, teamId: string | null = null): RouteTarget {
    if (!Object.hasOwn(pages, page)) page = routePublic.signIn.id;
    if (!pages[page]?.path?.includes(teamIdParameter)) return { page, teamId: null };
    return isBoundedID(teamId)
        ? { page, teamId }
        : { page: routePrivate.workspaces.id, teamId: null };
}

// A navigation request is resolved before Redux, history, or feature state changes.
export function resolveRouteTarget(next: string, teamId: string | null, current: RouteTarget,
    hasSelection: boolean, onboardingCompleted: boolean | undefined): RouteTarget {
    const target = normalizeRouteTarget(next, teamId);
    const access = pages[target.page]?.access;
    if (access === RouteAccess.Guest && hasSelection) {
        // Reject the guest destination, not the current authenticated visit.
        // This includes in-memory security screens; their proofs stay scoped.
        if (pages[current.page]?.access === RouteAccess.Session) {
            return normalizeRouteTarget(current.page, current.teamId);
        }
        return normalizeRouteTarget(onboardingCompleted === false
            ? routePrivate.onboarding.id : routePrivate.account.id);
    }
    if (access === RouteAccess.Session && !hasSelection) {
        return normalizeRouteTarget(routePublic.continueAccount.id);
    }
    return target;
}

export function sameRouteTarget(a: RouteTarget, b: RouteTarget): boolean {
    return a.page === b.page && a.teamId === b.teamId;
}

// A private request may be retained while its visible screen is Loading.
export function visiblePage(page: string, sessionConfirmed: boolean): string {
    return pages[page]?.access === RouteAccess.Session && !sessionConfirmed
        ? routePublic.loading.id : page;
}
