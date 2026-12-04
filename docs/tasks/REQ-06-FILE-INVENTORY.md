# REQ-06 — Pinned repository file inventory

Snapshot: `c1ff0bc45788404d6b3ee76b366101b742316458` (before audit documentation commit). Git tree: `fdfa9b3a2bf0e675230326ff295326af990262f2`; recursive listing not truncated. This is an exhaustive tracked-path inventory, not a claim of exhaustive semantic code review. Generated files, tests, vendor, deployment and historic documents are included for ownership; no new tests/CI. Local untracked files, database state and deployed artifacts are not visible.

| Scope | Count |
|---|---:|
| Tracked files | 601 |
| Hand-written frontend JS/JSX/MJS (excluding .test.js and vendor) | 269 |
| Content.jsx | 26 |
| Root Go implementation (excluding _test.go) | 40 |
| Migration files | 44 |
| Migration up/down pairs by filename | 22 |
| SQL query files | 23 |
| Generated db/sqlc files | 23 |
| SQL check files | 31 |
| Existing Go/JS test files | 41 |
| Frontend lockfiles | 0 |

## Directory counts

| Scope | Files |
|---|---:|
| `.agents/skills` | 2 |
| `(root)` | 74 |
| `db/checks` | 31 |
| `db/migrations` | 44 |
| `db/query` | 23 |
| `db/sqlc` | 23 |
| `deploy/Caddyfile` | 1 |
| `deploy/README.md` | 1 |
| `deploy/bdspro.service` | 1 |
| `deploy/frontend-release.mjs` | 1 |
| `deploy/publish-frontend.sh` | 1 |
| `docs/engineering` | 17 |
| `docs/requirements` | 1 |
| `docs/research` | 6 |
| `docs/tasks` | 24 |
| `frontend/README.md` | 1 |
| `frontend/browser-gate.mjs` | 1 |
| `frontend/dev` | 3 |
| `frontend/index.html` | 1 |
| `frontend/jsconfig.json` | 1 |
| `frontend/package.json` | 1 |
| `frontend/resources` | 2 |
| `frontend/scripts` | 2 |
| `frontend/src/(entry and test)` | 21 |
| `frontend/src/app` | 16 |
| `frontend/src/components` | 48 |
| `frontend/src/config` | 3 |
| `frontend/src/core` | 33 |
| `frontend/src/hooks` | 17 |
| `frontend/src/layouts` | 16 |
| `frontend/src/routes` | 16 |
| `frontend/src/services` | 13 |
| `frontend/src/styles` | 6 |
| `frontend/src/vendor` | 2 |
| `frontend/src/views` | 141 |
| `frontend/vite.config.js` | 1 |
| `resources/lang` | 2 |
| `resources/templates` | 2 |
| `scripts/auth-gate.sh` | 1 |
| `scripts/report-http-latency.py` | 1 |

## Full inventory by ownership directory

### .agents/skills (2)

- `.agents/skills/architecture-research/SKILL.md`
- `.agents/skills/developer-practice/SKILL.md`

### (root) (74)

- `.env.example`
- `.gitignore`
- `AGENTS.md`
- `DECISIONS.md`
- `HANDOFF.md`
- `Makefile`
- `README.md`
- `REQUIREMENTS.md`
- `TODO.md`
- `account_data.go`
- `account_lifecycle.go`
- `account_security.go`
- `auth_integration_test.go`
- `auth_notifications.go`
- `auth_notifications_test.go`
- `browser_gate_test.go`
- `browser_mail_test.go`
- `config.go`
- `config_environment_test.go`
- `database.go`
- `email_change.go`
- `email_change_reauth.go`
- `email_change_reauth_test.go`
- `go.mod`
- `go.sum`
- `google.go`
- `google_first_association_test.go`
- `ingress.go`
- `mail.go`
- `mail_locale.go`
- `mail_templates.go`
- `mail_templates_test.go`
- `mail_test.go`
- `main.go`
- `maintenance.go`
- `mfa_config.go`
- `mfa_config_test.go`
- `mfa_disable.go`
- `mfa_enrollment.go`
- `mfa_enrollment_runtime_test.go`
- `mfa_enrollment_test.go`
- `mfa_key_lifecycle.go`
- `mfa_login.go`
- `mfa_login_persistence_test.go`
- `mfa_login_test.go`
- `mfa_recovery.go`
- `mfa_recovery_lifecycle.go`
- `mfa_recovery_persistence_test.go`
- `mfa_recovery_test.go`
- `mfa_replay_test.go`
- `mfa_secret.go`
- `mfa_secret_test.go`
- `mfa_status.go`
- `mfa_stepup.go`
- `mfa_totp.go`
- `mfa_totp_test.go`
- `notification_preferences.go`
- `password.go`
- `password_policy.go`
- `password_recovery.go`
- `password_reset_link.go`
- `profile.go`
- `registration_verification.go`
- `runtime_contract_test.go`
- `schema.go`
- `session.go`
- `session_transport.go`
- `session_transport_test.go`
- `sign_in_methods.go`
- `sqlc.yaml`
- `user.go`
- `username.go`
- `username_test.go`
- `workspace.go`

