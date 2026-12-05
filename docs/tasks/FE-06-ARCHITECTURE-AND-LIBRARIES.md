# FE-06 — Frontend architecture, coding standard and library adoption

Status: OPEN — requirement and source observations recorded; no runtime implementation or acceptance in this checkpoint.
Baseline: b45140be119af5e0de2ef06d7d709a3675eaeb13. Branch: dev. REQ-06 S07 remains paused. Scope: frontend and its development tooling; preserve backend contracts and security semantics.

## Objective

Make the source discoverable and maintainable for a small team. A file, directory, export, hook, wrapper and dependency must justify its existence through an actual consumer, responsibility or invariant. Prefer proven libraries where they replace custom infrastructure; do not add parallel owners, speculative abstractions, compatibility wrappers or folder depth for appearance. Preserve direct IDE navigation and explicit route declarations in the established Lumi CT style.

## Source observations (baseline)

331 tracked files under frontend, including 317 under src: 185 .js, 86 .jsx, 73 index.js/index.jsx public-entry candidates, 19 .test.js. Counts overlap; this is an inventory, not a full audit. views: 116, components: 54, core: 33, hooks: 18, app: 17, layouts: 16, services: 13, routes: 10, redux: 6, config: 5.

- routes/index.jsx implements AppRoutes rather than only exporting a public entry. public.routes.jsx and private.routes.jsx combine declarations and rendering. routes/pages.js imports/re-exports layout presentation for historical checks; canRenderWorkspace and route metadata have historical callers/checks. routes/load.js and app/authentication/providers.js split loading responsibilities. Review actual graph and URL/navigation ownership; do not remove lazy boundaries blindly.
- hooks/verification-request.js exports pure capture functions rather than hooks; useSensitiveAction.jsx genuinely contains JSX, but combines hook and field presentation. Audit by content rather than mechanically renaming.
- Profile.jsx owns two route screens, onboarding and settings, with different form contracts. It mixes alias and deep relative imports and dense one-line handlers. Review whether distinct views with shared schema/action are simpler; do not clone forms.
- app/context.js contains session commands and operation context/hooks; ApplicationProvider coordinates many responsibilities. Review without moving the same orchestration into another giant wrapper.
- services/accountService.js and contracts/account.contract.js illustrate differing naming schemes; determine whether an export is used before moving or deleting it.
- 73 module entries require caller review, not blanket removal. Existing architecture.test.js requires module entries and import boundaries; update conflicting assertions only after deliberate ownership decision.
- Vite config resolves ~; Node tests use relative imports with extensions. Inspect IDE and Node resolution before changing aliases.
- Existing engineering documents include superseded descriptions. This requirement is the forward decision tracker, not evidence that older runtime gates passed.

## Proposed source conventions (to be ratified in ARC-01)

- .jsx for modules containing JSX; .js for non-JSX modules, including hooks, schemas, services, stores, config and pure functions. A hook returning JSX is not a naming violation by extension alone; review presentation ownership. If TypeScript is adopted, use .tsx/.ts analogously in one staged migration. No mixed JS/TS duplicates.
- React component/view/layout: PascalCase and matching principal symbol. Hooks: useCamelCase. Service: camelCaseService.js with matching public symbol (unless replaced by RTK Query endpoints). Redux: domain.slice.js. Config: domain.config.js. Schemas/contracts: domain.schema.js/domain.contract.js only while responsibilities genuinely differ. Pure helpers: descriptive camelCase or agreed kebab-case chosen once in ARC-01; do not use both for the same category. CSS: Component.module.css. Avoid vague names such as helper.js, common.js, utils.js or manager.js without a bounded responsibility.
- index.js re-exports only a deliberate module public contract. No React rendering, initialization, business logic or broad wildcard barrel. Single-purpose files need no mandatory enclosing folder/index. Keep existing colocated component folders where they own styles or private implementation.
- Prefer explicit named imports and public symbols. Default export for a principal route view/layout, named exports for multi-symbol modules and hooks. Direct route component imports retained; lazy-loading only at justified, measured boundaries. Across src modules prefer ~/... after IDE and tooling resolution is verified; use relative imports for same module and direct Node-consumed pure modules where required. No parallel aliases.
- Organize imports consistently (external dependencies, project dependencies, local modules, styles). Consistent indentation, spacing and line breaking. Prefer readable control flow over nested ternaries or dense JSX, but don't extract a function just to reduce line count.
- UI primitives do not own business API/session logic. Views compose their domain UI; feature-local components/hooks stay local until demonstrated cross-feature reuse. App owns composition, routes own matching/rendering, Redux owns shared client state, server-query library owns ordinary server state, schema owns validation, services/transport own network boundaries. Do not duplicate server authorization in client guards; never cache proof as authentication.

