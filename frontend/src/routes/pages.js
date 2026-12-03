// Canonical route registry: display metadata, layout, path and activity policy.
export const pages = Object.freeze({
  'login': { layout: 'auth', compact: true, compactFrame: true, path: '/sign-in', access: 'guest', entry: 'src/routes/screens/SignIn.jsx', component: () => import('./screens/SignIn.jsx') },
  'mfa-login': { layout: 'auth', compact: true, access: 'public', entry: 'src/routes/screens/MFALogin.jsx', component: () => import('./screens/MFALogin.jsx') },
  'continue': { layout: 'auth', compact: true, compactFrame: true, path: '/continue', access: 'guest', entry: 'src/routes/screens/ContinueAccount.jsx', component: () => import('./screens/ContinueAccount.jsx') },
  'onboarding': { layout: 'auth', activity: true, access: 'session', entry: 'src/routes/screens/Profile.jsx', component: () => import('./screens/Profile.jsx') },
  'email-sent': { layout: 'auth', compact: true, access: 'public', entry: 'src/routes/screens/RecoverySent.jsx', component: () => import('./screens/RecoverySent.jsx') },
  'reset-link': { layout: 'auth', compact: true, access: 'public', entry: 'src/routes/screens/ResetPassword.jsx', component: () => import('./screens/ResetPassword.jsx') },
  'reset-success': { layout: 'auth', compact: true, access: 'public', entry: 'src/routes/screens/ReturnToSignIn.jsx', component: () => import('./screens/ReturnToSignIn.jsx') },
  'register': { layout: 'auth', compact: true, path: '/sign-up', access: 'guest', entry: 'src/routes/screens/SignUp.jsx', component: () => import('./screens/SignUp.jsx') },
  'forgot': { layout: 'auth', compact: true, path: '/forgot-password', access: 'public', entry: 'src/routes/screens/ForgotPassword.jsx', component: () => import('./screens/ForgotPassword.jsx') },
  'register-code': { layout: 'auth', access: 'public', entry: 'src/routes/screens/RegistrationCode.jsx', component: () => import('./screens/RegistrationCode.jsx') },
  'register-link': { layout: 'auth', access: 'public', entry: 'src/routes/screens/RegistrationLink.jsx', component: () => import('./screens/RegistrationLink.jsx') },
  'register-verified': { layout: 'auth', access: 'public', entry: 'src/routes/screens/RegistrationVerified.jsx', component: () => import('./screens/RegistrationVerified.jsx') },
  'google-link': { stepUp: true, layout: 'workspace', activity: true, access: 'session', entry: 'src/routes/screens/GoogleConnection.jsx', component: () => import('./screens/GoogleConnection.jsx') },
  'account': { layout: 'workspace', activity: true, path: '/account', access: 'session', entry: 'src/routes/screens/AccountSettings.jsx', component: () => import('./screens/AccountSettings.jsx') },
  'profile': { layout: 'workspace', activity: true, path: '/account/profile', access: 'session', entry: 'src/routes/screens/Profile.jsx', component: () => import('./screens/Profile.jsx') },
  'workspaces': { layout: 'workspace', activity: true, path: '/workspaces', feature: 'teams', access: 'session', entry: 'src/routes/screens/TeamList.jsx', component: () => import('./screens/TeamList.jsx') },
  'team-create': { layout: 'workspace', activity: true, path: '/workspaces/create', feature: 'teams', chrome: 'full', access: 'session', entry: 'src/routes/screens/CreateTeam.jsx', component: () => import('./screens/CreateTeam.jsx') },
  'team-profile': { layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/profile', feature: 'teams', chrome: 'team', access: 'session', entry: 'src/routes/screens/TeamProfile.jsx', component: () => import('./screens/TeamProfile.jsx') },
  'team-members': { layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/members', feature: 'teams', chrome: 'team', access: 'session', entry: 'src/routes/screens/TeamMembers.jsx', component: () => import('./screens/TeamMembers.jsx') },
  'team-access': { layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/access', feature: 'teams', chrome: 'team', access: 'session', entry: 'src/routes/screens/TeamAccess.jsx', component: () => import('./screens/TeamAccess.jsx') },
  'team-leave': { layout: 'workspace', activity: true, path: '/workspaces/:teamId/leave', feature: 'teams', chrome: 'full', access: 'session', entry: 'src/routes/screens/LeaveTeam.jsx', component: () => import('./screens/LeaveTeam.jsx') },
  'personal-workspace': { layout: 'workspace', activity: true, path: '/workspaces/personal', access: 'session', entry: 'src/routes/screens/PersonalWorkspace.jsx', component: () => import('./screens/PersonalWorkspace.jsx') },
  'delete-account': { stepUp: true, layout: 'workspace', activity: true, access: 'session', entry: 'src/routes/screens/DeleteAccount.jsx', component: () => import('./screens/DeleteAccount.jsx') },
  'sessions': { layout: 'workspace', activity: true, path: '/account/sessions', access: 'session', entry: 'src/routes/screens/ActiveSessions.jsx', component: () => import('./screens/ActiveSessions.jsx') },
  'authorized-apps': { layout: 'workspace', activity: true, path: '/account/authorized-apps', access: 'session', entry: 'src/routes/screens/AuthorizedApps.jsx', component: () => import('./screens/AuthorizedApps.jsx') },
  'notifications': { layout: 'workspace', activity: true, path: '/account/notifications', access: 'session', entry: 'src/routes/screens/Notifications.jsx', component: () => import('./screens/Notifications.jsx') },
  'mfa-settings': { layout: 'workspace', activity: true, path: '/account/security', access: 'session', entry: 'src/routes/screens/MFASettings.jsx', component: () => import('./screens/MFASettings.jsx') },
  'mfa-enrollment': { layout: 'workspace', activity: true, access: 'session', entry: 'src/routes/screens/MFAEnrollment.jsx', component: () => import('./screens/MFAEnrollment.jsx') },
  'mfa-regenerate': { layout: 'workspace', activity: true, access: 'session', entry: 'src/routes/screens/MFAManagement.jsx', component: () => import('./screens/MFAManagement.jsx') },
  'mfa-disable': { layout: 'workspace', activity: true, access: 'session', entry: 'src/routes/screens/MFAManagement.jsx', component: () => import('./screens/MFAManagement.jsx') },
  'unlink-google': { stepUp: true, layout: 'workspace', activity: true, access: 'session', entry: 'src/routes/screens/GoogleConnection.jsx', component: () => import('./screens/GoogleConnection.jsx') },
  'google-linked': { layout: 'auth', access: 'public', entry: 'src/routes/screens/ReturnToSignIn.jsx', component: () => import('./screens/ReturnToSignIn.jsx') },
  'google-unlinked': { layout: 'auth', access: 'public', entry: 'src/routes/screens/ReturnToSignIn.jsx', component: () => import('./screens/ReturnToSignIn.jsx') },
  'change-email-mailbox': { layout: 'workspace', activity: true, access: 'session', entry: 'src/routes/screens/ChangeEmail.jsx', component: () => import('./screens/ChangeEmail.jsx') },
  'change-email-mailbox-sent': { layout: 'workspace', activity: true, access: 'session', entry: 'src/routes/screens/EmailMailboxSent.jsx', component: () => import('./screens/EmailMailboxSent.jsx') },
  'change-email-authorize': { layout: 'auth', access: 'public', entry: 'src/routes/screens/MailboxChangeEmail.jsx', component: () => import('./screens/MailboxChangeEmail.jsx') },
  'change-email': { stepUp: true, layout: 'workspace', activity: true, access: 'session', entry: 'src/routes/screens/ChangeEmail.jsx', component: () => import('./screens/ChangeEmail.jsx') },
  'change-email-sent': { layout: 'workspace', activity: true, access: 'session', entry: 'src/routes/screens/EmailSent.jsx', component: () => import('./screens/EmailSent.jsx') },
  'change-email-sent-mailbox': { layout: 'auth', copyFrom: 'change-email-sent', access: 'public', entry: 'src/routes/screens/MailboxEmailSent.jsx', component: () => import('./screens/MailboxEmailSent.jsx') },
  'change-email-verify': { layout: 'auth', access: 'public', entry: 'src/routes/screens/MailboxChangeEmail.jsx', component: () => import('./screens/MailboxChangeEmail.jsx') },
  'email-changed': { layout: 'auth', access: 'public', entry: 'src/routes/screens/ReturnToSignIn.jsx', component: () => import('./screens/ReturnToSignIn.jsx') },
  'change-password': { stepUp: true, layout: 'workspace', activity: true, access: 'session', entry: 'src/routes/screens/ChangePassword.jsx', component: () => import('./screens/ChangePassword.jsx') },
  'password-changed': { layout: 'auth', access: 'public', entry: 'src/routes/screens/ReturnToSignIn.jsx', component: () => import('./screens/ReturnToSignIn.jsx') },
  'loading': { layout: 'auth', compactFrame: true, access: 'public', entry: 'src/routes/screens/Loading.jsx', component: () => import('./screens/Loading.jsx') },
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

// Browser paths are resumable; flow paths exist only in the in-memory render location.
export const authRoutes = Object.entries(pages).filter(([,route]) => route.layout === 'auth');
export const workspaceRoutes = Object.entries(pages).filter(([,route]) => route.layout === 'workspace');
export const durableRoutes = Object.entries(pages).filter(([,route]) => route.path)
  .map(([id,route]) => ({ id, path: route.path, caseSensitive: true }));
export const aliases = Object.freeze([
  { id: 'account', path: '/account/data', caseSensitive: true },
  { id: 'authorized-apps', path: '/account/sign-in-methods', caseSensitive: true },
]);
export const routePath = id => pages[id]?.path ?? '/_flow/' + id;
