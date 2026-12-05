# FE-06 — Full frontend source target and migration map

Status: planning baseline, implementation OPEN. Exact inventory from dev commit 25adff154c7c6a1880a92b7b1394d9261788e3d8; 331 tracked frontend files (317 under src). This is the complete path-level plan, NOT a claim that every file was semantically reviewed or that every provisional target must survive. Target paths are relative to frontend/. This document supplements the [architecture decisions](FE-06-FRONTEND-ARCHITECTURE.md) and [execution tracker](../tasks/FE-06-ARCHITECTURE-AND-LIBRARIES.md).

## Rules

Use TypeScript .ts/.tsx for application modules; lowercase domain/technical directories, PascalCase component directories and files, camelCase ordinary function modules, useCamelCase hooks, and semantic role suffixes. Keep CSS Modules and language JSON. No per-function folder or mandatory barrel. Keep Node tooling/vendor exceptions explicit. No blanket moves before callers, dynamic imports, Vite scripts and existing checks are reviewed. Do not create placeholder source just to match this tree.

The map is authoritative for the initial migration proposal; REVIEW and PILOT rows are deliberately conditional. Update this map when a pilot changes a destination or eliminates a module, with the commit and reason. The final tree must omit superseded services, schemas, wrappers, indexes and old JS/JSX. The migration must not remove working behavior, add duplicate owners, or weaken authentication. Tests remain in their existing harness until the tooling migration can resolve TS; no new suite is required.

## Proposed destination tree (including conditional migration candidates)

The tree includes retained files, provisional renamed files, and planned additions. A PILOT/REVIEW entry is not a promise to create or retain that file. The exact retained final tree will be ratified by migration evidence. See per-path actions below.

