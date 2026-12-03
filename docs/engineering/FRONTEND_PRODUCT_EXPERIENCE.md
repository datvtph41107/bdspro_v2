# FE-04 — Product experience and canonical architecture checkpoint

Status: source implementation integrated into `dev`; visual/runtime acceptance deferred by owner. This document is not a release approval or a claim that all possible technical debt has been eliminated.

## Delivered behavior

- Keep Sign Up logo, “Why sign up?” and its three benefits, authentication form, existing background and brand tokens. Replace the static illustration only with the three-scene ProductShowcase.
- Workspace, property concept and collaboration are local SVG previews, not authenticated workspace data. Property is explicitly illustrative, not a promise of a released feature. No backend request, remote artwork, new package or alternate translation store.
- AuthLayout owns the registration intro. The optional lazy-loaded showcase has a local error boundary and fixed diagnostic without request or credential data.
- One persistent SVG application frame and moving sidebar highlight connect three scenes. Each active scene has a choreographed 4-second timeline (cursor action, layered response, and confirmation), sharing the duration of the Web Animations progress clock. Content/caption transitions take 280ms; selecting any indicator, including the active one, restarts its timeline and preserves autoplay. No Pause/Play buttons. Hovering artwork does not stop it; caption-only hover/focus permits inspection. Hidden/offscreen/blocked states suspend rotation; reduced motion and unsupported WAAPI display completed static artwork. No animation-frame React state updates.
- English/Vietnamese content uses the existing resource store; the illustration is decorative for assistive technology, while controls and captions remain accessible. Narrow-screen layout gives registration precedence.

## Canonical ownership

| Area | Owner and rule |
|---|---|
| Route metadata and links | routes/pages.js and route declarations; adapters build URLs, views receive them |
| Authentication and session scope | existing application/session controller; Go remains authoritative |
| Read lifecycle | useScopedRead; useAccountRead adds selected account and route guards; useStepUp owns proof draft only |
| UI controls | components/ui/<Component>/index.js; native props and semantic variants, no competing implementation |
| Security fields | FactorField and FactorSwitch own input presentation and labels; callers own proofs, validation and mutations |
| Team avatar | size prop and private palette; parent layouts set placement, not internal DOM dimensions |
| Theme and CSS | semantic tokens and theme values; scoped overrides must resolve in their own CSS scope; component CSS Modules |
| i18n | core/i18n/index.js for presentation consumers; store retains the transport's pure snapshot access |
| Local browser downloads | core/browser/download.js; callers own data and permission checks; no upload or persistence |
| Development mailbox | config/runtime.js; local-only display guard and URL |
| Lazy feature loading | existing route loader; optional showcase remains isolated |
| File/module organization | named feature owner, colocated CSS, smallest justified public API; no speculative wrappers |

Do not merge unrelated auth flows, weaken stale-response guards, alter wire contracts or create generic utilities merely because code is syntactically similar. TeamRoutes owns the deliberate access-grant operation and must not be treated as a generic read. Test-only exports with existing consumers are retained. Remove a public contract only after checking its actual consumers.

## Source audit evidence

Exact production snapshot: `82aa82ecaba896c3bf720303bf5d2486aeb69d15`; non-truncated Git tree `36402f3b62b36dc1b4088318e6d0496541b01930`. Read 251 of 251 JS/JSX/MJS production modules under frontend/src, excluding .test.js and vendor. Literal relative import/re-export scan (comments excluded): 647 static and 85 dynamic JavaScript-module edge occurrences, 251 reachable nodes from main.jsx when following both kinds, zero unresolved literal relative paths and zero static cycles detected by DFS. Dynamic shell loader back-edges are intentional. This is a lexical source graph, not a full parser, type checker or bundler trace.

All 35 CSS Modules were examined against the owning JSX and shared consumers. No unreferenced local class name remained in that scan; computed health classes ready/unavailable were accounted for. Six global foundation CSS files remain. This does not prove all selectors match at runtime or that every token is used.

The two remaining presentation deep imports of i18n/format.js (EmailSent and RecoverySent) were converted to the public index at `f0c81ad3e21ffe6bcc1c1beb3eb2b88dfb032371`. The same commit removes the redundant TeamAvatar large compatibility prop and private palette export after reviewing its production consumers, consolidates the three local Mailpit URL literals, and preserves the existing pure/date and transport boundaries. No new module edges were introduced by those edits.

## Implementation tracker

| Requirement | State |
|---|---|
| FE04-00 through FE04-09 | Source implementation delivered; visual and accessibility behavior not browser-verified |
| FE04-10 | Source performance controls delivered; gzip budget and runtime trace not measured |
| FE04-11 | Source integration delivered; auth regression not executed |
| FE04-12 | Development integration and source cleanup delivered; production build and manual acceptance pending |
| ARCH-01/02/05 | Exact-snapshot module inventory and literal relative dependency graph completed; no missing module or static cycle found |
| ARCH-03/04/06 | Reviewed public contracts and removed evidenced dead exports; exhaustive symbol-level analysis remains open |
| ARCH-07 through ARCH-14 | Reviewed and implemented targeted ownership, presentation, style, state, lifecycle and loading refactors; runtime verification remains open |
| ARCH-15/16 | Static diagnostic and loading isolation implemented; measured runtime observability and bundle evidence remain open |
| ARCH-17 | Source checkpoint delivered; no claim of universal zero technical debt |

## Development handoff

The owner requested source-first delivery directly to dev, deferring new CI, new tests and test execution. Existing tests and release gates remain. Backend, database, API authorization, cookie transport and session expiry are not changed by FE-04. No dependency was added. Production release remains a separate decision.

From a local checkout:

```bash
git switch dev
git pull --ff-only origin dev
cd frontend
npm run dev
# When ready to verify the production artifact:
npm run build
```

Next acceptance phase: inspect desktop/mobile and EN/VI, reduced motion, inspection pause and automatic rotation after manual selection, navigation away and cleanup, browser Network initiators, sign-up and existing auth flows, production build and bundle sizes. Do not treat source inspection as executed runtime evidence.
