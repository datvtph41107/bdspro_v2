import { routeHeadings as routeCopy } from '../core/i18n/store.js';
// Canonical route registry: display metadata, layout, path and activity policy.
export const pages = Object.freeze({
  'login': { heading: routeCopy['login'], layout: 'auth', compact: true, path: '/sign-in', },
  'mfa-login': { heading: routeCopy['mfa-login'], layout: 'auth', compact: true, },
  'continue': { heading: routeCopy['continue'], layout: 'auth', compact: true, path: '/continue', },
  'onboarding': { heading: routeCopy['onboarding'], layout: 'auth', activity: true, },
  'email-sent': { heading: routeCopy['email-sent'], layout: 'auth', compact: true, },
  'reset-link': { heading: routeCopy['reset-link'], layout: 'auth', compact: true, },
  'reset-success': { heading: routeCopy['reset-success'], layout: 'auth', compact: true, },
  'register': { heading: routeCopy['register'], layout: 'auth', compact: true, path: '/sign-up', },
  'forgot': { heading: routeCopy['forgot'], layout: 'auth', compact: true, path: '/forgot-password', },
  'register-code': { heading: routeCopy['register-code'], layout: 'auth', },
  'register-link': { heading: routeCopy['register-link'], layout: 'auth', },
  'register-verified': { heading: routeCopy['register-verified'], layout: 'auth', },
  'google-link': { heading: routeCopy['google-link'], layout: 'workspace', activity: true, },
  'account': { heading: routeCopy['account'], layout: 'workspace', activity: true, path: '/account', },
  'profile': { heading: routeCopy['profile'], layout: 'workspace', activity: true, path: '/account/profile', },
  'workspaces': { heading: routeCopy['workspaces'], layout: 'workspace', activity: true, path: '/workspaces', feature: 'teams' },
  'team-create': { heading: routeCopy['team-create'], layout: 'workspace', activity: true, path: '/workspaces/create', feature: 'teams', chrome: 'full' },
  'team-profile': { heading: routeCopy['team-profile'], layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/profile', feature: 'teams', chrome: 'team' },
  'team-members': { heading: routeCopy['team-members'], layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/members', feature: 'teams', chrome: 'team' },
  'team-access': { heading: routeCopy['team-access'], layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/access', feature: 'teams', chrome: 'team' },
  'team-leave': { heading: routeCopy['team-leave'], layout: 'workspace', activity: true, path: '/workspaces/:teamId/leave', feature: 'teams', chrome: 'full' },
  'personal-workspace': { heading: routeCopy['personal-workspace'], layout: 'workspace', activity: true, path: '/workspaces/personal' },
  'delete-account': { heading: routeCopy['delete-account'], layout: 'workspace', activity: true, },
  'sessions': { heading: routeCopy['sessions'], layout: 'workspace', activity: true, path: '/account/sessions', },
  'authorized-apps': { heading: routeCopy['authorized-apps'], layout: 'workspace', activity: true, path: '/account/authorized-apps', },
  'notifications': { heading: routeCopy['notifications'], layout: 'workspace', activity: true, path: '/account/notifications', },
  'mfa-settings': { heading: routeCopy['mfa-settings'], layout: 'workspace', activity: true, path: '/account/security', },
  'mfa-enrollment': { heading: routeCopy['mfa-enrollment'], layout: 'workspace', activity: true, },
  'mfa-regenerate': { heading: routeCopy['mfa-regenerate'], layout: 'workspace', activity: true, },
  'mfa-disable': { heading: routeCopy['mfa-disable'], layout: 'workspace', activity: true, },
  'unlink-google': { heading: routeCopy['unlink-google'], layout: 'workspace', activity: true, },
  'google-linked': { heading: routeCopy['google-linked'], layout: 'auth', },
  'google-unlinked': { heading: routeCopy['google-unlinked'], layout: 'auth', },
  'change-email-mailbox': { heading: routeCopy['change-email-mailbox'], layout: 'workspace', activity: true, },
  'change-email-mailbox-sent': { heading: routeCopy['change-email-mailbox-sent'], layout: 'workspace', activity: true, },
  'change-email-authorize': { heading: routeCopy['change-email-authorize'], layout: 'auth', },
  'change-email': { heading: routeCopy['change-email'], layout: 'workspace', activity: true, },
  'change-email-sent': { heading: routeCopy['change-email-sent'], layout: 'workspace', activity: true, },
  'change-email-verify': { heading: routeCopy['change-email-verify'], layout: 'auth', },
  'email-changed': { heading: routeCopy['email-changed'], layout: 'auth', },
  'change-password': { heading: routeCopy['change-password'], layout: 'workspace', activity: true, },
  'password-changed': { heading: routeCopy['password-changed'], layout: 'auth', },
  'loading': { heading: routeCopy['loading'], layout: 'auth', },
});
export const pageTitles = Object.freeze(Object.fromEntries(Object.entries(pages).map(([id,page])=>[id,page.heading])));
export const simplePages = Object.keys(pages).filter(id=>pages[id].compact);
export const workspacePages = Object.keys(pages).filter(id=>pages[id].layout==='workspace');
export const activityPages = Object.keys(pages).filter(id=>pages[id].activity);
export const pagePaths = Object.freeze(Object.fromEntries(Object.entries(pages).filter(([,page])=>page.path).map(([id,page])=>[id,page.path])));
export const protectedPages = workspacePages.filter(id=>Boolean(pages[id].path));
export function canRenderWorkspace(page, selection, user) {
  return Boolean(selection && user && pages[page]?.layout==='workspace');
}
export function isActivityPage(page) { return pages[page]?.activity === true; }