```text
frontend/
├── dev/
│   └── components/
│       ├── index.html
│       ├── main.tsx
│       └── Showcase.module.css
├── resources/
│   └── lang/
│       ├── en.json
│       └── vi.json
├── scripts/
│   ├── check-dist.mjs
│   ├── report-build.mjs
│   └── trace-ui.mjs
├── src/
│   ├── app/
│   │   ├── actions/
│   │   │   ├── accountActions.ts
│   │   │   ├── authActions.ts
│   │   │   └── securityActions.ts
│   │   ├── authentication/
│   │   │   ├── authentication.context.ts
│   │   │   ├── AuthenticationProvider.tsx
│   │   │   ├── EmailChangeProvider.tsx
│   │   │   ├── GoogleAccountProvider.tsx
│   │   │   ├── PasswordResetProvider.tsx
│   │   │   ├── providerLoading.ts
│   │   │   ├── verification.context.ts
│   │   │   └── verificationRequest.ts
│   │   ├── application.context.ts
│   │   ├── ApplicationProvider.tsx
│   │   ├── bootstrap.ts
│   │   ├── initialPage.ts
│   │   ├── lazyFeature.ts
│   │   ├── useOperationFeedback.ts
│   │   └── useSessionController.ts
│   ├── components/
│   │   ├── preferences/
│   │   │   ├── LanguageSetting/
│   │   │   │   ├── index.ts
│   │   │   │   ├── LanguageSetting.module.css
│   │   │   │   └── LanguageSetting.tsx
│   │   │   └── RegionalSettings/
│   │   │       ├── index.ts
│   │   │       ├── RegionalSettings.module.css
│   │   │       └── RegionalSettings.tsx
│   │   ├── security/
│   │   │   ├── FactorField/
│   │   │   │   ├── FactorField.tsx
│   │   │   │   └── index.ts
│   │   │   └── NewPasswordField/
│   │   │       ├── index.ts
│   │   │       └── NewPasswordField.tsx
│   │   ├── team/
│   │   │   ├── TeamAvatar/
│   │   │   │   ├── index.ts
│   │   │   │   ├── TeamAvatar.module.css
│   │   │   │   └── TeamAvatar.tsx
│   │   │   └── TeamLayout/
│   │   │       └── TeamLayout.module.css
│   │   └── ui/
│   │       ├── Anchor/
│   │       │   ├── Anchor.tsx
│   │       │   └── index.ts
│   │       ├── Breadcrumb/
│   │       │   ├── Breadcrumb.module.css
│   │       │   ├── Breadcrumb.tsx
│   │       │   └── index.ts
│   │       ├── Button/
│   │       │   ├── Button.module.css
│   │       │   ├── Button.tsx
│   │       │   └── index.ts
│   │       ├── ConfirmDialog/
│   │       │   ├── ConfirmDialog.module.css
│   │       │   ├── ConfirmDialog.tsx
│   │       │   └── index.ts
│   │       ├── Dialog/
│   │       │   ├── Dialog.module.css
│   │       │   ├── Dialog.tsx
│   │       │   └── index.ts
│   │       ├── Form/
│   │       │   ├── Form.tsx
│   │       │   ├── FormActions.tsx
│   │       │   └── index.ts
│   │       ├── Input/
│   │       │   ├── index.ts
│   │       │   ├── Input.module.css
│   │       │   ├── Input.tsx
│   │       │   ├── InputField.tsx
│   │       │   └── Textarea.tsx
│   │       ├── LoadingIndicator/
│   │       │   ├── index.ts
│   │       │   ├── LoadingIndicator.module.css
│   │       │   └── LoadingIndicator.tsx
│   │       ├── PageHeading/
│   │       │   ├── index.ts
│   │       │   ├── PageHeading.module.css
│   │       │   └── PageHeading.tsx
│   │       ├── ReadFailure/
│   │       │   ├── index.ts
│   │       │   └── ReadFailure.tsx
│   │       ├── RuntimeBoundary/
│   │       │   ├── index.ts
│   │       │   ├── RuntimeBoundary.module.css
│   │       │   └── RuntimeBoundary.tsx
│   │       ├── Select/
│   │       │   ├── index.ts
│   │       │   └── Select.tsx
│   │       └── Settings/
│   │           ├── index.ts
│   │           ├── SettingGroup.tsx
│   │           ├── SettingRow.tsx
│   │           └── Settings.module.css
│   ├── config/
│   │   ├── http.config.ts
│   │   ├── route.constants.ts
│   │   ├── routes.config.ts
│   │   ├── runtime.config.ts
│   │   └── session.config.ts
│   ├── core/
│   │   ├── browser/
│   │   │   └── download.ts
│   │   ├── http/
│   │   │   ├── api.ts
│   │   │   ├── contract.ts
│   │   │   ├── error.ts
│   │   │   ├── request.ts
│   │   │   └── transport.ts
│   │   ├── i18n/
│   │   │   ├── date.ts
│   │   │   ├── format.ts
│   │   │   ├── i18nHooks.ts
│   │   │   ├── index.ts
│   │   │   ├── locale.ts
│   │   │   ├── message.ts
│   │   │   ├── resource.ts
│   │   │   ├── resourceTypes.d.ts
│   │   │   └── store.ts
│   │   ├── preferences/
│   │   │   ├── index.ts
│   │   │   ├── preferenceHooks.ts
│   │   │   └── store.ts
│   │   ├── security/
│   │   │   ├── authLinks.ts
│   │   │   ├── mfaEnrollment.ts
│   │   │   ├── mfaFactor.ts
│   │   │   ├── mfaLogin.ts
│   │   │   ├── password.ts
│   │   │   └── registrationProof.ts
│   │   ├── session/
│   │   │   ├── rememberedAccounts.ts
│   │   │   ├── sessionRuntime.ts
│   │   │   ├── sessionStorage.ts
│   │   │   └── teamSelection.ts
│   │   └── validation/
│   │       ├── serverErrors.ts
│   │       └── text.ts
│   ├── hooks/
│   │   ├── useAccountRead.ts
│   │   ├── useAccountScope.ts
│   │   ├── useAction.ts
│   │   ├── useCountdown.ts
│   │   ├── useEmailChange.ts
│   │   ├── useFormValidation.ts
│   │   ├── useGoogleConnection.ts
│   │   ├── useHealth.ts
│   │   ├── useMFAStatus.ts
│   │   ├── useMountedRef.ts
│   │   ├── usePasswordRecovery.ts
│   │   ├── usePrimaryLogin.ts
│   │   ├── useRegistration.ts
│   │   ├── useRouteAction.ts
│   │   ├── useScopedRead.ts
│   │   ├── useSessionRuntime.ts
│   │   └── useStepUp.ts
│   ├── layouts/
│   │   ├── AuthLayout/
│   │   │   ├── ProductShowcase/
│   │   │   │   ├── index.ts
│   │   │   │   ├── ProductShowcase.module.css
│   │   │   │   ├── ProductShowcase.tsx
│   │   │   │   └── useSceneController.ts
│   │   │   ├── AuthLayout.module.css
│   │   │   ├── AuthLayout.tsx
│   │   │   ├── authPresentation.ts
│   │   │   └── index.ts
│   │   ├── PageFrame/
│   │   │   ├── index.ts
│   │   │   ├── PageFeedback.tsx
│   │   │   ├── PageFrame.module.css
│   │   │   ├── PageFrame.tsx
│   │   │   └── usePageCopy.ts
│   │   └── WorkspaceLayout/
│   │       ├── index.ts
│   │       ├── workspace.context.ts
│   │       ├── WorkspaceLayout.module.css
│   │       └── WorkspaceLayout.tsx
│   ├── redux/
│   │   ├── api/
│   │   │   ├── account.api.ts
│   │   │   ├── baseApi.ts
│   │   │   ├── notification.api.ts
│   │   │   └── workspace.api.ts
│   │   ├── slices/
│   │   │   ├── authentication.slice.ts
│   │   │   ├── navigation.slice.ts
│   │   │   ├── operation.slice.ts
│   │   │   └── session.slice.ts
│   │   ├── hooks.ts
│   │   └── store.ts
│   ├── routes/
│   │   ├── AppRoutes.tsx
│   │   ├── navigation.context.ts
│   │   ├── private.routes.ts
│   │   ├── public.routes.ts
│   │   ├── publicEntry.ts
│   │   ├── routeLoading.ts
│   │   ├── routeLocation.ts
│   │   ├── routeMetadata.ts
│   │   ├── routeRendering.tsx
│   │   └── useRouteNavigation.ts
│   ├── schemas/
│   │   ├── account.schema.ts
│   │   ├── auth.schema.ts
│   │   ├── identity.form.schema.ts
│   │   ├── mfa.schema.ts
│   │   ├── notification.schema.ts
│   │   ├── profile.form.schema.ts
│   │   ├── session.schema.ts
│   │   ├── workspace.form.schema.ts
│   │   └── workspace.schema.ts
│   ├── services/
│   │   ├── accountService.ts
│   │   ├── authService.ts
│   │   ├── mfaService.ts
│   │   ├── notificationService.ts
│   │   ├── publicProfileService.ts
│   │   ├── sessionService.ts
│   │   └── workspaceService.ts
│   ├── styles/
│   │   ├── themes/
│   │   │   ├── dark.css
│   │   │   └── light.css
│   │   ├── global.css
│   │   ├── index.css
│   │   ├── tokens.css
│   │   └── utilities.css
│   ├── vendor/
│   │   ├── qrcode.LICENSE
│   │   └── qrcode.mjs
│   ├── views/
│   │   ├── account/
│   │   │   ├── AccountData/
│   │   │   │   ├── AccountData.tsx
│   │   │   │   └── index.ts
│   │   │   ├── AccountDataDialog/
│   │   │   │   ├── AccountDataDialog.module.css
│   │   │   │   ├── AccountDataDialog.tsx
│   │   │   │   └── index.ts
│   │   │   ├── AccountSettings/
│   │   │   │   ├── AccountSettings.module.css
│   │   │   │   ├── AccountSettings.tsx
│   │   │   │   └── index.ts
│   │   │   ├── ChangeEmail/
│   │   │   │   ├── ChangeEmail.tsx
│   │   │   │   ├── ChangeEmailForm.tsx
│   │   │   │   └── index.ts
│   │   │   ├── ChangePassword/
│   │   │   │   ├── ChangePassword.tsx
│   │   │   │   └── index.ts
│   │   │   ├── components/
│   │   │   │   └── ProfileCover/
│   │   │   │       ├── index.ts
│   │   │   │       ├── ProfileCover.module.css
│   │   │   │       └── ProfileCover.tsx
│   │   │   ├── DeleteAccount/
│   │   │   │   ├── DeleteAccount.tsx
│   │   │   │   └── index.ts
│   │   │   ├── EmailMailboxSent/
│   │   │   │   ├── EmailMailboxSent.tsx
│   │   │   │   └── index.ts
│   │   │   ├── EmailSent/
│   │   │   │   ├── EmailSent.tsx
│   │   │   │   └── index.ts
│   │   │   ├── MailboxChangeEmail/
│   │   │   │   ├── index.ts
│   │   │   │   └── MailboxChangeEmail.tsx
│   │   │   ├── MailboxEmailSent/
│   │   │   │   ├── index.ts
│   │   │   │   └── MailboxEmailSent.tsx
│   │   │   ├── Notifications/
│   │   │   │   ├── index.ts
│   │   │   │   ├── Notifications.module.css
│   │   │   │   └── Notifications.tsx
│   │   │   ├── Profile/
│   │   │   │   ├── index.ts
│   │   │   │   ├── Profile.module.css
│   │   │   │   └── Profile.tsx
│   │   │   └── PublicProfile/
│   │   │       ├── index.ts
│   │   │       ├── PublicProfile.module.css
│   │   │       └── PublicProfile.tsx
│   │   ├── auth/
│   │   │   ├── components/
│   │   │   │   └── GoogleSignInButton/
│   │   │   │       ├── GoogleSignInButton.module.css
│   │   │   │       ├── GoogleSignInButton.tsx
│   │   │   │       └── index.ts
│   │   │   ├── ContinueAccount/
│   │   │   │   ├── ContinueAccount.module.css
│   │   │   │   ├── ContinueAccount.tsx
│   │   │   │   └── index.ts
│   │   │   ├── ForgotPassword/
│   │   │   │   ├── ForgotPassword.tsx
│   │   │   │   └── index.ts
│   │   │   ├── Loading/
│   │   │   │   ├── index.ts
│   │   │   │   └── Loading.tsx
│   │   │   ├── MFALogin/
│   │   │   │   ├── index.ts
│   │   │   │   └── MFALogin.tsx
│   │   │   ├── Onboarding/
│   │   │   │   ├── index.ts
│   │   │   │   └── Onboarding.tsx
│   │   │   ├── RecoverySent/
│   │   │   │   ├── index.ts
│   │   │   │   └── RecoverySent.tsx
│   │   │   ├── RegistrationCode/
│   │   │   │   ├── index.ts
│   │   │   │   ├── RegistrationCode.module.css
│   │   │   │   └── RegistrationCode.tsx
│   │   │   ├── RegistrationLink/
│   │   │   │   ├── index.ts
│   │   │   │   └── RegistrationLink.tsx
│   │   │   ├── RegistrationVerified/
│   │   │   │   ├── index.ts
│   │   │   │   └── RegistrationVerified.tsx
│   │   │   ├── ResetPassword/
│   │   │   │   ├── index.ts
│   │   │   │   └── ResetPassword.tsx
│   │   │   ├── ReturnToSignIn/
│   │   │   │   ├── index.ts
│   │   │   │   └── ReturnToSignIn.tsx
│   │   │   ├── SignIn/
│   │   │   │   ├── index.ts
│   │   │   │   ├── SignIn.module.css
│   │   │   │   └── SignIn.tsx
│   │   │   ├── SignInTimeout/
│   │   │   │   ├── index.ts
│   │   │   │   ├── SignInTimeout.module.css
│   │   │   │   └── SignInTimeout.tsx
│   │   │   └── SignUp/
│   │   │       ├── index.ts
│   │   │       ├── SignUp.module.css
│   │   │       └── SignUp.tsx
│   │   ├── security/
│   │   │   ├── ActiveSessions/
│   │   │   │   ├── ActiveSessions.module.css
│   │   │   │   ├── ActiveSessions.tsx
│   │   │   │   └── index.ts
│   │   │   ├── AuthorizedApps/
│   │   │   │   ├── AuthorizedApps.tsx
│   │   │   │   └── index.ts
│   │   │   ├── components/
│   │   │   │   ├── AuthenticatorQR/
│   │   │   │   │   ├── AuthenticatorQR.tsx
│   │   │   │   │   └── index.ts
│   │   │   │   ├── RecoveryCodes/
│   │   │   │   │   ├── index.ts
│   │   │   │   │   └── RecoveryCodes.tsx
│   │   │   │   ├── SessionExpiredDialog/
│   │   │   │   │   ├── index.ts
│   │   │   │   │   ├── SessionExpiredDialog.module.css
│   │   │   │   │   └── SessionExpiredDialog.tsx
│   │   │   │   └── StepUpFields/
│   │   │   │       ├── index.ts
│   │   │   │       ├── StepUpFields.tsx
│   │   │   │       └── useSensitiveAction.tsx
│   │   │   ├── GoogleConnection/
│   │   │   │   ├── GoogleConnection.tsx
│   │   │   │   └── index.ts
│   │   │   ├── MFAEnrollment/
│   │   │   │   ├── index.ts
│   │   │   │   └── MFAEnrollment.tsx
│   │   │   ├── MFAManagement/
│   │   │   │   ├── index.ts
│   │   │   │   └── MFAManagement.tsx
│   │   │   └── MFASettings/
│   │   │       ├── index.ts
│   │   │       ├── MFASettings.module.css
│   │   │       └── MFASettings.tsx
│   │   ├── teams/
│   │   │   ├── components/
│   │   │   │   └── TeamReauthentication/
│   │   │   │       ├── index.ts
│   │   │   │       └── TeamReauthentication.tsx
│   │   │   ├── CreateTeam/
│   │   │   │   ├── CreateTeam.module.css
│   │   │   │   ├── CreateTeam.tsx
│   │   │   │   └── index.ts
│   │   │   ├── LeaveTeam/
│   │   │   │   ├── index.ts
│   │   │   │   ├── LeaveTeam.module.css
│   │   │   │   └── LeaveTeam.tsx
│   │   │   ├── TeamAccess/
│   │   │   │   ├── index.ts
│   │   │   │   └── TeamAccess.tsx
│   │   │   ├── TeamList/
│   │   │   │   ├── index.ts
│   │   │   │   ├── TeamList.module.css
│   │   │   │   └── TeamList.tsx
│   │   │   ├── TeamMembers/
│   │   │   │   ├── index.ts
│   │   │   │   ├── TeamMembers.module.css
│   │   │   │   └── TeamMembers.tsx
│   │   │   ├── TeamPage/
│   │   │   │   ├── index.ts
│   │   │   │   └── TeamPage.tsx
│   │   │   └── TeamProfile/
│   │   │       ├── index.ts
│   │   │       ├── TeamProfile.module.css
│   │   │       └── TeamProfile.tsx
│   │   └── workspaces/
│   │       └── PersonalWorkspace/
│   │           ├── index.ts
│   │           └── PersonalWorkspace.tsx
│   ├── account-contract.test.js
│   ├── api.test.js
│   ├── App.tsx
│   ├── architecture.test.js
│   ├── auth-links.test.js
│   ├── content.test.js
│   ├── initial-page.test.js
│   ├── issuance-contract.test.js
│   ├── main.tsx
│   ├── mfa-enrollment.test.js
│   ├── mfa-factor.test.js
│   ├── mfa-login.test.js
│   ├── mutation-contract.test.js
│   ├── password.test.js
│   ├── preferences.test.js
│   ├── registration-contract.test.js
│   ├── registration-proof.test.js
│   ├── routes.test.js
│   ├── session-inspection.test.js
│   ├── session-store.test.js
│   ├── vite-env.d.ts
│   └── workspace-contract.test.js
├── .prettierignore
├── .prettierrc.json
├── browser-gate.mjs
├── eslint.config.js
├── index.html
├── package-lock.json
├── package.json
├── README.md
├── tsconfig.json
└── vite.config.ts
```