### db/checks (31)

- `db/checks/email_change_constraints.sql`
- `db/checks/email_change_link_constraints.sql`
- `db/checks/google_first_association.sql`
- `db/checks/identity_constraints.sql`
- `db/checks/identity_preflight.sql`
- `db/checks/mfa_active_empty.sql`
- `db/checks/mfa_active_rollback_preserved.sql`
- `db/checks/mfa_active_rollback_seed.sql`
- `db/checks/mfa_login_empty.sql`
- `db/checks/mfa_login_rollback_preserved.sql`
- `db/checks/mfa_login_rollback_seed.sql`
- `db/checks/mfa_pending_empty.sql`
- `db/checks/mfa_pending_seed.sql`
- `db/checks/mfa_recovery_empty.sql`
- `db/checks/mfa_recovery_rollback_preserved.sql`
- `db/checks/mfa_recovery_rollback_seed.sql`
- `db/checks/reauthentication_constraints.sql`
- `db/checks/recovery_retirement_preserved.sql`
- `db/checks/recovery_retirement_removed.sql`
- `db/checks/recovery_retirement_restored.sql`
- `db/checks/recovery_retirement_seed.sql`
- `db/checks/session_constraints.sql`
- `db/checks/session_policy_rollback_legacy.sql`
- `db/checks/session_policy_rollback_restored.sql`
- `db/checks/session_policy_rollback_seed.sql`
- `db/checks/session_preflight.sql`
- `db/checks/session_rollback_legacy.sql`
- `db/checks/session_rollback_restored.sql`
- `db/checks/session_rollback_seed.sql`
- `db/checks/sign_in_methods.sql`
- `db/checks/username_constraints.sql`

### db/migrations (44)

- `db/migrations/000001_create_users.down.sql`
- `db/migrations/000001_create_users.up.sql`
- `db/migrations/000002_create_email_verifications.down.sql`
- `db/migrations/000002_create_email_verifications.up.sql`
- `db/migrations/000003_create_sessions.down.sql`
- `db/migrations/000003_create_sessions.up.sql`
- `db/migrations/000004_create_user_oauth_accounts.down.sql`
- `db/migrations/000004_create_user_oauth_accounts.up.sql`
- `db/migrations/000005_create_google_oauth_requests.down.sql`
- `db/migrations/000005_create_google_oauth_requests.up.sql`
- `db/migrations/000006_create_user_profiles.down.sql`
- `db/migrations/000006_create_user_profiles.up.sql`
- `db/migrations/000007_create_password_reset_links.down.sql`
- `db/migrations/000007_create_password_reset_links.up.sql`
- `db/migrations/000008_create_reauthentication_proofs.down.sql`
- `db/migrations/000008_create_reauthentication_proofs.up.sql`
- `db/migrations/000009_create_email_change_requests.down.sql`
- `db/migrations/000009_create_email_change_requests.up.sql`
- `db/migrations/000010_create_pending_totp_enrollments.down.sql`
- `db/migrations/000010_create_pending_totp_enrollments.up.sql`
- `db/migrations/000011_create_user_totp_credentials.down.sql`
- `db/migrations/000011_create_user_totp_credentials.up.sql`
- `db/migrations/000012_create_totp_recovery_codes.down.sql`
- `db/migrations/000012_create_totp_recovery_codes.up.sql`
- `db/migrations/000013_create_mfa_login_proofs.down.sql`
- `db/migrations/000013_create_mfa_login_proofs.up.sql`
- `db/migrations/000014_create_mfa_verification_budgets.down.sql`
- `db/migrations/000014_create_mfa_verification_budgets.up.sql`
- `db/migrations/000015_create_auth_rate_limits.down.sql`
- `db/migrations/000015_create_auth_rate_limits.up.sql`
- `db/migrations/000016_create_workspaces.down.sql`
- `db/migrations/000016_create_workspaces.up.sql`
- `db/migrations/000017_create_workspace_memberships.down.sql`
- `db/migrations/000017_create_workspace_memberships.up.sql`
- `db/migrations/000018_create_workspace_invitations.down.sql`
- `db/migrations/000018_create_workspace_invitations.up.sql`
- `db/migrations/000019_create_account_deletion_guards.down.sql`
- `db/migrations/000019_create_account_deletion_guards.up.sql`
- `db/migrations/000020_create_workspace_session_grants.down.sql`
- `db/migrations/000020_create_workspace_session_grants.up.sql`
- `db/migrations/000021_create_security_events.down.sql`
- `db/migrations/000021_create_security_events.up.sql`
- `db/migrations/000022_create_notification_preferences.down.sql`
- `db/migrations/000022_create_notification_preferences.up.sql`

### db/query (23)

