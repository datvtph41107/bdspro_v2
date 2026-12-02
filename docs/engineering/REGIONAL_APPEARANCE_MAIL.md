> **Superseded source organization:** [FRONTEND_STYLE_RESOURCE_OWNERSHIP.md](FRONTEND_STYLE_RESOURCE_OWNERSHIP.md) defines current CSS/resource authoring. Earlier flat JSON, alias and patterns examples below are historical.

# Regional preferences, appearance and transactional mail

## Decision / requirements

Goal: fix the reported profile compile error; respect browser language, system appearance and time zone; provide explicit overrides; render consistent localized transactional mail. Keep auth proofs, OTP lifetimes, cookie/session behavior, server clock and business data unchanged. No GeoIP, GPS, tracking, additional dependency, schema change or account-preference API. Preferences are browser/origin scoped, not synchronized between devices or accounts. Future server jobs need a persisted recipient locale before they can choose a recipient's language independently of a request.

Evidence: the previous profile.go contained repeated package/import declarations inside two malformed regular expressions. Commit 063b3c2 replaces them with anchored patterns. This fixes the observed source syntax defect, not a claim that all Go packages compile.

Research anchors:
- https://developer.mozilla.org/en-US/docs/Web/API/Navigator/languages (preferred languages, not location).
- https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme and https://developer.mozilla.org/en-US/docs/Web/API/MediaQueryList/change_event (appearance, live system preference).
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/resolvedOptions (runtime time zone).
- https://www.rfc-editor.org/rfc/rfc9110.html#name-accept-language (HTTP language preference; untrusted presentation metadata).
- https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API (location permission; not required for preferences).
- https://pkg.go.dev/embed and https://pkg.go.dev/html/template (packaged assets, contextual escaping).
- https://www.rfc-editor.org/rfc/rfc2046.html#section-5.1.4 (multipart/alternative).
- https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum (design target; conformance requires testing).

## Browser operation

main.jsx initializes presentation preferences before React mount, then initializes language once; existing auth callback bootstrap stays synchronous. System language resolves navigator.languages against en/vi; explicit selection overrides it. System appearance listens to the media query. System timezone reads Intl.DateTimeFormat().resolvedOptions().timeZone at startup and refreshes on focus (there is no portable timezonechange browser event). A user can select an explicit IANA time zone independently. Same-origin tabs observe preference storage events; language switches still use cached immutable resources. No account credentials are stored here. CSS provides a system default before JS; explicit saved theme is applied by main.jsx. A brief theme flash before JS loads is possible.

Storage keys bdspro.language, bdspro.theme, bdspro.timezone. Account > Language / Appearance / Time zone, with signed-out language selector. Theme tokens are mapped to semantic surface, text, border, status and control colors. Brand art may retain fixed colors. Verify contrast and screenshots in both modes, including dialogs and MFA QR (QR remains high contrast). Do not infer country from browser locale or timezone.

Developer calls useCopy(namespace), useTranslation(namespace), useDateFormatter(); formatDate(value,kind) renders an instant using selected locale and time zone, cached per locale/kind/zone. Time zone does not affect OTP, DB timestamp, expiry or session policies. A timezone list is obtained from Intl.supportedValuesOf where available; UTC, current system zone and Vietnam zone included. Account and browser locale are intentionally not synchronized to a server preference in this phase.

## Server operation

HTTP Core sends only the active language (Accept-Language: en or vi). withMailLocale resolves supported language ranges and q-values once per request into context; default en. It does not set a global current language. No translated API error codes. This is request language, not a guaranteed recipient preference (including anonymous password recovery and security notices triggered by another client). Long-lived notification delivery without a request would require a server-side recipient preference. Sign-in security emails retain UTC and server-validated peer IP, not geolocation; theme is not transmitted.

mail_templates.go embeds resources/lang/{en,vi}.json and resources/templates/mail/{layout.html,layout.txt}. loadMailRenderer parses once, validates required entries at startup, then uses immutable compiled templates concurrently. RenderMail uses plain values and Go html/template contextual escaping, validates HTTP(S) links, sends both text and HTML via existing SMTP transport, and sets Content-Language. No remote image or tracking pixel. The HTML has an orange BDSPro brand, code panel, CTA and plain-link fallback, status detail table, and neutral footer; email clients decide their own dark-mode rendering. The English verification subject strings remain compatible with browser-mail fixture; fixture recognizes Vietnamese too.

Templates cover registration, password reset, new email verification, current email authorization, welcome, sign-in, password/email changed, MFA enabled/disabled, recovery codes replaced, Google connected/disconnected and legacy verification code. No change to actual link issuance, token entropy, hash, TTL, retry, session revocation or SMTP security. Required flow failures keep existing delivery error policy; best-effort notifications remain best effort.

## Validation

Catalog parity and placeholder consistency checked in GitHub source. Node 22.16 independent test of copied preferences/store.js and i18n/date.js passed (1 test). UTC 2026-12-01T18:30:00Z renders 01:30 Dec 2 in Vietnam and 03:30 Dec 2 in Tokyo. Added mail renderer tests and frontend preference tests. Full checkout/build/test/browser/SMTP unavailable in this environment (GitHub DNS, Go 1.23.2 vs repo 1.27.1). No real mail sent. No pixel/contrast certification.

Local acceptance: git pull --ff-only origin dev; go build ./...; go test ./... (do not set MAIL_TEST_TO or production credentials; use disposable test DB only); frontend npm test and npm run build; make server and npm run dev. Confirm prior migrations through 32 are applied. On Mailpit, verify both MIME parts, correct locale, code/link expiry wording, sign-in security fields, and email client rendering; exercise language/theme/timezone changes with no auth API reinitialization, multiple tabs and saved settings. Use browser screenshots and WCAG contrast checks to close visual acceptance.