## Every existing file: current → planned destination

Actions: KEEP = retain; MIGRATE = typed conversion at same owner; MOVE = rename/relocate with caller updates; REPLACE = retire old owner after new configuration works; MERGE = consolidate after caller audit; REVIEW = provisional path pending responsibility/caller check; PILOT = candidate for replacement by library, not a second permanent owner.

### frontend root & tooling

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `README.md` | `README.md` | KEEP | existing resource, style, tooling or vendor artifact |
| `browser-gate.mjs` | `browser-gate.mjs` | KEEP | existing resource, style, tooling or vendor artifact |
| `dev/components/Showcase.module.css` | `dev/components/Showcase.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `dev/components/index.html` | `dev/components/index.html` | KEEP | existing resource, style, tooling or vendor artifact |
| `dev/components/main.jsx` | `dev/components/main.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `index.html` | `index.html` | KEEP | existing resource, style, tooling or vendor artifact |
| `jsconfig.json` | `tsconfig.json` | REPLACE | one IDE/compiler alias owner; remove jsconfig after resolution verified |
| `package.json` | `package.json` | KEEP | existing resource, style, tooling or vendor artifact |
| `resources/lang/en.json` | `resources/lang/en.json` | KEEP | existing resource, style, tooling or vendor artifact |
| `resources/lang/vi.json` | `resources/lang/vi.json` | KEEP | existing resource, style, tooling or vendor artifact |
| `scripts/check-dist.mjs` | `scripts/check-dist.mjs` | KEEP | existing resource, style, tooling or vendor artifact |
| `scripts/report-build.mjs` | `scripts/report-build.mjs` | KEEP | existing resource, style, tooling or vendor artifact |
| `scripts/trace-ui.mjs` | `scripts/trace-ui.mjs` | KEEP | existing resource, style, tooling or vendor artifact |
| `vite.config.js` | `vite.config.ts` | MIGRATE | typed module; preserve responsibility and check callers |

