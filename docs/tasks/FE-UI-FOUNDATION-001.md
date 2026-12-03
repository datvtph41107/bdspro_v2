# FE-UI-FOUNDATION-001 — Native-first UI contract

Reference: Lumi-CT client at e3aa365c82295c44363697e39b97aceb43b08c49. Adopt readable component callsites, not its manually enumerated native props, event deletion for disabled buttons, or form-context coupling.

## Canonical contract

- Button renders button; default type is button deliberately (prevent accidental submission). Explicit type=submit/reset retains native behavior. All native props/ref/event handlers pass through. Variants and size are mutually exclusive; loading disables the actual button and sets aria-busy. Icon slots accept React nodes; decorative icons should be aria-hidden.
- Input, Checkbox, Radio, Textarea and Select render the corresponding native control. Checkbox/Radio fix only type and share Input's styling and props; do not convert event payloads into values or coerce number input. Keep native labels, fieldsets and legends. Choice inputs use checked/defaultChecked and name as normal.
- Form is a native form with no implicit layout, validation, submit interception or action URL alias. Use onSubmit, action, method, noValidate and className as on HTML. FormActions is optional composition (not a second form) with submitLabel, busy, disabled, variant, onBack and optional children between submit and back. All submit guards remain in the feature.
- InputField is a presentation composition with as="input" (default), as="textarea" or as="select". Owns label/id, description/error and aria-describedby. Native attrs go to the actual control, not a container. Select children remain native options. A labelAction is a sibling of label (never an interactive element inside a label). NewPasswordField uses this composition and receives the form's issue; no second password validation state.
- Anchor renders a native anchor, preserving href/target/download/rel and navigation (including public entry reload). For target=_blank remove opener and add noopener. React Router navigation stays in application navigation. A button styled as link still performs an action; never fake disabled navigation by removing an onClick.
- Keep semantic HTML sections, headings, paragraphs, labels, fieldset, legend, tables, SVG and options; no generic tag-wrapping library. UI primitives must not import service, session or domain policy. FormActions uses common locale text only.
- JSDoc native React prop types preserve JSX and provide editor autocomplete with dev-only @types/react. No full TypeScript conversion, new runtime dependency, new form library, or parallel legacy aliases.

## Migration and audit

- [x] Inspect 107 existing frontend/src JSX files for raw button/input/textarea/select/form/anchor tags, old Form and choice input usage.
- [x] Button, Input/Checkbox/Radio, Textarea, Select, Form and Anchor native contract.
- [x] Replace 8 old Form action configurations and 16 direct form tags; preserve native onSubmit, handlers, layout classes, proof/authorization gates and noValidate where already used.
- [x] Replace 9 checkbox and 3 radio JSX callsites with named primitives, keep label/group semantics.
- [x] Canonicalize select fields and multiline InputField; remove duplicate AccountEmailField, NewPasswordField presentation CSS and unused password hint/error locale branch.
- [x] Use Button loading and icon slots in actual consumers; remove sign-in-only spinner styling.
- [x] Native anchor contract for existing JSX links.
- [ ] Full Vite compilation, visual and browser interaction acceptance; editor type diagnostics and dependency lockfile generation. The existing architecture guard is updated to enforce exact native element ownership and reject old form/choice/field aliases. No new test suite or CI and no tests run.

No backend, session TTL, database schema or API change. This is a source refactor; do not infer improved measured render performance or complete runtime verification. The development-only component showcase lives outside src at frontend/dev/components/index.html. It uses the real public component exports and shared styles, has no application services and is not referenced by the production entry. Vite's default production build remains index.html only. Runtime acceptance remains pending.

Final source audit: 108 JSX files (35 added/modified and 73 unchanged) inspected for remaining raw control tags and retired consumer APIs. Relative imports checked in all 35 changed JSX files. This is lexical/static review, not a JSX compilation or DOM test.

## Follow-up — developer showcase and accessibility

- [x] Add standalone development component showcase at /dev/components/index.html (Vite dev server only). Inspect button variants, sizes, icons, loading, field errors, native ref/events, choices, native submission and theme states without backend data.
- [x] Deduplicate aria-describedby ID references and preserve numeric description content; protect case-insensitive _blank targets in Anchor.
- [ ] Browser interaction and production artifact acceptance; no test or CI changes in this follow-up.

## Visual refinement — preserve original brand