- `db/query/account_lifecycle.sql`
- `db/query/auth_rate_limits.sql`
- `db/query/email_change_requests.sql`
- `db/query/email_verifications.sql`
- `db/query/google_oauth_requests.sql`
- `db/query/locks.sql`
- `db/query/maintenance.sql`
- `db/query/mfa_key_lifecycle.sql`
- `db/query/mfa_login_proofs.sql`
- `db/query/mfa_verification_budgets.sql`
- `db/query/notification_preferences.sql`
- `db/query/password_reset_links.sql`
- `db/query/pending_totp_enrollments.sql`
- `db/query/reauthentication_proofs.sql`
- `db/query/security_events.sql`
- `db/query/sessions.sql`
- `db/query/totp_recovery_codes.sql`
- `db/query/user_oauth_accounts.sql`
- `db/query/user_profiles.sql`
- `db/query/user_totp_credentials.sql`
- `db/query/users.sql`
- `db/query/workspace.sql`
- `db/query/workspace_session_grants.sql`

### db/sqlc (23)

- `db/sqlc/account_lifecycle.sql.go`
- `db/sqlc/auth_rate_limits.sql.go`
- `db/sqlc/db.go`
- `db/sqlc/email_change_requests.sql.go`
- `db/sqlc/email_verifications.sql.go`
- `db/sqlc/google_oauth_requests.sql.go`
- `db/sqlc/locks.sql.go`
- `db/sqlc/mfa_login_proofs.sql.go`
- `db/sqlc/mfa_verification_budgets.sql.go`
- `db/sqlc/models.go`
- `db/sqlc/notification_preferences.sql.go`
- `db/sqlc/password_reset_links.sql.go`
- `db/sqlc/pending_totp_enrollments.sql.go`
- `db/sqlc/reauthentication_proofs.sql.go`
- `db/sqlc/security_events.sql.go`
- `db/sqlc/sessions.sql.go`
- `db/sqlc/totp_recovery_codes.sql.go`
- `db/sqlc/user_oauth_accounts.sql.go`
- `db/sqlc/user_profiles.sql.go`
- `db/sqlc/user_totp_credentials.sql.go`
- `db/sqlc/users.sql.go`
- `db/sqlc/workspace.sql.go`
- `db/sqlc/workspace_session_grants.sql.go`

### deploy/Caddyfile (1)

- `deploy/Caddyfile`

### deploy/README.md (1)

- `deploy/README.md`

### deploy/bdspro.service (1)

- `deploy/bdspro.service`

### deploy/frontend-release.mjs (1)

- `deploy/frontend-release.mjs`

### deploy/publish-frontend.sh (1)

- `deploy/publish-frontend.sh`

### docs/engineering (17)

- `docs/engineering/ACCOUNT_SETTINGS.md`
- `docs/engineering/CORE_FOUNDATION.md`
- `docs/engineering/DECISION_TEMPLATE.md`
- `docs/engineering/FRONTEND_CANONICAL_OWNERSHIP.md`
- `docs/engineering/FRONTEND_COMPONENT_ROUTING.md`
- `docs/engineering/FRONTEND_LANGUAGE_FOUNDATION.md`
- `docs/engineering/FRONTEND_MODULE_CONTENT_STANDARD.md`
- `docs/engineering/FRONTEND_OPERATION_LIFECYCLE.md`
- `docs/engineering/FRONTEND_PRODUCT_EXPERIENCE.md`
- `docs/engineering/FRONTEND_RELEASE_WORKFLOW.md`
- `docs/engineering/FRONTEND_RUNTIME_BUILD_PERFORMANCE.md`
- `docs/engineering/FRONTEND_RUNTIME_FOUNDATION.md`
- `docs/engineering/FRONTEND_STANDARD.md`
- `docs/engineering/FRONTEND_STYLE_RESOURCE_OWNERSHIP.md`
- `docs/engineering/REGIONAL_APPEARANCE_MAIL.md`
- `docs/engineering/TEAM_SETTINGS.md`
- `docs/engineering/WORKFLOW.md`

### docs/requirements (1)

- `docs/requirements/RQ-02-S3.md`

### docs/research (6)

- `docs/research/DESIGN_CASE_TEMPLATE.md`
- `docs/research/GO_PROJECT_ORIGINS.md`
- `docs/research/README.md`
- `docs/research/REQUIREMENTS_AND_EVIDENCE.md`
- `docs/research/RQ-02-HISTORY.md`
- `docs/research/SOURCE_BASELINE.md`

### docs/tasks (24)