### src root

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `src/App.jsx` | `src/App.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/account-contract.test.js` | `src/account-contract.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/api.test.js` | `src/api.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/architecture.test.js` | `src/architecture.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/auth-links.test.js` | `src/auth-links.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/content.test.js` | `src/content.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/initial-page.test.js` | `src/initial-page.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/issuance-contract.test.js` | `src/issuance-contract.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/main.jsx` | `src/main.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/mfa-enrollment.test.js` | `src/mfa-enrollment.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/mfa-factor.test.js` | `src/mfa-factor.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/mfa-login.test.js` | `src/mfa-login.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/mutation-contract.test.js` | `src/mutation-contract.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/password.test.js` | `src/password.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/preferences.test.js` | `src/preferences.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/registration-contract.test.js` | `src/registration-contract.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/registration-proof.test.js` | `src/registration-proof.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/routes.test.js` | `src/routes.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/session-inspection.test.js` | `src/session-inspection.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/session-store.test.js` | `src/session-store.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |
| `src/workspace-contract.test.js` | `src/workspace-contract.test.js` | REVIEW | existing Node checks; retain harness until TS module resolution is verified; adjust imports and scripts |

### app

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `src/app/ApplicationProvider.jsx` | `src/app/ApplicationProvider.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/app/actions/account-actions.js` | `src/app/actions/accountActions.ts` | MOVE | typed module; preserve responsibility and check callers |
| `src/app/actions/auth-actions.js` | `src/app/actions/authActions.ts` | MOVE | typed module; preserve responsibility and check callers |
| `src/app/actions/security-actions.js` | `src/app/actions/securityActions.ts` | MOVE | typed module; preserve responsibility and check callers |
| `src/app/authentication/AuthenticationProvider.jsx` | `src/app/authentication/AuthenticationProvider.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/app/authentication/EmailChangeProvider.jsx` | `src/app/authentication/EmailChangeProvider.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/app/authentication/GoogleAccountProvider.jsx` | `src/app/authentication/GoogleAccountProvider.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/app/authentication/PasswordResetProvider.jsx` | `src/app/authentication/PasswordResetProvider.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/app/authentication/context.js` | `src/app/authentication/authentication.context.ts` | MOVE | authentication context contracts |
| `src/app/authentication/providers.js` | `src/app/authentication/providerLoading.ts` | REVIEW | lazy provider selection and lifetime |
| `src/app/authentication/verification.js` | `src/app/authentication/verification.context.ts` | REVIEW | proof lifecycle and React bindings; keep transient |
| `src/app/bootstrap.js` | `src/app/bootstrap.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/app/context.js` | `src/app/application.context.ts` | REVIEW | session/operation contexts; split by actual independent ownership |
| `src/app/initial-page.js` | `src/app/initialPage.ts` | MOVE | startup route resolution |
| `src/app/lazy-feature.js` | `src/app/lazyFeature.ts` | MOVE | lazy import promise owner |
| `src/app/useOperationFeedback.js` | `src/app/useOperationFeedback.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/app/useSessionController.js` | `src/app/useSessionController.ts` | MIGRATE | typed module; preserve responsibility and check callers |

### components

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `src/components/preferences/LanguageSetting/LanguageSetting.jsx` | `src/components/preferences/LanguageSetting/LanguageSetting.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/preferences/LanguageSetting/LanguageSetting.module.css` | `src/components/preferences/LanguageSetting/LanguageSetting.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/components/preferences/LanguageSetting/index.js` | `src/components/preferences/LanguageSetting/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/preferences/RegionalSettings/RegionalSettings.jsx` | `src/components/preferences/RegionalSettings/RegionalSettings.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/preferences/RegionalSettings/RegionalSettings.module.css` | `src/components/preferences/RegionalSettings/RegionalSettings.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/components/preferences/RegionalSettings/index.js` | `src/components/preferences/RegionalSettings/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/security/FactorField/FactorField.jsx` | `src/components/security/FactorField/FactorField.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/security/FactorField/index.js` | `src/components/security/FactorField/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/security/NewPasswordField/NewPasswordField.jsx` | `src/components/security/NewPasswordField/NewPasswordField.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/security/NewPasswordField/index.js` | `src/components/security/NewPasswordField/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/team/TeamAvatar/TeamAvatar.jsx` | `src/components/team/TeamAvatar/TeamAvatar.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/team/TeamAvatar/TeamAvatar.module.css` | `src/components/team/TeamAvatar/TeamAvatar.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/components/team/TeamAvatar/index.js` | `src/components/team/TeamAvatar/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/team/TeamLayout/TeamLayout.module.css` | `src/components/team/TeamLayout/TeamLayout.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/components/team/TeamLayout/index.js` | `src/components/team/TeamLayout/TeamLayout.module.css` | MERGE | CSS-only re-export; direct styles import after caller migration |
| `src/components/ui/Anchor/Anchor.jsx` | `src/components/ui/Anchor/Anchor.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/Anchor/index.js` | `src/components/ui/Anchor/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/ui/Breadcrumb/Breadcrumb.jsx` | `src/components/ui/Breadcrumb/Breadcrumb.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/Breadcrumb/Breadcrumb.module.css` | `src/components/ui/Breadcrumb/Breadcrumb.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/components/ui/Breadcrumb/index.js` | `src/components/ui/Breadcrumb/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/ui/Button/Button.jsx` | `src/components/ui/Button/Button.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/Button/Button.module.css` | `src/components/ui/Button/Button.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/components/ui/Button/index.js` | `src/components/ui/Button/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/ui/ConfirmDialog/ConfirmDialog.jsx` | `src/components/ui/ConfirmDialog/ConfirmDialog.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/ConfirmDialog/ConfirmDialog.module.css` | `src/components/ui/ConfirmDialog/ConfirmDialog.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/components/ui/ConfirmDialog/index.js` | `src/components/ui/ConfirmDialog/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/ui/Dialog/Dialog.jsx` | `src/components/ui/Dialog/Dialog.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/Dialog/Dialog.module.css` | `src/components/ui/Dialog/Dialog.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/components/ui/Dialog/index.js` | `src/components/ui/Dialog/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/ui/Form/Form.jsx` | `src/components/ui/Form/Form.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/Form/FormActions.jsx` | `src/components/ui/Form/FormActions.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/Form/index.js` | `src/components/ui/Form/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/ui/Input/Input.jsx` | `src/components/ui/Input/Input.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/Input/Input.module.css` | `src/components/ui/Input/Input.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/components/ui/Input/InputField.jsx` | `src/components/ui/Input/InputField.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/Input/Textarea.jsx` | `src/components/ui/Input/Textarea.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/Input/index.js` | `src/components/ui/Input/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/ui/LoadingIndicator/LoadingIndicator.jsx` | `src/components/ui/LoadingIndicator/LoadingIndicator.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/LoadingIndicator/LoadingIndicator.module.css` | `src/components/ui/LoadingIndicator/LoadingIndicator.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/components/ui/LoadingIndicator/index.js` | `src/components/ui/LoadingIndicator/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/ui/PageHeading/PageHeading.jsx` | `src/components/ui/PageHeading/PageHeading.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/PageHeading/PageHeading.module.css` | `src/components/ui/PageHeading/PageHeading.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/components/ui/PageHeading/index.js` | `src/components/ui/PageHeading/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/ui/ReadFailure/ReadFailure.jsx` | `src/components/ui/ReadFailure/ReadFailure.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/ReadFailure/index.js` | `src/components/ui/ReadFailure/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/ui/RuntimeBoundary/RuntimeBoundary.jsx` | `src/components/ui/RuntimeBoundary/RuntimeBoundary.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/RuntimeBoundary/RuntimeBoundary.module.css` | `src/components/ui/RuntimeBoundary/RuntimeBoundary.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/components/ui/RuntimeBoundary/index.js` | `src/components/ui/RuntimeBoundary/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/ui/Select/Select.jsx` | `src/components/ui/Select/Select.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/Select/index.js` | `src/components/ui/Select/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/components/ui/Settings/SettingGroup.jsx` | `src/components/ui/Settings/SettingGroup.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/Settings/SettingRow.jsx` | `src/components/ui/Settings/SettingRow.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/components/ui/Settings/Settings.module.css` | `src/components/ui/Settings/Settings.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/components/ui/Settings/index.js` | `src/components/ui/Settings/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |

### config

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `src/config/http.config.js` | `src/config/http.config.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/config/route.constants.js` | `src/config/route.constants.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/config/routes.config.js` | `src/config/routes.config.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/config/runtime.js` | `src/config/runtime.config.ts` | MOVE | local runtime settings |
| `src/config/session.config.js` | `src/config/session.config.ts` | MIGRATE | typed module; preserve responsibility and check callers |

### core

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `src/core/browser/download.js` | `src/core/browser/download.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/core/http/api.js` | `src/core/http/api.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/core/http/contract.js` | `src/core/http/contract.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/core/http/error.js` | `src/core/http/error.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/core/http/request.js` | `src/core/http/request.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/core/http/transport.js` | `src/core/http/transport.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/core/i18n/date.js` | `src/core/i18n/date.ts` | PILOT | i18next parity evaluation; remove displaced custom engine only after migration |
| `src/core/i18n/format.js` | `src/core/i18n/format.ts` | PILOT | i18next parity evaluation; remove displaced custom engine only after migration |
| `src/core/i18n/index.js` | `src/core/i18n/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/core/i18n/locale.js` | `src/core/i18n/locale.ts` | PILOT | i18next parity evaluation; remove displaced custom engine only after migration |
| `src/core/i18n/message.js` | `src/core/i18n/message.ts` | PILOT | i18next parity evaluation; remove displaced custom engine only after migration |
| `src/core/i18n/react.js` | `src/core/i18n/i18nHooks.ts` | PILOT | React adapter; i18next decision pending |
| `src/core/i18n/resource-types.d.ts` | `src/core/i18n/resourceTypes.d.ts` | PILOT | resource typing; infer if possible |
| `src/core/i18n/resource.js` | `src/core/i18n/resource.ts` | PILOT | i18next parity evaluation; remove displaced custom engine only after migration |
| `src/core/i18n/store.js` | `src/core/i18n/store.ts` | PILOT | i18next parity evaluation; remove displaced custom engine only after migration |
| `src/core/preferences/index.js` | `src/core/preferences/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/core/preferences/react.js` | `src/core/preferences/preferenceHooks.ts` | MOVE | React adapter |
| `src/core/preferences/store.js` | `src/core/preferences/store.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/core/security/auth-links.js` | `src/core/security/authLinks.ts` | MOVE | typed module; preserve responsibility and check callers |
| `src/core/security/mfa-enrollment.js` | `src/core/security/mfaEnrollment.ts` | MOVE | typed module; preserve responsibility and check callers |
| `src/core/security/mfa-factor.js` | `src/core/security/mfaFactor.ts` | MOVE | typed module; preserve responsibility and check callers |
| `src/core/security/mfa-login.js` | `src/core/security/mfaLogin.ts` | MOVE | typed module; preserve responsibility and check callers |
| `src/core/security/password.js` | `src/core/security/password.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/core/security/registration-proof.js` | `src/core/security/registrationProof.ts` | MOVE | typed module; preserve responsibility and check callers |
| `src/core/session/remembered-accounts.js` | `src/core/session/rememberedAccounts.ts` | MOVE | typed module; preserve responsibility and check callers |
| `src/core/session/session-store.js` | `src/core/session/sessionStorage.ts` | MOVE | metadata/selection storage, not credential store |
| `src/core/session/session.js` | `src/core/session/sessionRuntime.ts` | MOVE | server verification runtime |
| `src/core/session/team-selection.js` | `src/core/session/teamSelection.ts` | REVIEW | tab-local selection is UI metadata, not permission |
| `src/core/validation/identity.js` | `src/schemas/identity.form.schema.ts` | PILOT | RHF/Zod form schema; consolidate with domain schema if same owner |
| `src/core/validation/profile.js` | `src/schemas/profile.form.schema.ts` | PILOT | RHF/Zod form schema; consolidate with domain schema if same owner |
| `src/core/validation/server-errors.js` | `src/core/validation/serverErrors.ts` | REVIEW | preserve operation-scoped errors with RHF |
| `src/core/validation/text.js` | `src/core/validation/text.ts` | MOVE | shared Unicode/UTF-8 measurement; not duplicated limits |
| `src/core/validation/workspace.js` | `src/schemas/workspace.form.schema.ts` | PILOT | RHF/Zod form schema; consolidate with domain schema if same owner |

### hooks

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `src/hooks/useAccountRead.js` | `src/hooks/useAccountRead.ts` | PILOT | RTK Query ordinary reads; keep scoped sensitive reads if justified |
| `src/hooks/useAccountScope.js` | `src/hooks/useAccountScope.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/hooks/useAction.js` | `src/hooks/useAction.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/hooks/useCountdown.js` | `src/hooks/useCountdown.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/hooks/useEmailChange.js` | `src/hooks/useEmailChange.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/hooks/useFormValidation.js` | `src/hooks/useFormValidation.ts` | PILOT | RHF/Zod replacement candidate; remove when migrated |
| `src/hooks/useGoogleConnection.js` | `src/hooks/useGoogleConnection.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/hooks/useHealth.js` | `src/hooks/useHealth.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/hooks/useMFAStatus.js` | `src/hooks/useMFAStatus.ts` | PILOT | MFA snapshot freshness; do not replace with stale cache |
| `src/hooks/useMountedRef.js` | `src/hooks/useMountedRef.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/hooks/usePasswordRecovery.js` | `src/hooks/usePasswordRecovery.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/hooks/usePrimaryLogin.js` | `src/hooks/usePrimaryLogin.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/hooks/useRegistration.js` | `src/hooks/useRegistration.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/hooks/useRouteAction.js` | `src/hooks/useRouteAction.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/hooks/useScopedRead.js` | `src/hooks/useScopedRead.ts` | PILOT | RTK Query ordinary reads; preserve scope guards for sensitive reads |
| `src/hooks/useSessionRuntime.js` | `src/hooks/useSessionRuntime.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/hooks/useStepUp.js` | `src/hooks/useStepUp.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/hooks/verification-request.js` | `src/app/authentication/verificationRequest.ts` | MOVE | pure verification capture functions not a hook; validate all callers |

