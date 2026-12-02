# Frontend style ownership and nested resources

## Decision

Retain React, Vite, JavaScript and native CSS Modules. Do not introduce Sass, Tailwind, a CSS-in-JS runtime or a new i18n dependency to solve source organization. CSS Modules scope selectors, not the CSS cascade: inherited custom properties remain available in local styles. Sources: https://vite.dev/guide/features.html and https://vite.dev/config/shared-options. For nested resources and IDE typing, see https://www.i18next.com/overview/configuration-options, https://www.typescriptlang.org/tsconfig/resolveJsonModule.html and https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html.

## Style ownership

    src/styles/
      index.css          global entry; imported once from main.jsx
      tokens.css         shared font, spacing, radius, control defaults
      themes/light.css   semantic colors, light defaults
      themes/dark.css    dark color overrides and system media fallback
      global.css         document reset and base element defaults
      utilities.css      actual cross-feature classes: stack, choice-label,
                         notice, error, identity, surface-row

    components/ui/Button/
      Button.jsx
      Button.module.css

    views/teams/TeamList/
      TeamList.jsx
      TeamList.module.css
      index.js

Layouts own their page/container dimensions and layout-only token overrides. Components own their visual rules and variants. A feature owns its view-specific CSS. Shared UI Input, Select and Textarea intentionally use the same control styling. A view with only shared form defaults need not create an empty CSS file. Do not move feature rules to a global file for convenience. Use a named shared utility or component only when actual consumers share behavior. Local classes may consume root variables; they do not import the global stylesheet. Fixed colors for brand artwork (Google mark, avatar palette, cover artwork) may remain local and must not be reused as generic theme colors.

Removed patterns.css and Teams.module.css; moved page frame, signup/signin, account chooser, verification, profile occupation, account field, Google sign-in, MFA session and expired dialog styles to their owner. TeamList, TeamMembers, TeamProfile, CreateTeam and LeaveTeam each have local CSS. TeamAccess has no custom stylesheet dependency. Preserved existing layout and breakpoints as far as source inspection permits; screenshots and contrast validation still required.

## Resource ownership

    resources/lang/en.json
    resources/lang/vi.json

Use semantic nested keys, e.g. account -> AccountSettings -> mfaTitle. Canonical shared text lives under common. Removed the 19 aliases; consumers access common.password, common.email, common.cancel, etc., directly. Existing message and API-error codes remain stable. One previously invalid numeric-leading JSX property became usernameHint; added common.show/hide. 733 canonical leaf keys per locale, including these two additional labels.

    const resources = useResources();
    const copy = resources.account.AccountSettings;
    const common = resources.common;

    <SettingRow title={copy.mfaTitle} />
    <Button>{common.cancel}</Button>

The view never imports locale JSON or fetches it. jsconfig.json enables JSON module resolution and JavaScript IDE assistance. resource-types.d.ts derives the readonly resource shape from English JSON. No generated duplicate key file and no runtime TypeScript dependency. IntelliSense behavior varies by editor; exact Go-to-definition through a mapped type is not guaranteed. Existing useCopy(namespace) is compatible and typed with a bounded namespace recursion (6 levels); prefer direct properties for new static text. Dynamic keys and interpolation continue to use translate/useTranslation/formatCopy or message descriptors. Existing legacy leaf names remain unless changed for a specific issue; do not rename protocol IDs.

## Runtime and cost

store.js loads English as fallback, loads Vietnamese on demand, and caches immutable snapshots. resource.js visits the canonical nested tree once per newly loaded locale, selects overlay text or fallback, freezes branches and builds two indexes (namespace and dynamic message). The namespace index points to the exact same branch object used by direct property access. Reading resources.account.AccountSettings or useCopy does not parse, clone or rebuild JSON; changing language publishes the cached/new snapshot and React subscribers render. The runtime is per document, not per account/session. No additional network request per view.

Compact UTF-8 JSON comparison against 15f9226, excluding the former alias file and build overhead:
- en: 52,345 -> 41,264 bytes
- vi: 59,993 -> 48,914 bytes

These counts include the two new labels; gzip/Brotli and Vite chunk sizes are not measured. Compilation is linear in resource entries/path lengths, not a per-render cost. Nesting primarily improves source navigation and removes duplicated prefixes; it does not establish a measured render speed improvement.

## Verification and limitations

GitHub source parity and changed relative imports verified; the full checkout is unavailable because GitHub DNS resolution fails in the execution container. Copied resource.js and representative nested fixture run with Node 22.16: three tests passed (fallback, identity, invalid keys). TypeScript 5.8.3 isolated type fixture passed after bounding recursive namespace type; checks valid key, invalid key, invalid namespace and readonly shape. These are isolated checks, not the full frontend suite. Run npm test, npm run build and inspect light/dark layout at local before claiming visual or build acceptance. No backend, database, session or mail changes in this checkpoint.