- `docs/tasks/DEV-001.md`
- `docs/tasks/EMAIL-AUTH-V1.md`
- `docs/tasks/FE-ROUTER-001.md`
- `docs/tasks/FE-UI-FOUNDATION-001.md`
- `docs/tasks/M01-1-IDENTITY-INTEGRITY.md`
- `docs/tasks/M02-SESSION-CORE.md`
- `docs/tasks/M03-SESSION-UX.md`
- `docs/tasks/M04-1-PASSWORD-SECURITY.md`
- `docs/tasks/M04-5-EMAIL-CHANGE.md`
- `docs/tasks/M04-6-SIGN-IN-METHODS.md`
- `docs/tasks/M04-8-AUTH-INTEGRATION-GATE.md`
- `docs/tasks/REQ-06-CANONICAL-SOURCE.md`
- `docs/tasks/RQ-DB-BASELINE-001.md`
- `docs/tasks/RQ-IAM-BASELINE-RELEASE.md`
- `docs/tasks/RQ-IAM-FINAL-HANDOFF.md`
- `docs/tasks/RQ-IAM-MASTER-FLOW.md`
- `docs/tasks/RQ-IAM-POSTMAN-EVIDENCE-01.md`
- `docs/tasks/RQ-IAM-POSTMAN-EVIDENCE-02.md`
- `docs/tasks/RQ-IAM-POSTMAN-EVIDENCE-03.md`
- `docs/tasks/RQ-IAM-SEC-TRACKER.md`
- `docs/tasks/RQ-IAM-SEC05.md`
- `docs/tasks/RQ-IAM-SECURITY-POLICY.md`
- `docs/tasks/RQ-IAM-WORKSPACE-UI.md`
- `docs/tasks/RQ-RUNTIME-PERFORMANCE.md`

### frontend/README.md (1)

- `frontend/README.md`

### frontend/browser-gate.mjs (1)

- `frontend/browser-gate.mjs`

### frontend/dev (3)

- `frontend/dev/components/Showcase.module.css`
- `frontend/dev/components/index.html`
- `frontend/dev/components/main.jsx`

### frontend/index.html (1)

- `frontend/index.html`

### frontend/jsconfig.json (1)

- `frontend/jsconfig.json`

### frontend/package.json (1)

- `frontend/package.json`

### frontend/resources (2)

- `frontend/resources/lang/en.json`
- `frontend/resources/lang/vi.json`

### frontend/scripts (2)

- `frontend/scripts/check-dist.mjs`
- `frontend/scripts/report-build.mjs`

### frontend/src/(entry and test) (21)

- `frontend/src/App.jsx`
- `frontend/src/account-contract.test.js`
- `frontend/src/api.test.js`
- `frontend/src/architecture.test.js`
- `frontend/src/auth-links.test.js`
- `frontend/src/content.test.js`
- `frontend/src/initial-page.test.js`
- `frontend/src/issuance-contract.test.js`
- `frontend/src/main.jsx`
- `frontend/src/mfa-enrollment.test.js`
- `frontend/src/mfa-factor.test.js`
- `frontend/src/mfa-login.test.js`
- `frontend/src/mutation-contract.test.js`
- `frontend/src/password.test.js`
- `frontend/src/preferences.test.js`
- `frontend/src/registration-contract.test.js`
- `frontend/src/registration-proof.test.js`
- `frontend/src/routes.test.js`
- `frontend/src/session-inspection.test.js`
- `frontend/src/session-store.test.js`
- `frontend/src/workspace-contract.test.js`

### frontend/src/app (16)

- `frontend/src/app/ApplicationProvider.jsx`
- `frontend/src/app/actions/account-actions.js`
- `frontend/src/app/actions/auth-actions.js`
- `frontend/src/app/actions/security-actions.js`
- `frontend/src/app/bootstrap.js`
- `frontend/src/app/context.js`
- `frontend/src/app/flows/EmailFlow.jsx`
- `frontend/src/app/flows/GoogleFlow.jsx`
- `frontend/src/app/flows/LoginFlow.jsx`
- `frontend/src/app/flows/RecoveryFlow.jsx`
- `frontend/src/app/flows/context.js`
- `frontend/src/app/flows/lifecycle.js`
- `frontend/src/app/initial-page.js`
- `frontend/src/app/useFlowController.js`
- `frontend/src/app/useOperationFeedback.js`
- `frontend/src/app/useSessionController.js`

### frontend/src/components (48)

