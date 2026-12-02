> **Superseded source organization:** [FRONTEND_STYLE_RESOURCE_OWNERSHIP.md](FRONTEND_STYLE_RESOURCE_OWNERSHIP.md) defines current CSS/resource authoring. Earlier flat JSON, alias and patterns examples below are historical.

> Content section superseded by [FRONTEND_LANGUAGE_FOUNDATION.md](FRONTEND_LANGUAGE_FOUNDATION.md). The module packaging rules below remain valid; historical content/ JavaScript examples describe the previous checkpoint only.

# Frontend module and presentation content standard

## Evidence and scope

Baseline c92525f: AccountSettings, Profile, SignIn and TeamList were flat sibling JSX files; AccountSettings.module.css also owned export dialog styles; App imported view implementation files. User copy was repeated as JSX children, attributes, ternary values, route headings and operation feedback. The change packages all existing route views, feature components, layouts and team identity, keeps functional API/storage policies unchanged, and extracts a first pass of visible copy into domain catalogs.

## Module ownership

    views/account/AccountSettings/
        AccountSettings.jsx
        AccountSettings.module.css
        index.js
    views/account/AccountDataDialog/
        AccountDataDialog.jsx
        AccountDataDialog.module.css
        index.js
    content/account/AccountSettings.js

Outside a module, import its explicit index.js. Index only re-exports its public contract, never starts side effects, calls a service or initializes state. Internal styles and private implementation are not exported. Default export for route views/layouts; named exports for shared components. Co-locate local styles only when a component owns actual selectors. Shared Teams.module.css is intentional domain-level styling (cards, forms, spacing and responsive rules); no empty CSS files. Input/Textarea and SettingGroup/SettingRow remain cohesive UI families, each with one public entry and shared style. Avoid wrapping a single technical function in a directory with no additional ownership: core/http, core/session, core/security, services/contracts and hooks already have clear responsibility. Keep main.jsx and App.jsx as application composition entrypoints.

## Content ownership

- content/common.js: shared labels/actions with identical semantics; reuse it when adding new copy.
- content/{account,auth,security,teams,workspaces}/Component.js: screen-specific labels, hints, descriptions, accessibility text. Namespace files are static ES modules, not a global mutable dictionary. Prefer meaning-based camelCase names for new entries (mfaStatusLoading, deleteAction); initial mechanical extraction retains some legacy phrase-derived keys for review.
- content/layout and content/components: shell and UI component copy.
- content/routes.js: route headings; routes/pages.js still owns path and access/activity policy.
- content/messages.js: stable backend status/error code and session-reason mapping. config/messages.js is a compatibility re-export, not a second copy.
- content/feedback: operation feedback; content/app/App.js: application-level notices and transient states.
- content/format.js: named interpolation. Keep full sentence templates for text with dynamic names/counts. React renders values as text; do not inject HTML. Rich text with interactive children may use separate fragments until a message-format library is justified.
- API statuses, route IDs, CSS classes, DOM IDs, protocol values, provider IDs and SQL remain technical code, not translated text. User/team names, dates, counts and server-managed notification catalog labels stay data, not constants.

Example:

    import { accountSettingsCopy as copy } from '../../../content/account/AccountSettings.js';
    <SettingRow title={copy.passwordTitle} description={copy.passwordDescription} />
    formatCopy(copy.deleteTitle, {teamName: team.name})

The current wording is preserved, including existing English/Vietnamese mix. This is content ownership, not full localization. Do not add i18next, translation loading, locale detection or a remote CMS without an actual language/content editing requirement. If a second language is approved, migrate catalogs to locale namespaces and use a proven message-format library for pluralization and rich interpolation.

## Review and limitations

Existing architecture checks are extended for package entry points and content-only dependency edges. The first pass is intentionally not a claim of zero literal text; remaining dynamic fragments, duplicate actions and semantic key cleanup need ongoing review. No application build, tests, or browser render executed; container cannot resolve GitHub and repo is accessed through connector. No backend changes, migrations, new dependencies or visual redesign. Verify locally with npm test and npm run build when runtime validation is permitted.
