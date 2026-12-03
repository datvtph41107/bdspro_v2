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