### layouts

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `src/layouts/AuthLayout/AuthLayout.jsx` | `src/layouts/AuthLayout/AuthLayout.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/layouts/AuthLayout/AuthLayout.module.css` | `src/layouts/AuthLayout/AuthLayout.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/layouts/AuthLayout/ProductShowcase/ProductShowcase.jsx` | `src/layouts/AuthLayout/ProductShowcase/ProductShowcase.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/layouts/AuthLayout/ProductShowcase/ProductShowcase.module.css` | `src/layouts/AuthLayout/ProductShowcase/ProductShowcase.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/layouts/AuthLayout/ProductShowcase/index.js` | `src/layouts/AuthLayout/ProductShowcase/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/layouts/AuthLayout/ProductShowcase/useSceneController.js` | `src/layouts/AuthLayout/ProductShowcase/useSceneController.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/layouts/AuthLayout/index.js` | `src/layouts/AuthLayout/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/layouts/AuthLayout/presentation.js` | `src/layouts/AuthLayout/authPresentation.ts` | REVIEW | shell presentation only; remove unused compatibility |
| `src/layouts/PageFrame/PageFrame.jsx` | `src/layouts/PageFrame/PageFrame.tsx` | REVIEW | extract PageFeedback/usePageCopy only if public owners remain |
| `src/layouts/PageFrame/PageFrame.module.css` | `src/layouts/PageFrame/PageFrame.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/layouts/PageFrame/copy.js` | `src/layouts/PageFrame/usePageCopy.ts` | MERGE | move copy-key helper into actual consumer module or keep private shared helper if needed |
| `src/layouts/PageFrame/index.js` | `src/layouts/PageFrame/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/layouts/WorkspaceLayout/WorkspaceLayout.jsx` | `src/layouts/WorkspaceLayout/WorkspaceLayout.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/layouts/WorkspaceLayout/WorkspaceLayout.module.css` | `src/layouts/WorkspaceLayout/WorkspaceLayout.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/layouts/WorkspaceLayout/context.js` | `src/layouts/WorkspaceLayout/workspace.context.ts` | MOVE | workspace context |
| `src/layouts/WorkspaceLayout/index.js` | `src/layouts/WorkspaceLayout/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |

### redux

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `src/redux/hooks.js` | `src/redux/hooks.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/redux/slices/authentication.slice.js` | `src/redux/slices/authentication.slice.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/redux/slices/navigation.slice.js` | `src/redux/slices/navigation.slice.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/redux/slices/operation.slice.js` | `src/redux/slices/operation.slice.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/redux/slices/session.slice.js` | `src/redux/slices/session.slice.ts` | MIGRATE | typed module; preserve responsibility and check callers |
| `src/redux/store.js` | `src/redux/store.ts` | MIGRATE | typed module; preserve responsibility and check callers |

### routes

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `src/routes/compose.jsx` | `src/routes/routeRendering.tsx` | REVIEW | guard/compile/render ownership; split only if independent |
| `src/routes/context.js` | `src/routes/navigation.context.ts` | MOVE | navigation contract |
| `src/routes/index.jsx` | `src/routes/AppRoutes.tsx` | MOVE | actual component, not a barrel |
| `src/routes/load.js` | `src/routes/routeLoading.ts` | REVIEW | preserve preload/deferred/provider boundaries |
| `src/routes/location.js` | `src/routes/routeLocation.ts` | MOVE | URL mapping |
| `src/routes/pages.js` | `src/routes/routeMetadata.ts` | REVIEW | derived route metadata; remove compatibility exports after caller checks |
| `src/routes/private.routes.jsx` | `src/routes/private.routes.ts` | REVIEW | declaration only; migrate lazy render entry without losing group boundary |
| `src/routes/public-entry.js` | `src/routes/publicEntry.ts` | MOVE | public URL helpers |
| `src/routes/public.routes.jsx` | `src/routes/public.routes.ts` | REVIEW | declaration only; migrate lazy render entry without losing group boundary |
| `src/routes/useRouteNavigation.js` | `src/routes/useRouteNavigation.ts` | MIGRATE | typed module; preserve responsibility and check callers |

### services

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `src/services/accountService.js` | `src/services/accountService.ts` | PILOT | retain non-cacheable operations; migrate ordinary endpoints into redux/api; delete replaced wrappers |
| `src/services/authService.js` | `src/services/authService.ts` | PILOT | retain non-cacheable operations; migrate ordinary endpoints into redux/api; delete replaced wrappers |
| `src/services/contracts/account.contract.js` | `src/schemas/account.schema.ts` | PILOT | Zod runtime schema + inferred type; preserve exact wire invariants; retire old decoder only after parity |
| `src/services/contracts/auth.contract.js` | `src/schemas/auth.schema.ts` | PILOT | Zod runtime schema + inferred type; preserve exact wire invariants; retire old decoder only after parity |
| `src/services/contracts/mfa.contract.js` | `src/schemas/mfa.schema.ts` | PILOT | Zod runtime schema + inferred type; preserve exact wire invariants; retire old decoder only after parity |
| `src/services/contracts/notification.contract.js` | `src/schemas/notification.schema.ts` | PILOT | Zod runtime schema + inferred type; preserve exact wire invariants; retire old decoder only after parity |
| `src/services/contracts/session.contract.js` | `src/schemas/session.schema.ts` | PILOT | Zod runtime schema + inferred type; preserve exact wire invariants; retire old decoder only after parity |
| `src/services/contracts/workspace.contract.js` | `src/schemas/workspace.schema.ts` | PILOT | Zod runtime schema + inferred type; preserve exact wire invariants; retire old decoder only after parity |
| `src/services/mfaService.js` | `src/services/mfaService.ts` | PILOT | retain non-cacheable operations; migrate ordinary endpoints into redux/api; delete replaced wrappers |
| `src/services/notificationService.js` | `src/services/notificationService.ts` | PILOT | retain non-cacheable operations; migrate ordinary endpoints into redux/api; delete replaced wrappers |
| `src/services/publicProfileService.js` | `src/services/publicProfileService.ts` | PILOT | retain non-cacheable operations; migrate ordinary endpoints into redux/api; delete replaced wrappers |
| `src/services/sessionService.js` | `src/services/sessionService.ts` | PILOT | retain non-cacheable operations; migrate ordinary endpoints into redux/api; delete replaced wrappers |
| `src/services/workspaceService.js` | `src/services/workspaceService.ts` | PILOT | retain non-cacheable operations; migrate ordinary endpoints into redux/api; delete replaced wrappers |

### styles

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `src/styles/global.css` | `src/styles/global.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/styles/index.css` | `src/styles/index.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/styles/themes/dark.css` | `src/styles/themes/dark.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/styles/themes/light.css` | `src/styles/themes/light.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/styles/tokens.css` | `src/styles/tokens.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/styles/utilities.css` | `src/styles/utilities.css` | KEEP | existing resource, style, tooling or vendor artifact |

### vendor

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `src/vendor/qrcode.LICENSE` | `src/vendor/qrcode.LICENSE` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/vendor/qrcode.mjs` | `src/vendor/qrcode.mjs` | KEEP | existing resource, style, tooling or vendor artifact |

### views

