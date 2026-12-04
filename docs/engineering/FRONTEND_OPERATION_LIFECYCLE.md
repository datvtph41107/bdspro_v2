# REQ-06 — Navigation and operation lifecycle

## Ownership

- `routes/useNavigation.js` owns the immediate route revision and its React snapshot. Every page/team transition advances it; explicit ordinary navigation restarts a same-page instance. A blocked history restoration of the same route does not advance it.
- Layouts retain their own lifecycle; the nested view error boundary is keyed by page, selected session and route revision (plus team ID for workspace). Flow providers keep their existing flow identity and are not keyed by every route change.
- `hooks/useAction.js` owns exclusive UI admission and result translation. Stable perform callback reads the latest committed handlers at admission, and retains those handlers for that operation.
- `app/useOperationFeedback.js` owns error classification and scoped feedback. Confirmed invalid session errors still reconcile session state; stale errors do not update unrelated UI.
- `hooks/authFlowScope.js` captures proof and route revisions independently. Google, login, registration, email and recovery continuations use that rule; recovery proof retention on same-page session changes remains intentional.
- Account reads, route actions, team operations, candidate inspections and chooser continuation capture route revision. Candidate projections are memoized. Navigation, feedback and workspace context values are memoized with explicit dependencies.
- `staleOperation` is an explicit internal result marker, not a rollback. A successful server mutation may still require reconciliation after UI scope changes. Do not automatically mark every navigation after a successful write as stale.

## Result contract

`completed`: action resolves normally; `failed`: action throws and failure policy handles it; `skipped`: exclusive admission denied; `stale`: an explicitly guarded operation could not continue in its original scope. Some legacy business guards still resolve normally; migrating all of them is a separate remaining task. No automatic replay.

## Verification and scope

No new dependency, CI or test suite. Source review and import-path verification are not a compiler or browser acceptance result. Verify login, OTP and resend (including delivery failure with usable proof), OAuth, recovery links, profile save, session restore/revoke, team switching, A→B→A and history blocking locally. No measured render counts or latency improvement claimed. Context capability split, full public navigation signature migration, form and service contracts, session storage failure policy and complete symbol audit remain open.

## Fixed flow capability contracts (TD-015)

The root AuthContext is the address/remember-preference draft, AccountContext is the new-email draft, and ClockContext owns deadline policy. Their public hook names remain unchanged. FlowContext owns cancellation and startup proof handoff; useFlowControl exposes its existing clearProof operation. No active flow may replace a root context value or extend it with additional methods.

| Hook | Owner / public capability |
|---|---|
| useLoginFlow | LoginFlow: primary login, MFA proof/verification, registration actions, Google login start and local now/seconds |
| useRecoveryFlow | RecoveryFlow: validation, retry, request, resend, reset |
| useEmailChangeFlow | EmailFlow: link/authorization proofs and changeEmail |
| useGoogleFlow | GoogleFlow: startGoogle, changeGoogleConnection |

The declaration module imports React only, not the provider implementations. Route policies and lazy flow boundaries are unchanged. Feature cleanup is still internal via useFlowLifecycle; the callback is updated after commit instead of during render. Provider identity is not keyed by individual steps. No credential persistence, API/schema, backend authorization, dependency, CI or test changes. Missing-provider errors deliberately fail closed as programming errors. Runtime acceptance must exercise password/Google login, MFA, registration/verification/resend, recovery, email changes and Google linking/unlinking. This does not yet provide compiler-checked types or measured render improvements.

## Admission before feedback (TD-004 / TD-005)

`useAction.perform(action, intent, { isCurrent })` accepts an optional synchronous UI scope predicate. A superseded caller returns `stale` before acquiring exclusive admission, capturing feedback scope or clearing existing notices/errors. Current callers retain exclusive admission and must still check continuation after asynchronous work. `useRouteAction` passes the originating account scope. The session controller owns Continue selection/retry admission and captures the rendered session/revision for logout/revocation; after deferred service import it rechecks scope before dispatch. A completed server-side revocation still reconciles the affected record, irrespective of UI scope changes. The Continue view no longer wraps session commands in a separate feedback operation. Candidate metadata is not authentication evidence; profile confirmation remains server-authoritative.

Source-only increment. Validate stale callbacks before admission, route restart and A→B→A before service dispatch, Continue retry/selection, logout and all revocation variants, committed revocation reconciliation and 401 handling. No new dependencies, schema, API, tests or CI; browser/build acceptance pending. Other legacy callers still require migration.

## Team command ownership (TD-005 / TD-006 / TD-024)

TeamRoutes owns admission for all team commands and rejects callbacks from a superseded or unavailable read attempt before clearing feedback. Create has no read prerequisite. Switch rechecks attempt scope during grant acquisition; a stale invalid-session error still reaches reconciliation. Refresh invalidates the prior attempt synchronously. Views receive business commands and operation results, not raw perform. Team member form resets and step-up field cleanup are conditional on completed/failed outcomes, not skipped admission. Committed writes are not replayed or treated as rollback. Read and command implementation remain colocated for now. Verify create, list, switch, invite, role change, transfer, leave/delete, revoke, failure/retry and rapid refresh/route change locally. No build/browser acceptance yet.

## Operation and feedback subscription boundary (TD-015 / TD-028)

