> **Superseded source organization:** [FRONTEND_STYLE_RESOURCE_OWNERSHIP.md](FRONTEND_STYLE_RESOURCE_OWNERSHIP.md) defines current CSS/resource authoring. Earlier flat JSON, alias and patterns examples below are historical.

> Regional settings, live system mode and localized backend mail are now described in [REGIONAL_APPEARANCE_MAIL.md](REGIONAL_APPEARANCE_MAIL.md). The following describes the preceding i18n checkpoint.

# Frontend language foundation

## Scope and decision

The browser presentation layer supports English (`en`) and Vietnamese (`vi`). This is a browser-level preference shared by all BDSPro accounts on that origin; it is not an account-level server setting. The Account settings screen and the signed-out Auth layout expose the same selector. No backend API, database migration, session credential, authorization decision, cookie or HTTP header is changed. Server-side email templates and user-generated text are not translated here. Browser locale is a display preference only.

### Evidence

- Laravel-DRX: https://github.com/datvtph41107/laravel-drx/tree/main/resources/lang — en.json contained 2,206 keys / 145,087 bytes, vi.json 2,200 keys / 146,974 bytes when inspected. Namespaced keys and parameter replacement are useful; locale parity is a separate requirement.
- React external-store contract: https://react.dev/reference/react/useSyncExternalStore — subscribe and stable immutable snapshots.
- Vite JSON modules and dynamic import: https://vite.dev/guide/features.html
- Laravel fallback: https://laravel.com/docs/localization
- react-i18next reactive translation: https://react.i18next.com/latest/usetranslation-hook

The current catalogs have 720 canonical keys each and 19 shared-label aliases; uncompressed UTF-8 source sizes are 54692 bytes (en), 62254 (vi), 940 (aliases). These are source counts, not measured bundle/network bytes. Keep English available as a deterministic fallback and load Vietnamese on demand. We do not add a translation dependency merely for two locales and named placeholders. Adopt a proven ICU/pluralization or i18next solution when requirements justify it; do not extend this core into a complete localization framework.

## Ownership

    frontend/
      resources/lang/
        en.json
        vi.json
        aliases.json
      src/
        main.jsx
        core/i18n/
          index.js       public facade
          locale.js      supported locales, detection, browser persistence
          store.js       resource loading, cache, snapshot, subscribers
          react.js       useLocale, useCopy, useTranslation
          message.js     message descriptors and API-error mapping
          format.js      strict named interpolation
          date.js        Intl.DateTimeFormat cache
        components/preferences/LanguageSetting/
          LanguageSetting.jsx
          LanguageSetting.module.css
          index.js

No view imports a resource file. A namespace is the part before the final dot. A flat key such as account.AccountSettings.passwordTitle can be consumed in a view as:

    const copy = useCopy('account.AccountSettings');
    <SettingRow title={copy.passwordTitle} description={copy.passwordDescription} />

For single/dynamic keys:

    const { t } = useTranslation('teams.LeaveTeam');
    t('deleteTitle', { teamName: team.name });

Use a stable semantic key. Keep the full sentence in the resource; do not assemble translated grammar from individual words. Some legacy fragment-based rich text and phrase-derived keys remain from the previous extraction. Avoid additional legacy keys when changing those screens. Aliases resolve to a single canonical key (for example account.AccountSettings.passwordTitle -> common.password); no recursive aliases or locale-specific code. Do not translate route IDs, permission roles in requests, API codes, protocol values, class names or user-entered values. Translate a role only at render time. Notification topic IDs remain server-authoritative, with a frontend label mapping and a fallback to the server label for an unknown topic.

## Startup, switching, persistence

main.jsx consumes auth callback proof and creates the application runtime synchronously, then awaits initializeLanguage() before mounting. Public profile startup deliberately skips auth bootstrap. The supported saved locale under bdspro.language wins, followed by navigator.languages and English fallback. An unsupported storage value is ignored. Initialization is memoized. English is built once from a static JSON module. Vietnamese is dynamically imported once successfully per document lifetime; concurrent requests share one pending promise. Locale change publishes a new immutable snapshot only after loading, and last-request-wins protects against out-of-order completion. A failed change leaves the current locale in place; the selector reports failure. On startup failure English is used. The browser selection is persisted after successful application; blocked storage permits the current document to work and shows feedback. The document lang attribute is updated.

useCopy and useTranslation subscribe through useSyncExternalStore; React keeps the same component identities. The locale is not a key on App, and language changes do not call bootstrap, reset forms or request the authentication API. A newly mounted view reads the current snapshot in memory; it never fetches its own JSON. The cache is per browser document, not per authenticated session or account. Reload uses browser storage to select the locale; browser HTTP caching is deployment-dependent. Open tabs do not live-sync in this version. No per-user cross-device persistence yet.

## Feedback and dates

Store a message descriptor (key, values, optional HTTP status), not already translated prose. App and team loaders resolve descriptors at render time so existing errors/notifications update with the selected language. Known server error codes map to resources, unknown errors use a safe generic message; the HTTP status can be appended. Never render raw unknown server exception text. Interpolate as plain React text, never HTML. Existing technical security event IDs and session metadata remain identifiers.

Date rendering uses Intl.DateTimeFormat cached by locale and format kind; timestamps in requests/database are unchanged. Date/time zone remains browser-local. Display role labels do not alter backend authorization.

## Developer workflow

1. Add a stable key and its translations in en.json and vi.json, preserving placeholder names.
2. Reuse an existing shared canonical key when the meaning is identical; use an alias only when necessary for an existing view contract.
3. Use useCopy or useTranslation at the component top level. Do not keep translated strings in module-level constants, cache translated text in state or use locale as a remount key.
4. Run npm test and npm run build from frontend. content.test.js checks catalog parity, placeholders, alias integrity, route headings, cached snapshot identity, language change and message rendering. architecture.test.js enforces the resource-loading owner and module boundaries.
5. Browser check: first sign-in, Account language change both directions, sidebar/route headings, error message and dynamic team names, unsaved form data, switching accounts, reload, blocked storage, offline first switch, and network requests for language chunks. Confirm session ID and API calls remain unchanged across language switch.

## Validation scope

Catalog keys, placeholder parity, aliases and changed-source relative import paths were checked through GitHub source. No full Vite build, browser screenshot or end-to-end verification was run in this environment; direct GitHub access from the execution container fails DNS resolution. The source includes executable checks for local validation. Human translation review and remaining technical/legacy rich-text copy review are still required. Source sizes are not performance benchmarks.
