// Canonical route registry: display metadata, layout, path and activity policy.
export const pages = Object.freeze({
  'login': { heading: ['Sign in to BDSPro', ''], layout: 'auth', compact: true, path: '/sign-in', },
  'mfa-login': { heading: ['Two-factor authentication', 'Verify your authenticator or use an unused recovery code.'], layout: 'auth', compact: true, },
  'continue': { heading: ['Continue using BDSPro', ''], layout: 'auth', compact: true, path: '/continue', },
  'onboarding': { heading: ['Welcome to BDSPro! Tell us a bit about yourself.', ''], layout: 'auth', activity: true, },
  'email-sent': { heading: ['Email sent', ''], layout: 'auth', compact: true, },
  'reset-link': { heading: ['Reset your password', 'Enter your new password. You will be logged out of all your active sessions.'], layout: 'auth', compact: true, },
  'reset-success': { heading: ['Your password has been reset!', 'Sign in again with your new password.'], layout: 'auth', compact: true, },
  'register': { heading: ['Create BDSPro account', ''], layout: 'auth', compact: true, path: '/sign-up', },
  'forgot': { heading: ['Reset your password', 'Enter your email address and we will send you a link to reset your password.'], layout: 'auth', compact: true, path: '/forgot-password', },
  'register-code': { heading: ['Verify your account', ''], layout: 'auth', },
  'register-link': { heading: ['Verify your email', 'Opening the verification link in your registration browser.'], layout: 'auth', },
  'register-verified': { heading: ['Account successfully verified!', 'Sign in to continue using BDSPro.'], layout: 'auth', },
  'google-link': { heading: ['Xác nhận liên kết Google', 'Nhập mật khẩu BDSPro hiện tại để hoàn tất.'], layout: 'workspace', activity: true, },
  'account': { heading: ['Account', ''], layout: 'workspace', activity: true, path: '/account', },
  'profile': { heading: ['Profile', ''], layout: 'workspace', activity: true, path: '/account/profile', },
  'workspaces': { heading: ['Teams',"List of all the teams you've joined."], layout: 'workspace', activity: true, path: '/workspaces', feature: 'teams' },
  'team-create': { heading: ['Set up your team',''], layout: 'workspace', activity: true, path: '/workspaces/create', feature: 'teams', chrome: 'full' },
  'team-profile': { heading: ['Team profile',''], layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/profile', feature: 'teams', chrome: 'team' },
  'team-members': { heading: ['Members',''], layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/members', feature: 'teams', chrome: 'team' },
  'team-access': { heading: ['Team access',''], layout: 'workspace', activity: true, path: '/workspaces/:teamId/settings/access', feature: 'teams', chrome: 'team' },
  'team-leave': { heading: ['Leave team',''], layout: 'workspace', activity: true, path: '/workspaces/:teamId/leave', feature: 'teams', chrome: 'full' },
  'personal-workspace': { heading: ['Personal workspace','Manage your personal workspace.'], layout: 'workspace', activity: true, path: '/workspaces/personal' },
  'delete-account': { heading: ['Delete account','Permanent account deletion. Leave teams or transfer ownership before continuing.'], layout: 'workspace', activity: true, },
  'sessions': { heading: ['Active sessions', 'The list of devices that have logged into your account. Revoke any sessions that you no longer use or recognize.'], layout: 'workspace', activity: true, path: '/account/sessions', },
  'authorized-apps': { heading: ['Authorized apps', 'Manage your connected sign-in provider.'], layout: 'workspace', activity: true, path: '/account/authorized-apps', },
  'notifications': { heading: ['Notification preferences', 'Choose what you want to be notified about.'], layout: 'workspace', activity: true, path: '/account/notifications', },
  'mfa-settings': { heading: ['Two-factor authentication settings', 'Review the security status of this account.'], layout: 'workspace', activity: true, path: '/account/security', },
  'mfa-enrollment': { heading: ['Set up authenticator', 'Protect your BDSPro account with an authenticator app.'], layout: 'workspace', activity: true, },
  'mfa-regenerate': { heading: ['Regenerate recovery codes', 'Verify your password and existing factor.'], layout: 'workspace', activity: true, },
  'mfa-disable': { heading: ['Disable two-factor authentication', 'Verify your password and existing factor.'], layout: 'workspace', activity: true, },
  'unlink-google': { heading: ['Disconnect Google', 'Verify your current BDSPro password. All existing sessions will end.'], layout: 'workspace', activity: true, },
  'google-linked': { heading: ['Google is connected!', 'Sign in again with your password or connected Google account.'], layout: 'auth', },
  'google-unlinked': { heading: ['Google is disconnected', 'Sign in with your BDSPro email and password.'], layout: 'auth', },
  'change-email-mailbox': { heading: ['Confirm your current email', 'We will send a security link to your verified current mailbox.'], layout: 'workspace', activity: true, },
  'change-email-mailbox-sent': { heading: ['Check your current email', 'Open the latest link in this browser within five minutes.'], layout: 'workspace', activity: true, },
  'change-email-authorize': { heading: ['Enter your new email', 'Your current-mailbox proof authorizes only this email change request.'], layout: 'auth', },
  'change-email': { heading: ['Update Email Address', 'Verify your current password and your new email. All existing sessions will end after the change.'], layout: 'workspace', activity: true, },
  'change-email-sent': { heading: ['Check your new email', 'Open the verification link in this browser.'], layout: 'workspace', activity: true, },
  'change-email-verify': { heading: ['Confirm your new email', 'Confirm this change only if you requested it. All sessions for this account will end.'], layout: 'auth', },
  'email-changed': { heading: ['Your email address has been updated!', 'Sign in again using your updated email address.'], layout: 'auth', },
  'change-password': { heading: ['Change Password', 'Verify your current password before choosing a new one. This session will end after the change.'], layout: 'workspace', activity: true, },
  'password-changed': { heading: ['Your password has been changed!', 'Sign in again with your new password.'], layout: 'auth', },
  'loading': { heading: ['Checking your session', ''], layout: 'auth', },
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
