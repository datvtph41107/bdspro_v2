import { commonCopy } from '../common.js';
// User-facing copy for MFASettings.
export const mFASettingsCopy = Object.freeze({
  "could_not_determine_your_two": "Could not determine your two-factor authentication status yet. Select Refresh to check again.",
  "authenticator_app": "Authenticator app",
  "unused_recovery_codes": "Unused recovery codes",
  "no_unused_recovery_codes_remain": "No unused recovery codes remain. Keep access to your authenticator.",
  "set_a_bdspro_password_before": "Set a BDSPro password before configuring two-factor authentication.",
  "enable_2fa": "Enable 2FA",
  "new_authenticator_setup_is_currently": "New authenticator setup is currently unavailable for this account or deployment. Contact your administrator to check whether MFA enrollment is enabled and an active encryption key is configured.",
  "regenerate_recovery_codes": "Regenerate recovery codes",
  "disable_two_factor_authentication": "Disable two-factor authentication",
  "recovery_code_regeneration_and_disabling": "Recovery code regeneration and disabling MFA are currently unavailable for this account or deployment. Contact your administrator.",
  "refresh": commonCopy.refresh,
  "back_to_account": "Back to account",
  "two_factor_authentication_is_enabled": "Two-factor authentication is enabled",
  "two_factor_authentication_is_not": "Two-factor authentication is not enabled"
});