- `frontend/src/components/preferences/LanguageSetting/LanguageSetting.jsx`
- `frontend/src/components/preferences/LanguageSetting/LanguageSetting.module.css`
- `frontend/src/components/preferences/LanguageSetting/index.js`
- `frontend/src/components/preferences/RegionalSettings/RegionalSettings.jsx`
- `frontend/src/components/preferences/RegionalSettings/RegionalSettings.module.css`
- `frontend/src/components/preferences/RegionalSettings/index.js`
- `frontend/src/components/security/FactorField/FactorField.jsx`
- `frontend/src/components/security/FactorField/index.js`
- `frontend/src/components/security/NewPasswordField/NewPasswordField.jsx`
- `frontend/src/components/security/NewPasswordField/index.js`
- `frontend/src/components/team/TeamAvatar/TeamAvatar.jsx`
- `frontend/src/components/team/TeamAvatar/TeamAvatar.module.css`
- `frontend/src/components/team/TeamAvatar/index.js`
- `frontend/src/components/team/TeamLayout/TeamLayout.module.css`
- `frontend/src/components/team/TeamLayout/index.js`
- `frontend/src/components/ui/Anchor/Anchor.jsx`
- `frontend/src/components/ui/Anchor/index.js`
- `frontend/src/components/ui/Breadcrumb/Breadcrumb.jsx`
- `frontend/src/components/ui/Breadcrumb/Breadcrumb.module.css`
- `frontend/src/components/ui/Breadcrumb/index.js`
- `frontend/src/components/ui/Button/Button.jsx`
- `frontend/src/components/ui/Button/Button.module.css`
- `frontend/src/components/ui/Button/index.js`
- `frontend/src/components/ui/ConfirmDialog/ConfirmDialog.jsx`
- `frontend/src/components/ui/ConfirmDialog/ConfirmDialog.module.css`
- `frontend/src/components/ui/ConfirmDialog/index.js`
- `frontend/src/components/ui/Dialog/Dialog.jsx`
- `frontend/src/components/ui/Dialog/Dialog.module.css`
- `frontend/src/components/ui/Dialog/index.js`
- `frontend/src/components/ui/Form/Form.jsx`
- `frontend/src/components/ui/Form/FormActions.jsx`
- `frontend/src/components/ui/Form/index.js`
- `frontend/src/components/ui/Input/Input.jsx`
- `frontend/src/components/ui/Input/Input.module.css`
- `frontend/src/components/ui/Input/InputField.jsx`
- `frontend/src/components/ui/Input/Textarea.jsx`
- `frontend/src/components/ui/Input/index.js`
- `frontend/src/components/ui/ReadFailure/ReadFailure.jsx`
- `frontend/src/components/ui/ReadFailure/index.js`
- `frontend/src/components/ui/RuntimeBoundary/RuntimeBoundary.jsx`
- `frontend/src/components/ui/RuntimeBoundary/RuntimeBoundary.module.css`
- `frontend/src/components/ui/RuntimeBoundary/index.js`
- `frontend/src/components/ui/Select/Select.jsx`
- `frontend/src/components/ui/Select/index.js`
- `frontend/src/components/ui/Settings/SettingGroup.jsx`
- `frontend/src/components/ui/Settings/SettingRow.jsx`
- `frontend/src/components/ui/Settings/Settings.module.css`
- `frontend/src/components/ui/Settings/index.js`

### frontend/src/config (3)

- `frontend/src/config/http.config.js`
- `frontend/src/config/runtime.js`
- `frontend/src/config/session.config.js`

### frontend/src/core (33)

- `frontend/src/core/browser/download.js`
- `frontend/src/core/http/api.js`
- `frontend/src/core/http/contract.js`
- `frontend/src/core/http/error.js`
- `frontend/src/core/http/policy.js`
- `frontend/src/core/http/request.js`
- `frontend/src/core/i18n/date.js`
- `frontend/src/core/i18n/format.js`
- `frontend/src/core/i18n/index.js`
- `frontend/src/core/i18n/locale.js`
- `frontend/src/core/i18n/message.js`
- `frontend/src/core/i18n/react.js`
- `frontend/src/core/i18n/resource-types.d.ts`
- `frontend/src/core/i18n/resource.js`
- `frontend/src/core/i18n/store.js`
- `frontend/src/core/preferences/index.js`
- `frontend/src/core/preferences/react.js`
- `frontend/src/core/preferences/store.js`
- `frontend/src/core/security/auth-links.js`
- `frontend/src/core/security/mfa-enrollment.js`
- `frontend/src/core/security/mfa-factor.js`
- `frontend/src/core/security/mfa-login.js`
- `frontend/src/core/security/password.js`
- `frontend/src/core/security/registration-proof.js`
- `frontend/src/core/session/remembered-accounts.js`
- `frontend/src/core/session/session-store.js`
- `frontend/src/core/session/session.js`
- `frontend/src/core/session/team-selection.js`
- `frontend/src/core/validation/identity.js`
- `frontend/src/core/validation/profile.js`
- `frontend/src/core/validation/server-errors.js`
- `frontend/src/core/validation/text.js`
- `frontend/src/core/validation/workspace.js`

### frontend/src/hooks (17)

- `frontend/src/hooks/authFlowScope.js`
- `frontend/src/hooks/useAccountRead.js`
- `frontend/src/hooks/useAccountScope.js`
- `frontend/src/hooks/useAction.js`
- `frontend/src/hooks/useCountdown.js`
- `frontend/src/hooks/useEmailChange.js`
- `frontend/src/hooks/useFormValidation.js`
- `frontend/src/hooks/useGoogleConnection.js`
- `frontend/src/hooks/useHealth.js`
- `frontend/src/hooks/useMFAStatus.js`
- `frontend/src/hooks/useMountedRef.js`
- `frontend/src/hooks/usePasswordRecovery.js`
- `frontend/src/hooks/usePrimaryLogin.js`
- `frontend/src/hooks/useRegistration.js`
- `frontend/src/hooks/useScopedRead.js`
- `frontend/src/hooks/useSession.js`
- `frontend/src/hooks/useStepUp.js`