- Restore the original primary #CE481B, hover #AF3913, brand orange #FF6C37 and blue auth link #1769AA. Keep the original auth gradient endpoints #F9F9F9 and #FAE8BF with a later transition and a light cream intermediate stop. Restore original team identity hues.
- Use bright neutral surfaces, subtle structural borders, thinner-looking shadows, shared control typography and a distinct outline-button border. Keep text control borders legible and keyboard focus visible; do not lower text opacity to achieve a thin aesthetic.
- Remove sign-in-only input radius and choice sizing overrides and duplicate theme shadow defaults. No runtime dependency, routing, backend, test or CI changes.
- Independent lexical audit at 99593749: all 108 production JSX files scanned for native control ownership, obsolete form/choice/field contracts and unresolved relative import paths; zero findings in those checks. This is not a build, type or browser verification.

## Postman reference — color and control states

- Map the supplied Postman palette onto existing BDSPro semantic tokens. Bright primary #FF6C37, blue interaction #0265D2, light blue focus #74AEF6, red field border #EB2013 and error text #CF2C20. Retain the existing auth background gradient.
- Deliberate contrast deviations: dark text #151515 on light-theme primary buttons (white on #FF6C37 does not meet 4.5:1); text-control default border #949494 and inner focus edge #4E87CB are stronger than the reference. Preserve white text on destructive buttons and dark-theme primary. No assertion of complete accessibility conformance.
- Shared text-control focus uses the existing 1px border and a flush 1px shadow, no offset outline. Invalid state overrides focus color; disabled/readonly states use dedicated border tokens. Native choices and keyboard buttons/links retain focus outlines; forced-colors mode restores an outline for text controls.
- Control radius 4px and base desktop height 32px; shared typography and layout consume foundation tokens. Remove duplicate focus selectors from global text controls and workspace header. No form validation, session or backend change. Browser/build acceptance remains pending.

## FE-UI-008 / FE-UI-009 — canonical ownership follow-up

- [x] Consolidate native modal lifecycle, Escape handling and shared shell/backdrop styling in Dialog. Migrate ConfirmDialog, AccountDataDialog and SessionExpiredDialog without moving domain mutations or session policy into UI. Feature CSS retains intentional size and content layout differences; base styles use low specificity.
- [x] Remove redundant workspace root-token rebindings and field style overrides across Auth, Account and Teams. Lower stack utility specificity; InputField owns label and hint presentation. Use InputField for readonly team URL, ordinary content for unavailable favicon upload.
- [x] Add public entry points for RuntimeBoundary and ConfirmDialog, migrate external JSX consumers to the public module entries, and document composed component props with JSDoc. Lexical audit of 109 production JSX files at d5d07b55 found five remaining direct cross-directory UI implementation imports; migrated all five in this follow-up. Native dialog/showModal found only in Dialog.jsx in that audit.
- [x] Verify relative import path existence for 16 changed/new JSX and index files at d5d07b55. This is a source-level check only.
- [ ] Remaining FE-UI-008/009: comprehensive dead-selector/callsite analysis (including dynamic class names), intentional scoped palette/token ownership, dialog and field visual/keyboard behavior and editor type diagnostics. Keep product palette unchanged.
- [ ] FE-UI-010/011: validation and state ownership audit remains a separate bounded change; no API/session policy change in this phase.
- [ ] FE-UI-012/013/014: visual consistency, reproducible dependency installation, build and manual acceptance at the end of the implementation session. No new tests, test edits or CI changes.

## FE-UI-010 / FE-UI-011 — validation and scoped read ownership

- [x] Add canonical form.field(name) bindings (error/onBlur), form.message(name) for special compositions, and form.valid for derived local validity. i18n lookup and touched/submitted/reset lifecycle owned by useFormValidation; values, change handlers, server error clearing and submission stay in features. Existing server-error precedence and submit semantics retained.
- [x] Migrate 18 auth/account/team/security consumer modules; preserve explicit conditional field presentation in AccountSettings and radio-group error in Profile. FactorField delegates feedback to the parent when supplied and uses the same hook only in standalone mode; factor switch remounts the field.
- [x] Share UTF-8 byte and Unicode code-point measurement; share password byte limit within identity/security. Bio and tagline counters import their respective domain limit and count trimmed values, consistent with existing validation. No merging distinct domain name rules or changing backend validation limits.
- [x] Consolidate three duplicated mounted-view MFA status reads in useMFAStatus (AccountSettings, TeamMembers, LeaveTeam), with per-consumer session/action scope, abort cleanup, fresh reads on retry/transfer selection, and null status for obsolete scope. Credentials, mutation policy, and explicit authorization gates remain feature/server-owned. Existing route-level useStepUp retains its stricter selection/page ref and proof contract; do not replace with generic reader.
- [ ] Audit other async reads, derived state, server error mapping and remaining CSS/token/selector ownership. No claim of full FE-UI-008 through 011 completion.
- [ ] Production compilation, type diagnostics, keyboard/visual and browser runtime acceptance remain pending. No new/modified tests, CI or dependencies.

