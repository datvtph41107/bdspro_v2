import { authPages } from './auth.policy.js';
import { workspacePages as workspaceDeclarations, AccountRoute, AuthorizedAppsRoute } from './workspace.policy.js';
import { RouteGroup } from './constants.js';
export { SignInTimeoutRoute, SignInRoute, MFALoginRoute, ContinueAccountRoute, OnboardingRoute, RecoverySentRoute, ResetPasswordRoute, ResetSuccessRoute, SignUpRoute, ForgotPasswordRoute, RegistrationCodeRoute, RegistrationLinkRoute, RegistrationVerifiedRoute, GoogleLinkedRoute, GoogleUnlinkedRoute, EmailChangeAuthorizeRoute, EmailChangeSentMailboxRoute, EmailChangeVerifyRoute, EmailChangedRoute, PasswordChangedRoute, LoadingRoute } from './auth.policy.js';
// Explicit re-exports avoid colliding with the derived workspacePages IDs.
export { GoogleLinkRoute, AccountRoute, ProfileRoute, WorkspacesRoute, CreateTeamRoute, TeamProfileRoute, TeamMembersRoute, TeamAccessRoute, LeaveTeamRoute, PersonalWorkspaceRoute, DeleteAccountRoute, ActiveSessionsRoute, AuthorizedAppsRoute, NotificationsRoute, MFASettingsRoute, MFAEnrollmentRoute, MFARegenerateRoute, MFADisableRoute, GoogleUnlinkRoute, ChangeEmailMailboxRoute, ChangeEmailMailboxSentRoute, ChangeEmailRoute, ChangeEmailSentRoute, ChangePasswordRoute } from './workspace.policy.js';

// Canonical route policies only; importing this registry never loads React views.
// Component bindings are owned by the lazy auth/workspace route groups.
export const pages = Object.freeze(Object.fromEntries([
  ...Object.entries(authPages).map(([id, route]) => [id, Object.freeze({ ...route, layout: RouteGroup.Auth })]),
  ...Object.entries(workspaceDeclarations).map(([id, route]) => [id, Object.freeze({ ...route, layout: RouteGroup.Workspace, ...(route.navSection === true ? { navSection: route.id } : {}) })]),
]));

export const simplePages = Object.keys(pages).filter(id=>pages[id].compact);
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
  { id: AccountRoute.id, path: '/account/data', caseSensitive: true },
  { id: AuthorizedAppsRoute.id, path: '/account/sign-in-methods', caseSensitive: true },
]);
export const routePath = id => pages[id]?.path ?? '/_flow/' + id;