### frontend/src/layouts (16)

- `frontend/src/layouts/AuthLayout/AuthLayout.jsx`
- `frontend/src/layouts/AuthLayout/AuthLayout.module.css`
- `frontend/src/layouts/AuthLayout/AuthLayoutContent.jsx`
- `frontend/src/layouts/AuthLayout/ProductShowcase/ProductShowcase.jsx`
- `frontend/src/layouts/AuthLayout/ProductShowcase/ProductShowcase.module.css`
- `frontend/src/layouts/AuthLayout/ProductShowcase/index.js`
- `frontend/src/layouts/AuthLayout/ProductShowcase/useSceneController.js`
- `frontend/src/layouts/AuthLayout/index.js`
- `frontend/src/layouts/PageFrame/PageFrame.jsx`
- `frontend/src/layouts/PageFrame/PageFrame.module.css`
- `frontend/src/layouts/PageFrame/index.js`
- `frontend/src/layouts/WorkspaceLayout/WorkspaceLayout.jsx`
- `frontend/src/layouts/WorkspaceLayout/WorkspaceLayout.module.css`
- `frontend/src/layouts/WorkspaceLayout/WorkspaceLayoutContent.jsx`
- `frontend/src/layouts/WorkspaceLayout/context.js`
- `frontend/src/layouts/WorkspaceLayout/index.js`

### frontend/src/routes (16)

- `frontend/src/routes/FlowBoundary.jsx`
- `frontend/src/routes/auth.policy.js`
- `frontend/src/routes/auth.routes.jsx`
- `frontend/src/routes/compose.jsx`
- `frontend/src/routes/flows.js`
- `frontend/src/routes/index.jsx`
- `frontend/src/routes/lazy-feature.js`
- `frontend/src/routes/load.js`
- `frontend/src/routes/location.js`
- `frontend/src/routes/pages.js`
- `frontend/src/routes/public.routes.js`
- `frontend/src/routes/route-groups.js`
- `frontend/src/routes/useNavigation.js`
- `frontend/src/routes/useRouteAction.js`
- `frontend/src/routes/workspace.policy.js`
- `frontend/src/routes/workspace.routes.jsx`

### frontend/src/services (13)

- `frontend/src/services/accountService.js`
- `frontend/src/services/authService.js`
- `frontend/src/services/contracts/account.contract.js`
- `frontend/src/services/contracts/auth.contract.js`
- `frontend/src/services/contracts/mfa.contract.js`
- `frontend/src/services/contracts/notification.contract.js`
- `frontend/src/services/contracts/session.contract.js`
- `frontend/src/services/contracts/workspace.contract.js`
- `frontend/src/services/mfaService.js`
- `frontend/src/services/notificationService.js`
- `frontend/src/services/publicProfileService.js`
- `frontend/src/services/sessionService.js`
- `frontend/src/services/workspaceService.js`

### frontend/src/styles (6)

- `frontend/src/styles/global.css`
- `frontend/src/styles/index.css`
- `frontend/src/styles/themes/dark.css`
- `frontend/src/styles/themes/light.css`
- `frontend/src/styles/tokens.css`
- `frontend/src/styles/utilities.css`

### frontend/src/vendor (2)

- `frontend/src/vendor/qrcode.LICENSE`
- `frontend/src/vendor/qrcode.mjs`

### frontend/src/views (141)