`OperationContext` exposes the memoized `{ busy, perform }` contract from the existing exclusive operation owner; `FeedbackContext` now exposes presentation feedback, connection/expiry status and server field issues with their existing setters. There is no second operation engine, state copy or compatibility alias. Busy/perform consumers in auth, account, security, team/workspace, route actions and flows use `useOperation()`. Layouts and form/flow consumers subscribe to `useFeedback()` only where needed. Operation admission, scope capture, error routing and session reconciliation are unchanged. This removes the direct feedback-context subscription for operation-only consumers; parent renders and other context updates may still render them. React profiler and runtime acceptance remain pending. SessionContext breadth and feedback action/state separation remain separate work.

## Session context capabilities (TD-015 / TD-016 / TD-028)

SessionController remains the sole owner of session state. `useSession()` now exposes only selected identity/profile and the existing selectedRef; `useSessionCandidates()` exposes chooser metadata and inspection status; `useSessionActions()` exposes session commands and post-mutation reconciliation. Connection/expiry presentation stays in FeedbackContext. Root-only expiry setters are no longer exported through session context. Selected identity and candidate projections are memoized independently. Session command callbacks deliberately retain their originating render scope; no latest-callback forwarding or compatibility aggregate hook is introduced. Command consumers can still re-render with the provider, and the shared selectedRef remains an internal mutable scope reference. No change to storage, server validation, API or session policy. Verify restore, continue, switch, login, password/email/Google reconciliation, team navigation and revoke/logout. Production build, browser acceptance and render profiling remain pending.

## Named navigation options (TD-014)

`navigate(page, { teamId, replace, restart })` is the ordinary public command. Workspace targets default to no same-target restart; auth targets and replace default to restart. An actual target change still clears transient proofs, feedback and drafts under the existing navigation policy. `restart: true` explicitly restarts a same-workspace view. Explicit `restart: false` on the same target preserves the scope; `replace: true` may still normalize the browser location. The former `navigateWorkspace` and positional arguments are removed. The route controller exposes `commitRoute(page, options)` only to application/session orchestration and flow-control transition; `NavigationContext` no longer exposes raw setPage. Flow providers use `transition(page)` without ordinary proof clearing, retaining their existing continuation guards. Blocked history restoration still commits the current route without advancing revision. Verify history, deep links, same-target navigation, retry timeout, registration and recovery proofs, Google/email transitions and team parameters. No build/browser acceptance claimed.

## Application composition ownership (TD-016)

ApplicationProvider composes existing subsystem contracts. useFlowController owns auth/account drafts, cooldown, proof cancellation and ordinary-navigation draft reset. useFeedbackState allocates notices, failures and scoped field issues before session setup; useOperationFeedback consumes that same state, centralizes clearFeedback for navigation/operation admission and returns memoized operation/feedback context values. useSessionController returns memoized identity and candidates plus render-bound actions, without a flat aggregate for context consumers. Root owns cross-subsystem navigation, history and expiry shell. Hook order and existing forward operation callback are preserved; no new provider/context or state duplication. Validate startup notice, field errors, proof transitions, cooldown, history, restore, sign-out and session expiry locally. No build or browser verification claimed.

## Minimal controlled form foundation (TD-018 / TD-019 / TD-020)

Use the existing `useFormValidation(values, rules, serverErrors, clearServerError)` as the single form validation lifecycle, with native controlled values and event handlers owned by each feature. Use `form.field(name, onChange)` for native field bindings; the hook passes the handler through unless current server error clearing is required. Rules are evaluated once in a single pass; cross-field rules still receive all values. `FactorField` intentionally returns a normalized value rather than a DOM event; do not attach native onChange bindings to it. InputField keeps native props and ARIA association with a fast path for absent descriptors. Existing submit admission and credential clearing remain feature-owned. No new form engine, dependencies, tests or CI. Manual acceptance: invalid/touched/submit errors, server field clearing, password and email flows, profile, MFA and workspace forms. No measured performance gain claimed.

## Snapshot-bound workspace and account commands

PersonalWorkspace binds route/account identity through useAccountScope. Its mutation admission requires the current read attempt; destructive commands additionally require the current security attempt. Stale continuations return staleOperation; confirmed session invalidation still propagates. Notification writes and Google link admit only current ready reads. ActiveSessions binds confirmations to the rendered list and checks readiness before and after deferred import; committed revoke-all reconciliation remains independent of the UI read. AccountData export checks route and mount both before admission and after response before downloading. No cache, mutation retry or new operation engine introduced. Verify route restart, account switching, read refresh, delayed response, stale confirmation, and successful mutation manually.

## HTTP failure and acknowledgement ownership

`request.js` validates API namespace after URL normalization, composes existing abort/deadline signals, and preserves Retry-After and request ID even when an error body cannot be parsed. Body stream TypeError becomes network_error (not confirmed session invalidity); invalid JSON remains unexpected_response. Retry-After uses integer delay-seconds or standard IMF-fixdate, converted to nonnegative seconds. Service decoders confirm `profile_saved` and `current_email_verification_required` (including nonnegative expiresIn) before feature continuation. Profile write still reads canonical server data rather than replaying a write. Registration delivery failure can carry a usable proof; keep the existing 503 handling and avoid flattening it into an ordinary failure. Source-only verification.
