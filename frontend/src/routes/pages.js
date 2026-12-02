export const pageTitles = {
    login: ['Sign in to BDSPro', ''],
    'mfa-login': ['Two-factor authentication', 'Verify your authenticator or use an unused recovery code.'],
    continue: ['Continue using BDSPro', ''],
    onboarding: ['Welcome to BDSPro! Tell us a bit about yourself.', ''],
    'email-sent': ['Email sent', ''],
    'reset-link': ['Reset your password', 'Enter your new password. You will be logged out of all your active sessions.'],
    'reset-success': ['Your password has been reset!', 'Sign in again with your new password.'],
    register: ['Create BDSPro account', ''],
    forgot: ['Reset your password', 'Enter your email address and we will send you a link to reset your password.'],
    'register-code': ['Verify your account', ''],
    'register-link': ['Verify your email', 'Opening the verification link in your registration browser.'],
    'register-verified': ['Account successfully verified!', 'Sign in to continue using BDSPro.'],
    'google-link': ['Xác nhận liên kết Google', 'Nhập mật khẩu BDSPro hiện tại để hoàn tất.'],
    account: ['Account', ''],
    profile: ['Profile', 'Manage your personal information.'],
    'account-data': ['Account data and security activity','Review and download your account information.'],
    workspaces: ['Teams and workspaces','Manage membership and resource ownership.'],
    'delete-account': ['Delete account','Permanent account deletion. Leave teams or transfer ownership before continuing.'],
    sessions: ['Active sessions', ''],
    'sign-in-methods': ['Sign-in methods', 'Manage how you sign in to BDSPro.'],
    'mfa-settings': ['Two-factor authentication settings', 'Review the security status of this account.'],
    'mfa-enrollment': ['Set up authenticator', 'Protect your BDSPro account with an authenticator app.'],
    'mfa-regenerate': ['Regenerate recovery codes', 'Verify your password and existing factor.'],
    'mfa-disable': ['Disable two-factor authentication', 'Verify your password and existing factor.'],
    'unlink-google': ['Disconnect Google', 'Verify your current BDSPro password. All existing sessions will end.'],
    'google-linked': ['Google is connected!', 'Sign in again with your password or connected Google account.'],
    'google-unlinked': ['Google is disconnected', 'Sign in with your BDSPro email and password.'],
    'change-email-mailbox': ['Confirm your current email', 'We will send a security link to your verified current mailbox.'],
    'change-email-mailbox-sent': ['Check your current email', 'Open the latest link in this browser within five minutes.'],
    'change-email-authorize': ['Enter your new email', 'Your current-mailbox proof authorizes only this email change request.'],
    'change-email': ['Update Email Address', 'Verify your current password and your new email. All existing sessions will end after the change.'],
    'change-email-sent': ['Check your new email', 'Open the verification link in this browser.'],
    'change-email-verify': ['Confirm your new email', 'Confirm this change only if you requested it. All sessions for this account will end.'],
    'email-changed': ['Your email address has been updated!', 'Sign in again using your updated email address.'],
    'change-password': ['Change Password', 'Verify your current password before choosing a new one. This session will end after the change.'],
    'password-changed': ['Your password has been changed!', 'Sign in again with your new password.'],
    loading: ['Checking your session', ''],
  };

export const simplePages = ['register','login','mfa-login','forgot','reset-link','reset-success','email-sent','continue'];
export const workspacePages = ['account','profile','sessions','sign-in-methods','workspaces','account-data','delete-account','change-password','change-email','change-email-mailbox','change-email-mailbox-sent','change-email-sent','google-link','unlink-google','mfa-settings','mfa-enrollment','mfa-regenerate','mfa-disable'];
export function canRenderWorkspace(page, selection, user) {
  return Boolean(selection && user && workspacePages.includes(page));
}

// Route metadata is a UI policy, not server authorization.
export const activityPages = ['account','onboarding','profile','sessions','google-link','change-password','change-email','change-email-sent','change-email-mailbox','change-email-mailbox-sent','sign-in-methods','unlink-google','mfa-settings','mfa-enrollment','mfa-regenerate','mfa-disable','workspaces','delete-account','account-data'];
export function isActivityPage(page) { return activityPages.includes(page); }
