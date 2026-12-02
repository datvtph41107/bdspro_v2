import { commonCopy } from '../common.js';
// User-facing copy for AccountData; preserve source wording.
export const accountDataCopy = Object.freeze({
  "download_your_account_information_and": "Download your account information and review recent security activity.",
  "account_export_contains_your_iam": "Account export contains your IAM profile, saved notification preferences, sign-in methods, session metadata, workspace roles and up to 100 recent security events. It does not include credentials or other members' private information. The file contains personal information; store it securely.",
  "download_account_data": "Download account data",
  "export_requires_a_new_sign": "Export requires a new sign-in within five minutes, including MFA when enabled.",
  "sign_in_again": commonCopy.signInAgain,
  "recent_security_activity": "Recent security activity",
  "activity_not_loaded": "Activity not loaded.",
  "no_recorded_activity_in_the": "No recorded activity in the last 30 days.",
  "recent_committed_security_changes_only": "Recent committed security changes only. Failed attempts and request errors are recorded separately by the server. Historical activity before this feature was enabled is not reconstructed.",
  "refresh_activity": "Refresh activity",
  "close": commonCopy.close
});