## Requirement tracker

| ID | Requirement | Acceptance evidence |
|---|---|---|
| ARC-01 | Inventory and ratify naming, extensions, folder and export rules | Every tracked source path classified; chosen conventions documented with explicit exceptions |
| ARC-02 | Import/export and IDE resolution | No broken imports or unintended cycles; Ctrl+Click resolves declarations; Vite and Node scripts resolve required paths |
| ARC-03 | Folder ownership and module boundaries | Review app/core/hooks/views/components/layouts/services/redux/config/routes; no unjustified cross-layer dependency |
| ARC-04 | Route composition and navigation | Public/private route declarations remain explicit; only one matching/navigation authority; preserve browser history, session guards and proof routes |
| ARC-05 | View/component cohesion | Review Profile/onboarding, StepUpFields, team/workspace and auth; split only independent responsibilities; preserve forms, styling and behavior |
| ARC-06 | Hooks, helpers, contexts, indexes and dead code | Exact caller/dependency audit including dynamic imports and tools; remove obsolete exports, unnecessary wrappers and compatibility layers |
| ARC-07 | Coding standard and static tooling | ESLint and React Hooks rules; Prettier; IDE alias configuration; review diagnostics rather than silence them; no new CI required |
| ARC-08 | Type-system decision | Assess incremental TypeScript vs current JSDoc; decide before a broad extension rename; no speculative wholesale migration |
| ARC-09 | Documentation consolidation | Current standard references one agreed source structure; superseded decisions explicitly identified |
| LIB-01 | HTTP client evaluation | Compare Fetch/Axios/Ky against same-origin, Origin, redirect, timeout/cancellation, headers, errors and path restrictions; choose one |
| LIB-02 | RTK Query pilot | One ordinary read domain first; session-scoped keys, invalidation, cancellation and logout cleanup; no proof/auth evidence from cache |
| LIB-03 | React Hook Form pilot | One form migrated with native field semantics and server errors; no duplicate field state |
| LIB-04 | Zod schema/response contract pilot | Preserve Unicode byte/rune limits, IDs, status and identity invariants; no duplicated schema and old decoder for same responsibility |
| LIB-05 | i18next evaluation | Preserve EN/VI resource parity, keys, interpolation and loading; eliminate old engine only when callers migrated |
| LIB-06 | Radix UI and Lucide evaluation | Adopt only controls/icons with real benefit; preserve Postman-inspired UI and accessibility |
| LIB-07 | Developer tools | Coordinate with ARC-07, one lint/format/type-resolution configuration; lock dependencies reproducibly |
| LIB-08 | Replacement closure | Remove displaced implementation and unused dependencies; no indefinite dual runtime |
| LIB-09 | Verification | Build, existing checks, manual browser flows, security invariants, bundle/request evidence; distinguish source implementation and runtime acceptance |

All rows OPEN at baseline; observations are not proof of completed review.

## Execution order

ARC-01/02 and ARC-07 tooling baseline first, alongside LIB-01. Then LIB-02 ordinary server reads and LIB-03/04 form/contract pilots, coordinated with ARC-03/05/06. Review route composition with ARC-04 in its own reversible checkpoint. Evaluate i18n and UI libraries after core owners are settled. Complete ARC-08/09 and LIB-08/09 before FE-06 closure. Preserve existing dev checkpoint and commit bounded changes; no bulk renaming ahead of library choices.

## Constraints and acceptance

No backend/database refactor, schema change, new CI, or new test-suite expansion solely for this task. Preserve existing checks and adjust only where an intentional architecture contract changes. Record file moves, imports, deleted code, dependency changes and actual verification. Never persist credentials/proofs in Redux or server-query cache, retry unsafe writes automatically, or weaken session/Origin checks. Do not claim performance gains from line counts. Run local build/static checks where available and report blockers. Manual regression: Sign Up/verification, Sign In, Google, Continue/switch account, onboarding/profile, password reset/change, active sessions, team/workspace, loading/errors and EN/VI.

