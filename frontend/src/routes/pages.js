// Canonical route registry: display metadata, layout, path and activity policy.
export const pages = Object.freeze({
  'login': { layout: 'auth', compact: true, path: '/sign-in', },
  'mfa-login': { layout: 'auth', compact: true, },
  'continue': { layout: 'auth', compact: true, path: '/continue', },
  'onboarding': { layout: 'auth', activity: true, },
  'email-sent': { layout: 'auth', compact: true, },
  'reset-link': { layout: 'auth', compact: true, },
  'reset-success': { layout: 'auth', compact: true, },
  'register': { layout: 'auth', compact: true, path: '/sign-up', },
  'forgot': { layout: 'auth', compact: true, path: '/forgot-password', },
  'register-code': { layout: 'auth', },
  'register-link': { layout: 'auth', },
  'register-verified': { layout: 'auth', },
  'google-link': { layout: 'workspace', activity: true, },
  'account': { layout: 'workspace', activity: true, path: '/account', },
  'profile': { layout: 'workspace', activity: true, path: '/account/profile', },
  'workspaces': { layout: 'workspace', activity: true, path: '/workspaces', feature: 'teams' },
  'team-create': { layout: 'workspace', activity: true, path: '/workspaces/create', feature: 'teams', chrome: 'full' },
  'team-profile': { layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/profile', feature: 'teams', chrome: 'team' },
  'team-members': { layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/members', feature: 'teams', chrome: 'team' },
  'team-access': { layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/access', feature: 'teams', chrome: 'team' },
  'team-leave': { layout: 'workspace', activity: true, path: '/workspaces/:teamId/leave', feature: 'teams', chrome: 'full' },
  'personal-workspace': { layout: 'workspace', activity: true, path: '/workspaces/personal' },
  'delete-account': { layout: 'workspace', activity: true, },
  'sessions': { layout: 'workspace', activity: true, path: '/account/sessions', },
  'authorized-apps': { layout: 'workspace', activity: true, path: '/account/authorized-apps', },
  'notifications': { layout: 'workspace', activity: true, path: '/account/notifications', },
  'mfa-settings': { layout: 'workspace', activity: true, path: '/account/security', },
  'mfa-enrollment': { layout: 'workspace', activity: true, },
  'mfa-regenerate': { layout: 'workspace', activity: true, },
  'mfa-disable': { layout: 'workspace', activity: true, },
  'unlink-google': { layout: 'workspace', activity: true, },
  'google-linked': { layout: 'auth', },
  'google-unlinked': { layout: 'auth', },
  'change-email-mailbox': { layout: 'workspace', activity: true, },
  'change-email-mailbox-sent': { layout: 'workspace', activity: true, },
  'change-email-authorize': { layout: 'auth', },
  'change-email': { layout: 'workspace', activity: true, },
  'change-email-sent': { layout: 'workspace', activity: true, },
  'change-email-verify': { layout: 'auth', },
  'email-changed': { layout: 'auth', },
  'change-password': { layout: 'workspace', activity: true, },
  'password-changed': { layout: 'auth', },
  'loading': { layout: 'auth', },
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
