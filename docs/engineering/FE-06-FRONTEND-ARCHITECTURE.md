# FE-06 — Frontend architecture and technology decisions

Status: DECIDED TARGET / IMPLEMENTATION OPEN. Source baseline: 1f655c6c6910bf1268ed7d938a4870180be36f87 (application source unchanged since b45140b). Branch: dev. Frontend only. REQ-06 S07 remains paused. This is the working engineering baseline for the next implementation session, not a claim of verified installation, benchmark or production acceptance.

## Technology decisions (ED-01–09)

| ID | Decision | Rationale and constraints |
|---|---|---|
| ED-01 | TypeScript is the target language; incremental migration from JS/JSX | Typed props, Redux, endpoints, routes, IDE references. Strict checking for migrated code; allowJs only transitional. No blanket any, assertion casts or @ts-ignore to manufacture a pass. Vite transpilation is not typechecking. |
| ED-02 | Keep recognizable layered structure, organize by real responsibility/domain within each layer | Preserve Lumi CT-style direct route imports. Use the naming and internal file rules in the task ledger. No new generic manager/flow/policy/helper folders. |
| ED-03 | Retain Native Fetch + existing HTTP Core; R02-B confirms no Axios/Ky or second fetchBaseQuery transport | request.ts owns path admission, Origin/referrer, cookie transport, no redirect, no-store, timeout/abort, Retry-After and parsed errors. RTK Query calls the same client via custom baseQuery. Reopen only with demonstrated replacement value, e.g. a concrete future upload/progress or streaming requirement. OpenAPI code generation is a separate R02-E decision, contingent on an authoritative Go API contract. |
| ED-04 | Redux Toolkit for shared client state; RTK Query for ordinary server state | Use existing RTK dependency, custom baseQuery or endpoint queryFn with existing secure transport. No TanStack Query in parallel. Session verification and one-time proof handling remain fresh, scoped and outside cache; no blanket retry or credential/proof storage. |
| ED-05 | React Hook Form + Zod target | RHF owns form state and lifecycle; Zod owns runtime schema and inferred TS types. Preserve field-scoped server errors, native props/ref, Unicode/UTF-8 limits, bounded string IDs and exact response identities. No duplicate validators/forms after migration. |
| ED-06 | Keep CSS Modules and tokens; Lucide React for ordinary icons; Radix UI selectively | Use Radix only for controls with demonstrated interaction/accessibility value; keep native input/button and Postman-inspired UI. No parallel styling framework or mass redesign. |
| ED-07 | Evaluate i18next/react-i18next via pilot, not unconditional replacement | Preserve EN/VI JSON catalogs, locale switching, interpolation, fallback, lazy load and error descriptors. Replace current engine only after equivalent behavior and simpler ownership are demonstrated. |
| ED-08 | TypeScript compiler, ESLint (including hooks rules), Prettier, IDE alias, npm committed lockfile | Pin compatible versions at installation; inspect actual package metadata and lockfile generation. No new CI. Keep local commands discoverable, do not silence diagnostics. |
| ED-09 | Staged replacement and bounded commits on dev | Establish foundation before source moves and library pilots; migrate consumers before deleting old code; compare actual source and measure network/bundle where available. Do not infer speed from lines deleted. |

React, React DOM, React Router, Vite and Redux Toolkit remain. No Next.js, Tailwind, separate state store or duplicate HTTP/form/query engine. Go backend and PostgreSQL are unchanged by this migration. TypeScript types do not validate remote JSON or authorize requests. All package/version compatibility and runtime gates remain OPEN until verified. These decisions are recommendations consolidated from the agreed project direction; individual library pilots may reject adoption if the evidence does not justify it.

## Full source target

Use the [selected target architecture and source structure](FE-06-SOURCE-TARGET.md) as the normative organization for implementation. It combines the chosen layered architecture and TypeScript source tree, with explicit ownership and naming rules. The old 331-file mapping is historical inventory only; migrate toward the target, not the renamed old structure.

## Source ownership baseline

- app: startup, composition and application-wide lifecycle only.
- config: declarative settings; routes: explicit public/private bindings and navigation/matching integration. Keep one navigation authority, no presentation or API work in bindings.
- layouts: shell, placement, shared page framing; views: screen-specific orchestration and presentation. Feature-local hooks/components colocated where used.
- components: shared native UI primitives and proven reusable domain controls; no session or API business logic in UI primitives.
- redux: shared client state and RTK Query endpoints/cache, not one-time proofs or duplicate form state.
- services: explicit network operations still needed outside RTK Query, not thin parallel endpoint wrappers.
- schemas: only if justified as canonical runtime contract owner; do not maintain matching schema/type/decoder in three locations.
- hooks: genuinely cross-feature React hooks. Pure functions belong with their actual technical/domain owner.
- core: technical invariants (secure HTTP, session metadata, proof handling); framework adapters remain explicitly identified.
- styles/resources: CSS Modules, shared theme tokens, EN/VI resources. No duplicate text or tokens.