| Current | Target / provisional destination | Action | Reason / gate |
|---|---|---|---|
| `src/views/account/AccountData/AccountData.jsx` | `src/views/account/AccountData/AccountData.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/account/AccountData/index.js` | `src/views/account/AccountData/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/account/AccountDataDialog/AccountDataDialog.jsx` | `src/views/account/AccountDataDialog/AccountDataDialog.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/account/AccountDataDialog/AccountDataDialog.module.css` | `src/views/account/AccountDataDialog/AccountDataDialog.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/account/AccountDataDialog/index.js` | `src/views/account/AccountDataDialog/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/account/AccountSettings/AccountSettings.jsx` | `src/views/account/AccountSettings/AccountSettings.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/account/AccountSettings/AccountSettings.module.css` | `src/views/account/AccountSettings/AccountSettings.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/account/AccountSettings/index.js` | `src/views/account/AccountSettings/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/account/ChangeEmail/ChangeEmail.jsx` | `src/views/account/ChangeEmail/ChangeEmail.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/account/ChangeEmail/ChangeEmailForm.jsx` | `src/views/account/ChangeEmail/ChangeEmailForm.tsx` | REVIEW | cross-route consumers; coherent form contract |
| `src/views/account/ChangeEmail/index.js` | `src/views/account/ChangeEmail/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/account/ChangePassword/ChangePassword.jsx` | `src/views/account/ChangePassword/ChangePassword.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/account/ChangePassword/index.js` | `src/views/account/ChangePassword/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/account/DeleteAccount/DeleteAccount.jsx` | `src/views/account/DeleteAccount/DeleteAccount.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/account/DeleteAccount/index.js` | `src/views/account/DeleteAccount/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/account/EmailMailboxSent/EmailMailboxSent.jsx` | `src/views/account/EmailMailboxSent/EmailMailboxSent.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/account/EmailMailboxSent/index.js` | `src/views/account/EmailMailboxSent/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/account/EmailSent/EmailSent.jsx` | `src/views/account/EmailSent/EmailSent.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/account/EmailSent/index.js` | `src/views/account/EmailSent/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/account/MailboxChangeEmail/MailboxChangeEmail.jsx` | `src/views/account/MailboxChangeEmail/MailboxChangeEmail.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/account/MailboxChangeEmail/index.js` | `src/views/account/MailboxChangeEmail/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/account/MailboxEmailSent/MailboxEmailSent.jsx` | `src/views/account/MailboxEmailSent/MailboxEmailSent.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/account/MailboxEmailSent/index.js` | `src/views/account/MailboxEmailSent/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/account/Notifications/Notifications.jsx` | `src/views/account/Notifications/Notifications.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/account/Notifications/Notifications.module.css` | `src/views/account/Notifications/Notifications.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/account/Notifications/index.js` | `src/views/account/Notifications/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/account/Profile/Profile.jsx` | `src/views/account/Profile/Profile.tsx` | REVIEW | separate Onboarding view if shared schema/actions suffice |
| `src/views/account/Profile/Profile.module.css` | `src/views/account/Profile/Profile.module.css` | REVIEW | retain shared tokens; move onboarding-only styles if separated |
| `src/views/account/Profile/index.js` | `src/views/account/Profile/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/account/PublicProfile/PublicProfile.jsx` | `src/views/account/PublicProfile/PublicProfile.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/account/PublicProfile/PublicProfile.module.css` | `src/views/account/PublicProfile/PublicProfile.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/account/PublicProfile/index.js` | `src/views/account/PublicProfile/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/account/components/ProfileCover/ProfileCover.jsx` | `src/views/account/components/ProfileCover/ProfileCover.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/account/components/ProfileCover/ProfileCover.module.css` | `src/views/account/components/ProfileCover/ProfileCover.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/account/components/ProfileCover/index.js` | `src/views/account/components/ProfileCover/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/ContinueAccount/ContinueAccount.jsx` | `src/views/auth/ContinueAccount/ContinueAccount.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/ContinueAccount/ContinueAccount.module.css` | `src/views/auth/ContinueAccount/ContinueAccount.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/auth/ContinueAccount/index.js` | `src/views/auth/ContinueAccount/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/ForgotPassword/ForgotPassword.jsx` | `src/views/auth/ForgotPassword/ForgotPassword.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/ForgotPassword/index.js` | `src/views/auth/ForgotPassword/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/Loading/Loading.jsx` | `src/views/auth/Loading/Loading.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/Loading/index.js` | `src/views/auth/Loading/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/MFALogin/MFALogin.jsx` | `src/views/auth/MFALogin/MFALogin.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/MFALogin/index.js` | `src/views/auth/MFALogin/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/RecoverySent/RecoverySent.jsx` | `src/views/auth/RecoverySent/RecoverySent.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/RecoverySent/index.js` | `src/views/auth/RecoverySent/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/RegistrationCode/RegistrationCode.jsx` | `src/views/auth/RegistrationCode/RegistrationCode.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/RegistrationCode/RegistrationCode.module.css` | `src/views/auth/RegistrationCode/RegistrationCode.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/auth/RegistrationCode/index.js` | `src/views/auth/RegistrationCode/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/RegistrationLink/RegistrationLink.jsx` | `src/views/auth/RegistrationLink/RegistrationLink.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/RegistrationLink/index.js` | `src/views/auth/RegistrationLink/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/RegistrationVerified/RegistrationVerified.jsx` | `src/views/auth/RegistrationVerified/RegistrationVerified.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/RegistrationVerified/index.js` | `src/views/auth/RegistrationVerified/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/ResetPassword/ResetPassword.jsx` | `src/views/auth/ResetPassword/ResetPassword.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/ResetPassword/index.js` | `src/views/auth/ResetPassword/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/ReturnToSignIn/ReturnToSignIn.jsx` | `src/views/auth/ReturnToSignIn/ReturnToSignIn.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/ReturnToSignIn/index.js` | `src/views/auth/ReturnToSignIn/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/SignIn/SignIn.jsx` | `src/views/auth/SignIn/SignIn.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/SignIn/SignIn.module.css` | `src/views/auth/SignIn/SignIn.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/auth/SignIn/index.js` | `src/views/auth/SignIn/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/SignInTimeout/SignInTimeout.jsx` | `src/views/auth/SignInTimeout/SignInTimeout.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/SignInTimeout/SignInTimeout.module.css` | `src/views/auth/SignInTimeout/SignInTimeout.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/auth/SignInTimeout/index.js` | `src/views/auth/SignInTimeout/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/SignUp/SignUp.jsx` | `src/views/auth/SignUp/SignUp.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/SignUp/SignUp.module.css` | `src/views/auth/SignUp/SignUp.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/auth/SignUp/index.js` | `src/views/auth/SignUp/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/auth/components/GoogleSignInButton/GoogleSignInButton.jsx` | `src/views/auth/components/GoogleSignInButton/GoogleSignInButton.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/auth/components/GoogleSignInButton/GoogleSignInButton.module.css` | `src/views/auth/components/GoogleSignInButton/GoogleSignInButton.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/auth/components/GoogleSignInButton/index.js` | `src/views/auth/components/GoogleSignInButton/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/security/ActiveSessions/ActiveSessions.jsx` | `src/views/security/ActiveSessions/ActiveSessions.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/security/ActiveSessions/ActiveSessions.module.css` | `src/views/security/ActiveSessions/ActiveSessions.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/security/ActiveSessions/index.js` | `src/views/security/ActiveSessions/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/security/AuthorizedApps/AuthorizedApps.jsx` | `src/views/security/AuthorizedApps/AuthorizedApps.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/security/AuthorizedApps/index.js` | `src/views/security/AuthorizedApps/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/security/GoogleConnection/GoogleConnection.jsx` | `src/views/security/GoogleConnection/GoogleConnection.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/security/GoogleConnection/index.js` | `src/views/security/GoogleConnection/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/security/MFAEnrollment/MFAEnrollment.jsx` | `src/views/security/MFAEnrollment/MFAEnrollment.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/security/MFAEnrollment/index.js` | `src/views/security/MFAEnrollment/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/security/MFAManagement/MFAManagement.jsx` | `src/views/security/MFAManagement/MFAManagement.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/security/MFAManagement/index.js` | `src/views/security/MFAManagement/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/security/MFASettings/MFASettings.jsx` | `src/views/security/MFASettings/MFASettings.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/security/MFASettings/MFASettings.module.css` | `src/views/security/MFASettings/MFASettings.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/security/MFASettings/index.js` | `src/views/security/MFASettings/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/security/components/AuthenticatorQR/AuthenticatorQR.jsx` | `src/views/security/components/AuthenticatorQR/AuthenticatorQR.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/security/components/AuthenticatorQR/index.js` | `src/views/security/components/AuthenticatorQR/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/security/components/RecoveryCodes/RecoveryCodes.jsx` | `src/views/security/components/RecoveryCodes/RecoveryCodes.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/security/components/RecoveryCodes/index.js` | `src/views/security/components/RecoveryCodes/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/security/components/SessionExpiredDialog/SessionExpiredDialog.jsx` | `src/views/security/components/SessionExpiredDialog/SessionExpiredDialog.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/security/components/SessionExpiredDialog/SessionExpiredDialog.module.css` | `src/views/security/components/SessionExpiredDialog/SessionExpiredDialog.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/security/components/SessionExpiredDialog/index.js` | `src/views/security/components/SessionExpiredDialog/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/security/components/StepUpFields/StepUpFields.jsx` | `src/views/security/components/StepUpFields/StepUpFields.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/security/components/StepUpFields/index.js` | `src/views/security/components/StepUpFields/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/security/components/StepUpFields/useSensitiveAction.jsx` | `src/views/security/components/StepUpFields/useSensitiveAction.tsx` | REVIEW | contains JSX today; move to .ts only if UI ownership is separated |
| `src/views/teams/CreateTeam/CreateTeam.jsx` | `src/views/teams/CreateTeam/CreateTeam.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/teams/CreateTeam/CreateTeam.module.css` | `src/views/teams/CreateTeam/CreateTeam.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/teams/CreateTeam/index.js` | `src/views/teams/CreateTeam/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/teams/LeaveTeam/LeaveTeam.jsx` | `src/views/teams/LeaveTeam/LeaveTeam.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/teams/LeaveTeam/LeaveTeam.module.css` | `src/views/teams/LeaveTeam/LeaveTeam.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/teams/LeaveTeam/index.js` | `src/views/teams/LeaveTeam/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/teams/TeamAccess/TeamAccess.jsx` | `src/views/teams/TeamAccess/TeamAccess.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/teams/TeamAccess/index.js` | `src/views/teams/TeamAccess/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/teams/TeamList/TeamList.jsx` | `src/views/teams/TeamList/TeamList.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/teams/TeamList/TeamList.module.css` | `src/views/teams/TeamList/TeamList.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/teams/TeamList/index.js` | `src/views/teams/TeamList/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/teams/TeamMembers/TeamMembers.jsx` | `src/views/teams/TeamMembers/TeamMembers.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/teams/TeamMembers/TeamMembers.module.css` | `src/views/teams/TeamMembers/TeamMembers.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/teams/TeamMembers/index.js` | `src/views/teams/TeamMembers/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/teams/TeamPage/TeamPage.jsx` | `src/views/teams/TeamPage/TeamPage.tsx` | REVIEW | team read/admission and mutation owners; preserve grants |
| `src/views/teams/TeamPage/index.js` | `src/views/teams/TeamPage/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/teams/TeamProfile/TeamProfile.jsx` | `src/views/teams/TeamProfile/TeamProfile.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/teams/TeamProfile/TeamProfile.module.css` | `src/views/teams/TeamProfile/TeamProfile.module.css` | KEEP | existing resource, style, tooling or vendor artifact |
| `src/views/teams/TeamProfile/index.js` | `src/views/teams/TeamProfile/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/teams/components/TeamReauthentication/TeamReauthentication.jsx` | `src/views/teams/components/TeamReauthentication/TeamReauthentication.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/teams/components/TeamReauthentication/index.js` | `src/views/teams/components/TeamReauthentication/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |
| `src/views/workspaces/PersonalWorkspace/PersonalWorkspace.jsx` | `src/views/workspaces/PersonalWorkspace/PersonalWorkspace.tsx` | MIGRATE | typed component/module; preserve UI and behavior |
| `src/views/workspaces/PersonalWorkspace/index.js` | `src/views/workspaces/PersonalWorkspace/index.ts` | REVIEW | retain only deliberate public re-export with real consumers |

## Planned additions (not yet present)

| Path | Condition |
|---|---|
| `tsconfig.json` | required; also replaces jsconfig |
| `eslint.config.js` | tooling entry; version/config style from installed dependencies |
| `.prettierrc.json` | format owner |
| `.prettierignore` | exclude generated/vendor output |
| `package-lock.json` | required generated npm lockfile |
| `src/vite-env.d.ts` | only if needed for Vite/CSS module typings |
| `src/redux/api/baseApi.ts` | RTK Query pilot; one API slice/baseQuery for same backend |
| `src/redux/api/notification.api.ts` | first ordinary server-state pilot |
| `src/redux/api/account.api.ts` | conditional domain endpoint injection |
| `src/redux/api/workspace.api.ts` | conditional domain endpoint injection |
| `src/views/auth/Onboarding/Onboarding.tsx` | conditional distinct screen |
| `src/views/auth/Onboarding/index.ts` | conditional public entry |
| `src/layouts/PageFrame/PageFeedback.tsx` | conditional extraction from PageFrame |
| `src/layouts/PageFrame/usePageCopy.ts` | conditional extraction; mapped from copy.js above |

## Migration control

- Foundation: TS compiler, alias, lint/format and reproducible lockfile before path renames. Do not rename the entire tree in one commit.
- Core/Redux: migrate dependency leaves and typed boundaries; preserve explicit session transport, proof lifecycle and scoped concurrency.
- Ordinary server state: notification pilot first, then account/workspace where appropriate; no parallel permanent service/query wrappers or proof cache.
- Forms/contracts: one schema per responsibility, use inferred types, preserve Go wire invariants and error localization. Separate form schema from response schema only where shapes differ.
- Routes/layouts/views: direct route bindings and a clear rendering owner; preserve lazy boundaries, browser history, provider lifetime and session guards. Split onboarding/profile and PageFrame only after caller review.
- Cleanup: audit 73 existing entry files; remove unnecessary indexes, old validation/read infrastructure and unused exports after actual caller migration. No broad barrel or arbitrary new folder.
- Acceptance: reconcile every baseline path against actual final tree (kept/moved/merged/replaced/removed plus commit); list added paths, run typecheck/lint/build and existing checks when available; manually verify product flows. No acceptance claim from this inventory alone.