## FE-UI-011 — scoped read and authentication flow scope

- [x] Extract useScopedRead as the owner of read-only attempt identity, cancellation, pending/result/failure state and explicit refresh. On committed scope changes, including A -> B -> A, obsolete results are not rendered; a layout cleanup invalidates the attempt before passive request cleanup. No cache or automatic mutation retry.
- [x] Migrate useAccountRead, useMFAStatus, AccountSettings membership read and AccountData security history read. Preserve route-level sameRecord/pageRef guards and lazy service loading; mounted view reads remain bound to their existing keyed parents. Preserve deletion gate until membership is loaded. Security-history errors now use canonical requestErrorMessage, including timeout classification, rather than direct error.message mapping. Export POST remains independent.
- [x] Extract captureAuthFlowScope from Google connection, email change and primary login. Preserve each caller's original revision invalidation, explicit origin, null-session semantics and proof consumption. Do not collapse recovery/registration into a generic proof manager.
- [ ] Remaining: review team route read/access-grant orchestration separately (not a pure read), session runtime/context fan-out, other mounted mutation continuations, CSS dead selectors/tokens and build reproducibility. Do not treat source inspection as runtime verification.
- [ ] Final acceptance remains pending; no changes to tests, CI, dependencies, backend API or palette.

## FE-UI-011 — workspace and mounted continuations

- [x] TeamRoutes now derives loading/list/detail/failure from one revision-scoped result. Guard reads and mutations with mounted, selected-record, page and team ID scope. Check scope before acquiring team access and before applying results, including after awaits. Keep existing access-grant POST and non-owner leave behavior separate from pure read hook; propagate invalid-session errors to existing action reconciliation. The team list now becomes visible after the remembered-team label check settles, not during that check. This is an intentional atomic-snapshot tradeoff, pending browser acceptance.
- [x] PersonalWorkspace uses useScopedRead for list/detail and MFA status, derives list and detail from the active result, and scopes the rename draft to the current detail snapshot. Migrate remaining four form feedback bindings in that view. Preserve server authorization and explicit delete confirmation, no automatic mutation retry.
- [x] Extract useMountedRef from AccountData, MFAEnrollment, MFAManagement, PersonalWorkspace, TeamRoutes and useRouteAction. Layout cleanup invalidates local continuations on unmount; this does not replace session/page/proof/request scope checks.
- [ ] Retain currentTeam (selected workspace preference) and routeTeam (route-specific header metadata) as distinct UI roles. ApplicationProvider/context render profiling and remaining component/CSS token audits not completed. Dependency/build and browser acceptance remain pending. No changes to backend, palette, dependencies, test files or CI.

## FE-UI-008 / FE-UI-011 — theme alias and context ownership

- [x] Inventory all 41 tracked frontend CSS files (including development showcase) for declared tokens, var() references and selector names. Remove seven obsolete/redundant theme aliases: workspace-line, workspace-text, workspace-primary, workspace-muted, workspace-primary-hover, sidebar-surface and auth-link; replace live CSS consumers with border, text and ui-primary. Remove identical dark-theme declarations for outline-hover, focus/error rings; inherited root expressions resolve against the active palette. Preserve separate secondary/hover/brand/focus semantics and existing color values.
- [x] Remove duplicate workspace surface-row border, stack gap, inherited font declarations and repeated search-results selector. Button owns disabled appearance; drop global duplicate and redundant white-space/display declarations. Settings action owns select sizing; regional preference supplies only its intentional max-width token. Move direct group paragraph margin to Settings owner. Settings minimum control width now clamps to available width on narrow screens.
- [x] Stabilize the root AuthContext, AccountContext and ClockContext values with complete dependencies, including a stable clearProof callback. Keep navigation, session and mutation callbacks unchanged rather than memoizing with stale captures. This is an identity/ownership change, not a measured performance improvement.
- [ ] Complete dynamic-class/dead-selector and non-CSS token usage audit; current scan is lexical CSS, not a full DOM or JS analysis. Context/session render profiling, full prop-contract checks, responsive/keyboard review and production acceptance remain pending.
- [ ] FE-UI-013: repository has no tracked frontend package-lock.json and package ranges are not reproducible without a lockfile. Generate it using npm with registry access and review the exact resolution before committing; the execution environment could not resolve registry.npmjs.org and had no npm cache. Do not synthesize a lockfile or silently replace dependency versions. No tests, CI or dependency changes in this phase.