## Concrete source findings to revisit during migration

At the baseline, app/context.js, app/authentication/context.js, routes/context.js and layouts/WorkspaceLayout/context.js expose different contexts under identical generic names. app/authentication/verification.js combines proof lifecycle and React binding. hooks/verification-request.js is pure capture logic, not a React hook. core/i18n/react.js and core/preferences/react.js are React adapters. routes/compose.jsx combines guards, route compilation and rendering; routes/pages.js contains a historical layout re-export; routes/index.jsx implements AppRoutes. PageFrame.jsx exports component, feedback component and usePageCopy, owns document title/focus and has generic copy.js. Profile.jsx owns onboarding plus profile settings; ChangeEmailForm.jsx branches by multiple routes; TeamPage.jsx owns read/admission and team mutations. Session-related logic spans app, hooks, core, redux and services. These are review targets, not automatic deletion/split orders. Existing boundaries may encode security or loading invariants; inspect callers before moving.

## Naming and writing standard

Lowercase technical/domain folders; PascalCase React module directories and principal .tsx symbols. useCamelCase.ts for hooks without JSX; .tsx only when JSX is actually present. Non-React pure-function modules use descriptive camelCase.ts, not alternating kebab-case. Role suffixes are domain.slice.ts, domain.api.ts, domain.schema.ts, domain.context.ts, domain.config.ts, domain.constants.ts; camelCaseService.ts for remaining services; Component.module.css for local CSS. index.ts is a deliberate re-export only, never a component implementation. Preserve ecosystem entry conventions (main.tsx, vite.config.ts, package.json, vendor artifacts). No folder per helper by default. Private functions stay near their owner; no exported helper solely to shorten a file.

Use default exports for principal route views/layouts and named exports for hooks, reusable UI and multi-symbol contracts. External imports, internal imports, local imports, styles; type-only imports when needed. Use ~/ across src after compiler/IDE/bundler resolution is aligned, relative imports within module and for Node-consumed files where required. Component body order: hooks/state, derived values, event handlers, render, while respecting hook ordering and dependencies. Prefer readable statements and JSX to compressed one-liners; no mandatory comment headings or arbitrary line limit. Do not split tightly cohesive components simply because they have multiple functions. Avoid generic context/load/copy/helper/utils names when responsibility is not evident from the module path.

## Evidence references for implementation

Official documentation entry points for verification during pilots (not claims of a new benchmark):
- TypeScript migration: https://www.typescriptlang.org/docs/handbook/migrating-from-javascript.html
- Vite TypeScript: https://vite.dev/guide/features.html#typescript
- Redux TS: https://redux.js.org/usage/usage-with-typescript
- RTK Query customization: https://redux-toolkit.js.org/rtk-query/usage/customizing-queries
- React Hook Form: https://react-hook-form.com/docs/useform
- Zod: https://zod.dev/
- Axios request configuration: https://axios-http.com/docs/req_config
- i18next: https://www.i18next.com/
- Radix: https://www.radix-ui.com/primitives
- Lucide: https://lucide.dev/
- ESLint: https://eslint.org/docs/latest/
- Prettier: https://prettier.io/docs/

## Acceptance boundaries

Preserve registration/verification, Google OAuth, Continue/switch account, onboarding without username, existing profile alias rules, current 7-character minimum/256-byte maximum password contract (security tradeoff previously documented), Active Sessions and primary button appearance, welcome-only routine login mail behavior, and account/team authorization. No change to backend/database in this frontend project session. Do not weaken Origin/CSRF, expose cookies or proof values, reuse cached authentication evidence, or automatically retry unsafe mutations. Verify existing checks, typecheck, lint, production build and manual browser flows when tooling/runtime is available. Record blocked gates rather than claim acceptance.


## Execution rebaseline

See [FE-06 rebaseline](FE-06-REBASELINE.md) for active problem-oriented sessions R00–R09. ED-01–09 remain the baseline, with alternatives assessed by concrete replacement value, not package count or extension migration.

## Two-target alignment

[Source Target §7](FE-06-SOURCE-TARGET.md) is the normative detailed owner map. Every R checkpoint must deliver both source organization and technical architecture, not a sequence of extension migrations. R01 reopened after A–F; R01-G restores the requested path/component/layout declaration and removes the separate pages.js owner. Retain React Router matching/history, scoped proofs and justified lazy collection entries. No runtime acceptance implied.
