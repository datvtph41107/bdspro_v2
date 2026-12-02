// Canonical route registry: display metadata, layout, path and activity policy.
export const pages = Object.freeze({
  'login': { view: 'SignIn', layout: 'auth', compact: true, compactFrame: true, path: '/sign-in', },
  'mfa-login': { view: 'MFALogin', layout: 'auth', compact: true, },
  'continue': { view: 'ContinueAccount', layout: 'auth', compact: true, compactFrame: true, path: '/continue', },
  'onboarding': { view: 'Profile', layout: 'auth', activity: true, },
  'email-sent': { layout: 'auth', compact: true, },
  'reset-link': { view: 'ResetPassword', layout: 'auth', compact: true, },
  'reset-success': { layout: 'auth', compact: true, },
  'register': { view: 'SignUp', layout: 'auth', compact: true, path: '/sign-up', },
  'forgot': { view: 'ForgotPassword', layout: 'auth', compact: true, path: '/forgot-password', },
  'register-code': { view: 'RegistrationCode', layout: 'auth', },
  'register-link': { layout: 'auth', },
  'register-verified': { layout: 'auth', },
  'google-link': { view: 'GoogleConnection', stepUp: true, layout: 'workspace', activity: true, },
  'account': { view: 'AccountSettings', layout: 'workspace', activity: true, path: '/account', },
  'profile': { view: 'Profile', layout: 'workspace', activity: true, path: '/account/profile', },
  'workspaces': { view: 'TeamList', layout: 'workspace', activity: true, path: '/workspaces', feature: 'teams' },
  'team-create': { view: 'CreateTeam', layout: 'workspace', activity: true, path: '/workspaces/create', feature: 'teams', chrome: 'full' },
  'team-profile': { view: 'TeamProfile', layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/profile', feature: 'teams', chrome: 'team' },
  'team-members': { view: 'TeamMembers', layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/members', feature: 'teams', chrome: 'team' },
  'team-access': { view: 'TeamAccess', layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/access', feature: 'teams', chrome: 'team' },
  'team-leave': { view: 'LeaveTeam', layout: 'workspace', activity: true, path: '/workspaces/:teamId/leave', feature: 'teams', chrome: 'full' },
  'personal-workspace': { view: 'PersonalWorkspace', layout: 'workspace', activity: true, path: '/workspaces/personal' },
  'delete-account': { view: 'DeleteAccount', stepUp: true, layout: 'workspace', activity: true, },
  'sessions': { view: 'ActiveSessions', layout: 'workspace', activity: true, path: '/account/sessions', },
  'authorized-apps': { view: 'AuthorizedApps', layout: 'workspace', activity: true, path: '/account/authorized-apps', },
  'notifications': { view: 'Notifications', layout: 'workspace', activity: true, path: '/account/notifications', },
  'mfa-settings': { view: 'MFASettings', layout: 'workspace', activity: true, path: '/account/security', },
  'mfa-enrollment': { view: 'MFAEnrollment', layout: 'workspace', activity: true, },
  'mfa-regenerate': { view: 'MFAManagement', layout: 'workspace', activity: true, },
  'mfa-disable': { view: 'MFAManagement', layout: 'workspace', activity: true, },
  'unlink-google': { view: 'GoogleConnection', stepUp: true, layout: 'workspace', activity: true, },
  'google-linked': { layout: 'auth', },
  'google-unlinked': { layout: 'auth', },
  'change-email-mailbox': { view: 'ChangeEmail', layout: 'workspace', activity: true, },
  'change-email-mailbox-sent': { layout: 'workspace', activity: true, },
  'change-email-authorize': { view: 'ChangeEmail', layout: 'auth', },
  'change-email': { view: 'ChangeEmail', stepUp: true, layout: 'workspace', activity: true, },
  'change-email-sent': { layout: 'workspace', activity: true, },
  'change-email-sent-mailbox': { layout: 'auth', copyFrom: 'change-email-sent', },
  'change-email-verify': { view: 'ChangeEmail', layout: 'auth', },
  'email-changed': { layout: 'auth', },
  'change-password': { view: 'ChangePassword', stepUp: true, layout: 'workspace', activity: true, },
  'password-changed': { layout: 'auth', },
  'loading': { layout: 'auth', compactFrame: true, },
});
export const simplePages = Object.keys(pages).filter(id=>pages[id].compact);
export const workspacePages = Object.keys(pages).filter(id=>pages[id].layout==='workspace');
export const activityPages = Object.keys(pages).filter(id=>pages[id].activity);
export const pagePaths = Object.freeze(Object.fromEntries(Object.entries(pages).filter(([,page])=>page.path).map(([id,page])=>[id,page.path])));
export const protectedPages = workspacePages.filter(id=>Boolean(pages[id].path));
export function canRenderWorkspace(page, selection, user) {
  return Boolean(selection && user && pages[page]?.layout==='workspace');
}
export function isActivityPage(page) { return pages[page]?.activity === true; }

// Shared by the runtime loader and local artifact inventory.
export function routeFeatureNames(page) {
  const meta=pages[page];
  if(!meta)return [];
  const shell = meta.layout==='workspace' ? ['WorkspaceRuntime','WorkspaceLayout'] : ['AuthRuntime','AuthLayout'];
  return [...new Set([...shell,meta.view,
    meta.feature==='teams'?'TeamRoutes':null,meta.stepUp?'StepUpFields':null].filter(Boolean))];
}