## FE-UI-008 / 009 / 012 — CSS module consumers and shared team presentation

- [x] Inspect all 34 pre-change CSS Modules against corresponding JSX consumers, including showcase, shared Input/Select and Settings. Dynamic AuthLayout health lookup accounts for ready/unavailable; w3/org matches occur inside SVG data URLs rather than selectors. No proven orphan local class was found in this bounded lexical audit. Global selector semantics, indirect references outside inspected consumers and browser coverage are separate checks.
- [x] Consolidate matching team heading/title/subtitle, section heading, member row, action group and responsive rules in views/teams/TeamLayout.module.css; five views use explicit shared class imports, retaining local layout and business state. No additional component wrapper.
- [x] InputField owns optional counter presentation, positioning alongside label or description, and aria-describedby association; Profile and TeamProfile supply domain-owned counts and limits. Accessible label no longer includes the changing bio counter. Add ConfirmDialog prop documentation; Dialog ignores native open prop because mounted modality is its own lifecycle.
- [x] Verify relative import existence for all nine changed JSX files at 495c424b; no missing paths. Static inspection only, no compilation or browser acceptance.
- [ ] Remaining: global CSS selectors and non-CSS token references, comprehensive component prop diagnostics, server validation error lifecycle, context profiling, Auth/Workspace visual acceptance, package-lock and production build. No backend, palette, dependency, test or CI changes.

## FE-UI-010 — operation-scoped server validation feedback

- [x] Centralize registration and password reset field mapping in core/validation/server-errors.js. Route and view no longer independently map a registration error code. Explicit register/reset-password action intents plus origin/current page checks prevent unrelated OAuth or proof errors from being routed to an editable field.
- [x] ApplicationProvider owns the scoped issue (operation, navigation epoch, page, selected record) and supplies derived serverErrors to AuthContext. Clear on new action/navigation and only the matching field on edit. useFormValidation.field(name, onChange) composes native change handlers with matching server-error cleanup while feature owns the value. Local validation and server-error precedence otherwise unchanged.
- [x] ResetPassword now presents password_blocked (and local invalid_new_password guard) on the password field. Checked password_recovery.go: password_blocked is returned before the password mutation and reset-link consumption; invalid_request remains generic because it can describe multiple request fields. Both locales already contain the mapped keys. Other proof, credential, timeout, session, and rate-limit errors retain application-level policy. Change-password and mailbox-change errors remain form-level pending review of proof consumption and credential clearing.
- [x] AccountData export and ApplicationProvider fallback use requestErrorMessage; SignIn clears only credential feedback with functional state update. No changes to backend, security policy, API or locale resources.
- [x] Relative import existence checked for all 12 changed JS/JSX modules at 2895a69b; inspected 12 adjacent auth/flow consumers for old error mapping references. These are source checks, not a full compilation or browser acceptance.
- [ ] Remaining: final source-wide error audit, account mutation-specific feedback (must respect proof lifetimes), global CSS/non-CSS token audit, runtime/context profiling, layout acceptance, package-lock and production build. No tests, CI or dependencies changed.

## FE-UI-010 — account mutation feedback follow-up