- `frontend/src/views/account/AccountData/AccountData.jsx`
- `frontend/src/views/account/AccountData/index.js`
- `frontend/src/views/account/AccountDataDialog/AccountDataDialog.jsx`
- `frontend/src/views/account/AccountDataDialog/AccountDataDialog.module.css`
- `frontend/src/views/account/AccountDataDialog/index.js`
- `frontend/src/views/account/AccountSettings/AccountSettings.jsx`
- `frontend/src/views/account/AccountSettings/AccountSettings.module.css`
- `frontend/src/views/account/AccountSettings/AccountSettingsContent.jsx`
- `frontend/src/views/account/AccountSettings/index.js`
- `frontend/src/views/account/ChangeEmail/ChangeEmail.jsx`
- `frontend/src/views/account/ChangeEmail/ChangeEmailContent.jsx`
- `frontend/src/views/account/ChangeEmail/index.js`
- `frontend/src/views/account/ChangePassword/ChangePassword.jsx`
- `frontend/src/views/account/ChangePassword/ChangePasswordContent.jsx`
- `frontend/src/views/account/ChangePassword/index.js`
- `frontend/src/views/account/DeleteAccount/DeleteAccount.jsx`
- `frontend/src/views/account/DeleteAccount/DeleteAccountContent.jsx`
- `frontend/src/views/account/DeleteAccount/index.js`
- `frontend/src/views/account/EmailMailboxSent/EmailMailboxSent.jsx`
- `frontend/src/views/account/EmailMailboxSent/index.js`
- `frontend/src/views/account/EmailSent/EmailSent.jsx`
- `frontend/src/views/account/EmailSent/index.js`
- `frontend/src/views/account/MailboxChangeEmail/MailboxChangeEmail.jsx`
- `frontend/src/views/account/MailboxChangeEmail/index.js`
- `frontend/src/views/account/MailboxEmailSent/MailboxEmailSent.jsx`
- `frontend/src/views/account/MailboxEmailSent/index.js`
- `frontend/src/views/account/Notifications/Notifications.jsx`
- `frontend/src/views/account/Notifications/Notifications.module.css`
- `frontend/src/views/account/Notifications/NotificationsContent.jsx`
- `frontend/src/views/account/Notifications/index.js`
- `frontend/src/views/account/Profile/Profile.jsx`
- `frontend/src/views/account/Profile/Profile.module.css`
- `frontend/src/views/account/Profile/ProfileContent.jsx`
- `frontend/src/views/account/Profile/index.js`
- `frontend/src/views/account/PublicProfile/PublicProfile.jsx`
- `frontend/src/views/account/PublicProfile/PublicProfile.module.css`
- `frontend/src/views/account/PublicProfile/index.js`
- `frontend/src/views/account/components/ProfileCover/ProfileCover.jsx`
- `frontend/src/views/account/components/ProfileCover/ProfileCover.module.css`
- `frontend/src/views/account/components/ProfileCover/index.js`
- `frontend/src/views/auth/ContinueAccount/ContinueAccount.jsx`
- `frontend/src/views/auth/ContinueAccount/ContinueAccount.module.css`
- `frontend/src/views/auth/ContinueAccount/ContinueAccountContent.jsx`
- `frontend/src/views/auth/ContinueAccount/index.js`
- `frontend/src/views/auth/ForgotPassword/ForgotPassword.jsx`
- `frontend/src/views/auth/ForgotPassword/ForgotPasswordContent.jsx`
- `frontend/src/views/auth/ForgotPassword/index.js`
- `frontend/src/views/auth/Loading/Loading.jsx`
- `frontend/src/views/auth/Loading/index.js`
- `frontend/src/views/auth/MFALogin/MFALogin.jsx`
- `frontend/src/views/auth/MFALogin/MFALoginContent.jsx`
- `frontend/src/views/auth/MFALogin/index.js`
- `frontend/src/views/auth/RecoverySent/RecoverySent.jsx`
- `frontend/src/views/auth/RecoverySent/index.js`
- `frontend/src/views/auth/RegistrationCode/RegistrationCode.jsx`
- `frontend/src/views/auth/RegistrationCode/RegistrationCode.module.css`
- `frontend/src/views/auth/RegistrationCode/RegistrationCodeContent.jsx`
- `frontend/src/views/auth/RegistrationCode/index.js`
- `frontend/src/views/auth/RegistrationLink/RegistrationLink.jsx`
- `frontend/src/views/auth/RegistrationLink/index.js`
- `frontend/src/views/auth/RegistrationVerified/RegistrationVerified.jsx`
- `frontend/src/views/auth/RegistrationVerified/index.js`
- `frontend/src/views/auth/ResetPassword/ResetPassword.jsx`
- `frontend/src/views/auth/ResetPassword/ResetPasswordContent.jsx`
- `frontend/src/views/auth/ResetPassword/index.js`
- `frontend/src/views/auth/ReturnToSignIn/ReturnToSignIn.jsx`
- `frontend/src/views/auth/ReturnToSignIn/index.js`
- `frontend/src/views/auth/SignIn/SignIn.jsx`
- `frontend/src/views/auth/SignIn/SignIn.module.css`
- `frontend/src/views/auth/SignIn/index.js`
- `frontend/src/views/auth/SignInTimeout/SignInTimeout.jsx`
- `frontend/src/views/auth/SignInTimeout/SignInTimeout.module.css`
- `frontend/src/views/auth/SignInTimeout/index.js`
- `frontend/src/views/auth/SignUp/SignUp.jsx`
- `frontend/src/views/auth/SignUp/SignUp.module.css`
- `frontend/src/views/auth/SignUp/index.js`
- `frontend/src/views/auth/components/GoogleSignInButton/GoogleSignInButton.jsx`
- `frontend/src/views/auth/components/GoogleSignInButton/GoogleSignInButton.module.css`
- `frontend/src/views/auth/components/GoogleSignInButton/index.js`
- `frontend/src/views/security/ActiveSessions/ActiveSessions.jsx`
- `frontend/src/views/security/ActiveSessions/ActiveSessions.module.css`
- `frontend/src/views/security/ActiveSessions/ActiveSessionsContent.jsx`
- `frontend/src/views/security/ActiveSessions/index.js`
- `frontend/src/views/security/AuthorizedApps/AuthorizedApps.jsx`
- `frontend/src/views/security/AuthorizedApps/AuthorizedAppsContent.jsx`
- `frontend/src/views/security/AuthorizedApps/index.js`
- `frontend/src/views/security/GoogleConnection/GoogleConnection.jsx`
- `frontend/src/views/security/GoogleConnection/GoogleConnectionContent.jsx`
- `frontend/src/views/security/GoogleConnection/index.js`
- `frontend/src/views/security/MFAEnrollment/MFAEnrollment.jsx`
- `frontend/src/views/security/MFAEnrollment/MFAEnrollmentContent.jsx`
- `frontend/src/views/security/MFAEnrollment/index.js`
- `frontend/src/views/security/MFAManagement/MFAManagement.jsx`
- `frontend/src/views/security/MFAManagement/MFAManagementContent.jsx`
- `frontend/src/views/security/MFAManagement/index.js`
- `frontend/src/views/security/MFASettings/MFASettings.jsx`
- `frontend/src/views/security/MFASettings/MFASettings.module.css`
- `frontend/src/views/security/MFASettings/MFASettingsContent.jsx`
- `frontend/src/views/security/MFASettings/index.js`
- `frontend/src/views/security/components/AuthenticatorQR/AuthenticatorQR.jsx`
- `frontend/src/views/security/components/AuthenticatorQR/index.js`
- `frontend/src/views/security/components/RecoveryCodes/RecoveryCodes.jsx`
- `frontend/src/views/security/components/RecoveryCodes/index.js`
- `frontend/src/views/security/components/SessionExpiredDialog/SessionExpiredDialog.jsx`
- `frontend/src/views/security/components/SessionExpiredDialog/SessionExpiredDialog.module.css`
- `frontend/src/views/security/components/SessionExpiredDialog/index.js`
- `frontend/src/views/security/components/StepUpFields/StepUpFields.jsx`
- `frontend/src/views/security/components/StepUpFields/index.js`
- `frontend/src/views/security/components/StepUpFields/useSensitiveAction.jsx`
- `frontend/src/views/teams/CreateTeam/CreateTeam.jsx`
- `frontend/src/views/teams/CreateTeam/CreateTeam.module.css`
- `frontend/src/views/teams/CreateTeam/CreateTeamContent.jsx`
- `frontend/src/views/teams/CreateTeam/index.js`
- `frontend/src/views/teams/LeaveTeam/LeaveTeam.jsx`
- `frontend/src/views/teams/LeaveTeam/LeaveTeam.module.css`
- `frontend/src/views/teams/LeaveTeam/LeaveTeamContent.jsx`
- `frontend/src/views/teams/LeaveTeam/index.js`
- `frontend/src/views/teams/TeamAccess/TeamAccess.jsx`
- `frontend/src/views/teams/TeamAccess/TeamAccessContent.jsx`
- `frontend/src/views/teams/TeamAccess/index.js`
- `frontend/src/views/teams/TeamList/TeamList.jsx`
- `frontend/src/views/teams/TeamList/TeamList.module.css`
- `frontend/src/views/teams/TeamList/TeamListContent.jsx`
- `frontend/src/views/teams/TeamList/index.js`
- `frontend/src/views/teams/TeamMembers/TeamMembers.jsx`
- `frontend/src/views/teams/TeamMembers/TeamMembers.module.css`
- `frontend/src/views/teams/TeamMembers/TeamMembersContent.jsx`
- `frontend/src/views/teams/TeamMembers/index.js`
- `frontend/src/views/teams/TeamPage/TeamPage.jsx`
- `frontend/src/views/teams/TeamPage/index.js`
- `frontend/src/views/teams/TeamProfile/TeamProfile.jsx`
- `frontend/src/views/teams/TeamProfile/TeamProfile.module.css`
- `frontend/src/views/teams/TeamProfile/TeamProfileContent.jsx`
- `frontend/src/views/teams/TeamProfile/index.js`
- `frontend/src/views/teams/TeamRoutes/TeamRoutes.jsx`
- `frontend/src/views/teams/TeamRoutes/index.js`
- `frontend/src/views/teams/components/TeamReauthentication/TeamReauthentication.jsx`
- `frontend/src/views/teams/components/TeamReauthentication/index.js`
- `frontend/src/views/workspaces/PersonalWorkspace/PersonalWorkspace.jsx`
- `frontend/src/views/workspaces/PersonalWorkspace/PersonalWorkspaceContent.jsx`
- `frontend/src/views/workspaces/PersonalWorkspace/index.js`

### frontend/vite.config.js (1)

- `frontend/vite.config.js`

### resources/lang (2)

- `resources/lang/en.json`
- `resources/lang/vi.json`

### resources/templates (2)

- `resources/templates/mail/layout.html`
- `resources/templates/mail/layout.txt`

### scripts/auth-gate.sh (1)

- `scripts/auth-gate.sh`

### scripts/report-http-latency.py (1)

- `scripts/report-http-latency.py`
