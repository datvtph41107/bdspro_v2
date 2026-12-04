# Developer traceability and presentation ownership

Status: source implementation on dev; no browser/build acceptance or performance claims. Scope: route visual heading bindings, localization lookup, IDE resource types, selected thin auth entries and a local diagnostic script. No dependency, test, CI, backend, database, session, proof or HTTP contract change.

## Problem demonstrated by Signup

Before: routes.register.title in the JSON catalogs, route policy register, binding SignUp/AuthLayout, then PageFrame rendered an implicit h2 and its CSS descendant selector. SignUp owned only the form. Editing the heading was not discoverable from SignUp.

After: auth.routes.jsx declares component: SignUp, layout: AuthLayout, heading: SignUpHeading. SignUp.jsx exports SignUpHeading and imports its colocated SignUp.module.css. PageHeading retains shared type/spacing and title/subtitle markup. Signup declares --page-heading-margin: 0 0 var(--space-6) (24px instead of shared 16px). Other screen spacing unchanged. Both visual heading and document.title resolve the same route copy key; copyFrom remains for existing aliases. No duplicated translation strings or dynamic component-name lookup. All 45 auth/workspace bindings explicitly select PageHeading, a local heading component, or null (view-owned title: team screens and timeout). Frame, layout, notice/error order, focus behavior, runtime boundaries and lazy group loading remain.

The shared heading exports through layouts/PageFrame/index.js. A feature that needs distinct heading styles can export a named heading from its own module and select it directly in the route binding. Use feature-local CSS variable rather than adding route-specific selectors to global layout. Do not create one heading wrapper for every ordinary route.

## Locale usage

Use `const copy = useResources('auth', 'SignUp')` rather than traversing `useResources().auth.SignUp` or taking the complete resource tree for a single section. Common labels use `useResources('common')`. Multiple unrelated namespaces get explicit selectors. If a component actually needs the locale and message snapshot (formatted dates, stored error descriptors), use `useLocale()` once and read the needed sections from that snapshot. Local variable names may be copy, common, or semantic names such as signInText; the declaration must identify the JSON namespace and section. No new i18n engine or parallel copy dictionary. JSDoc derives the catalog type from the English resource already imported by the store. Both catalogs keep their current values; semantic label deduplication is a separate reviewed migration. Do not claim render count improvements without measurement.

## How to find any displayed string

From frontend:

    npm run ui:trace -- "Create Account"
    npm run ui:trace -- routes.register.title
    npm run ui:trace -- "Mật khẩu hiện tại"

The script parses both catalogs using existing flattenResource, ranks exact/substring/all-word matches, prints the actual catalog key and values, identifies route aliases through pages, prints direct route binding and heading definition candidates, and lists lexical namespace/member references. It is not an AST or runtime call graph; dynamic indexing, interpolation, data from the server or repeated labels may require IDE Find References. In Vite development, inspect the h2/p: data-i18n-key identifies the exact route catalog key; the frame exposes data-page. These diagnostics are conditional on import.meta.env.DEV and do not intentionally expose source paths to production users. Other text uses the local direct namespace contract. For normal controls, inspect class/ARIA/label and locate the component via the public entry.

## Thin auth entry closure

ForgotPassword, ResetPassword and ContinueAccount no longer need separate Content.jsx files: the public route view owns its form/grouping directly. The previous wrappers did not own an independently keyed or reused subtree. Preserve the route-level keyed runtime boundary, credential clearing and recovery rules. ContinueAccount still renders loading/selection according to existing chooser state. Remaining Content pairs need consumer/lifecycle review before any deletion.

## Working rule

A developer starting from a URL, visible text or inspected DOM must be able to identify the route binding, presentation owner, locale key, component and styling owner. Canonical owner means shared responsibility, not invisible behavior. Avoid global style patches for one feature, repeated translations without semantic evidence, hidden route inference and generic prop-forwarding wrappers. Track migration and actual deletions; do not add an abstraction simply to find the previous abstraction.