- [x] Extend operation-scoped mapping to onboarding/profile saves with editable username only (invalid_username and username_already_exists), and password-authenticated change-email (email_belongs_to_another_account and email_unchanged). Profile route supplies its operation intent through useRouteAction; mailbox authorization and verification pages are deliberately excluded.
- [x] FeedbackContext owns serverErrors and clearFieldError rather than AuthContext. SignUp, ResetPassword, Profile and ChangeEmail consume that contract. Existing field bindings compose edits and error cleanup; known server codes can reuse the existing errors locale namespace without duplicating copy. Local rules retain priority.
- [x] Reset local touched/submitted lifecycle after deliberate password clearing in ChangePassword and ChangeEmail. Preserve request feedback and field errors owned by the provider. No retained credentials, proof reuse, automatic replay or changed authorization policy.
- [x] Backend trace: profile.go distinguishes username conflict from immutable username; email_change.go consumes reauthentication proof on destination conflict/cooldown, so password-authenticated retries must reauthenticate. Mailbox proof is cleared by the existing frontend lifecycle; keep those errors at form level. account_security.go can reject blocked passwords, but change-password clears all credential inputs on submission completion; keep its rejection visible at form level rather than attaching it to a cleared input.
- [x] Verified relative imports for 12 changed source files at 436010ee and existing EN/VI error copy. No missing paths. Source verification only; build/browser acceptance not run.
- [ ] Remaining: global CSS/non-CSS token audit, comprehensive component diagnostics, render profiling, responsive acceptance and reproducible dependencies/build. No backend, palette, dependency, test or CI changes.

## FE-UI-012 / FE-UI-013 — layout and production entry

- [x] Auth card/registration/frame share auth-card-width; onboarding has an independent width token. Compact shell styles follow existing compactFrame route metadata, not hardcoded page lists. Mobile compact spacing now overrides desktop rules; timeout and loading inherit the same compact spacing/footer gap. Registration keeps the existing two-column desktop design and responsive single column. Palette unchanged.
- [x] Workspace header uses shrinkable side columns; body uses flex allocation instead of subtracting a fixed desktop header height from the viewport. Account menu gets a scrollable maximum height; long header text and field labels receive shrink/wrap rules. PageFrame styles target direct headings. These are source-level responsive corrections, not visual/browser acceptance.
- [x] Vite config declares its root and single index.html build entry explicitly; developer showcase is not a production entry. Existing artifact checker verifies generated HTML script/stylesheet/modulepreload references are present under /assets/, requires one external bundled entry script, and retains hashed-file/no-source-map restrictions. This checker is limited to the generated HTML convention, not a generic HTML parser or security scanner.
- [x] Document lockfile creation/review, npm ci, build, and dist-only deployment; client bundles are public. Execution environment has Node v22.16.0 and npm 10.9.2, but registry.npmjs.org did not resolve and npm cache listing was empty. No fabricated lockfile, dependency changes, new tests or CI changes.
- [ ] Pending: reviewed lockfile on a registry-capable machine, actual npm build and artifact inspection, source/global token and prop diagnostics, keyboard/responsive browser acceptance, and context/runtime profiling. No claim of a successful build or production deployment.

## FE-UI-008 / 012 / 013 — workspace control and build scope follow-up

- [x] Button owns ghost text/hover presentation with optional scoped custom-property inputs; Workspace header/sidebar supply existing palette values rather than overriding variant hover, color and cursor. Keep contextual dimensions in WorkspaceLayout. Active nav styling reads aria-current directly, eliminating the duplicate active CSS class. Selected navigation stays selected on hover; disabled account summary no longer has hover treatment. Header buttons use the shared control line-height (rather than the inherited document line-height).
- [x] Allow shared team headings and destructive button labels to wrap rather than enforce nowrap on constrained layouts. No changes to route policy or color values.
- [x] Vite development filesystem allowlist is the explicit frontend root, preserving Vite default deny rules; no widening to the repository parent. This does not make imported frontend source confidential. Build report explicitly loads the same vite.config.js regardless of working directory. Production ingress is still a separate deployment acceptance requirement.
- [x] Relative import existence checked for changed JSX/JS/MJS files at a6bc989e; no missing paths. Registry DNS remains unavailable and npm cache is empty in the execution environment (Node v22.16.0, npm 10.9.2). Lockfile generation and real build cannot be verified here. No new tests, CI, dependency, backend, or palette changes.
- [ ] Full source syntax/type and global token audit, browser responsive/focus checks and measured render profiling remain pending. Do not claim production readiness on source-level verification alone.


## FE-UI-014 — final scoped snapshot corrections (64d3aab4, e3ec7872)

- [x] Notifications reuses useScopedRead; the selected-record/page and mounted guards protect continuations. Successful update accepts the canonical returned snapshot only for its initiating ready attempt. Ambiguous write failures reconcile by reading, never replaying a mutation.
- [x] Refresh invalidates the old revision synchronously before the next React commit. PublicProfile reuses the scoped lifecycle and retains identical feedback for private/nonexistent profiles. MFAEnrollment, MFAManagement and personal workspace deletion reset local validation after deliberate credential clearing. Relative import existence checked for all seven changed source files.

## Final source inventory and handoff (99ed295a)

The following consolidates earlier incremental TODO entries; historical entries remain unchanged as evidence. IMPLEMENTED means source delivered, not a successful build, browser test or production approval.

| Requirement | Current status | Evidence / outstanding acceptance |
|---|---|---|
| FE-UI-001–007 | IMPLEMENTED | Native primitives, forms, fields, migration, showcase, theme, control states. Browser acceptance pending. |
| FE-UI-008 | IMPLEMENTED / STATIC INVENTORY | At e3ec7872, inspected all 41 tracked CSS files and 253 tracked JS/JSX/MJS/HTML files outside *.test.js and vendor (includes 110 JSX, showcase and build scripts) for literal custom-property references and relative import paths. No unmatched CSS variable reference in this inventory. Removed unused space-1-5, radius-sm, radius-md at 99ed295a. Earlier local class audit documented above. Dynamic selector/DOM coverage remains browser work. |
| FE-UI-009 | IMPLEMENTED / DIAGNOSTICS OPEN | Native contracts, public entries and composed control JSDoc; remove unused SettingGroup tone, document NewPasswordField and FactorField callback contracts. Full TS/editor diagnostics not run. |
| FE-UI-010 | IMPLEMENTED / RUNTIME OPEN | Operation-scoped field feedback, credential reset, shared rules/messages. No legacy registrationErrorFields/setFieldError matches in final inventory. |
| FE-UI-011 | IMPLEMENTED / RUNTIME OPEN | Scoped snapshots, mutation guards and context identity improvements. No measured render improvement asserted. |
| FE-UI-012 | IMPLEMENTED / VISUAL OPEN | Auth/Workspace/Team layout and responsive ownership. Restore Profile help typography and busy disable on occupation select. |
| FE-UI-013 | PARTIAL / BLOCKED | Explicit production entry, development fs boundary, artifact checker and build report. Reviewed package-lock.json, npm ci and real production build still required. Registry DNS and GitHub network inaccessible in execution container; no source checkout available there. Do not fabricate a lockfile. |
| FE-UI-014 | STATIC INVENTORY COMPLETE / ACCEPTANCE OPEN | Relative runtime paths in the 253-file inventory exist; the three JSDoc resource-types.js references in core/i18n/react.js resolve to resource-types.d.ts by TS extension substitution, not runtime imports. At 99ed295a, verify 10 changed JS/JSX files, no missing paths or cross-directory view CSS imports, all five Team consumers reference the shared public style module. No full AST/type/build/browser checks performed. |

Team layout ownership correction: shared presentation is now components/team/TeamLayout/{index.js,TeamLayout.module.css}. Views import a documented style-only public entry, not another view's CSS, and retain their own markup. This addresses the existing local-feature-CSS rule in architecture.test.js without changing tests or introducing wrapper components. The rule was inspected, not executed. Preserve shared CSS values. No change to backend, API, palette, package versions, tests or CI.

### Local final acceptance (manual, no new tests/CI)

From the local frontend checkout after pulling dev:
1. Generate the first lockfile via npm install --package-lock-only --ignore-scripts; review dependency resolutions and git status; commit only the genuine reviewed lockfile.
2. Run npm ci, npm run build, npm run build:inspect. Retain actual outputs; do not infer build success from static inventory.
3. Run npm run build:report -- --locale=vi login continue register account workspaces to inspect static closures. Use npm run preview to review the built app with local backend and Mailpit. Development showcase is a separate npm run dev entry.
4. Manually exercise auth, account, workspace and relevant security flows in EN/VI, light/dark, narrow and wide viewports; include keyboard focus, errors, expired proofs/sessions, retry and mutation reconciliation. Review VS Code JS diagnostics and React Profiler on relevant screens if a render problem is observed.
5. Record exact failing evidence, fix only verified regressions and repeat affected acceptance. No further speculative architecture expansion. Production ingress/real provider acceptance is separate.

Source refactor phase is closed for the present scope; remaining work is empirical acceptance and the lockfile, not a new feature/refactor backlog.
