# RQ-IAM-SECURITY — SEC-05.0 / SEC-05.1a candidate

Date: 2026-12-01. Verified source base: `dev@f1709b897b1a0ece70355891200522c09dc33d92`.
Previous gate: [run 46629880617](https://github.com/datvtph41107/bdspro_v2/actions/runs/46629880617), job 142581435594, success. Migration 19 retained-data 18->19->18->19 and full 19->0->19 succeeded; HTTP 1.11s; Chromium 4.09s; external SMTP/live Google/production ingress not accepted. Main observed at af2dc6390612492b6599905cf6b8b5df2eb3e670.

This is a local candidate, not a remote commit or a released feature. No schema, route, cookie, existing session, recovery flow, Go module, frontend or infrastructure change. Global requirement remains 18/34 PASS; no SEC-05 top-level item passed yet. Root main workflow documents still describe ENG-01 and require local developer ownership and scoped remote authorization. Reconcile those documents before milestone promotion; do not silently overwrite them.

## Requirements and evidence

- Product reference: [Postman account settings](https://learning.postman.com/docs/getting-started/installation/account/settings/) — password confirmation, authenticator six-digit code, recovery codes consumed once, other sessions signed out on enable. Postman describes password accounts; it is not evidence for Google-only enrollment or internal storage. Proposed initial BDSPro enrollment scope: password-capable accounts, including previously Google-first accounts once a password is set; Google-only enrollment requires an independently reviewed binding policy. Enforcement must cover Google login for every MFA-enabled account.
- [RFC 6238 sections 4–6 and Appendix B](https://www.rfc-editor.org/rfc/rfc6238): HMAC-based OTP, default 30s step, bounded clock drift, single use after validation. Candidate uses six-digit HMAC-SHA1 (not SHA1 password hashing), random 160-bit secret, current +/- one step. Clock allowance is an explicit BDSPro candidate policy, not a Postman claim.
- [NIST SP 800-63B-4 3.1.4/3.1.5](https://pages.nist.gov/800-63-4/sp800-63b/authenticators/): protect shared verifier keys, authenticated protected transport, replay resistance and account rate limits. TOTP is not phishing-resistant; no AAL compliance claim.
- [Google Authenticator key URI convention](https://github.com/google/google-authenticator/wiki/Key-Uri-Format): Base32 secret, issuer, account label, algorithm, period and digits. URI is a credential; don't log, persist in frontend storage, include in external QR service URL, or expose in profile. Actual authenticator interop still needs acceptance.
- [Go crypto/cipher](https://pkg.go.dev/crypto/cipher#NewGCM): AEAD protects confidentiality and integrity. Candidate uses AES-256-GCM with fresh 96-bit nonce, dedicated key and AAD containing format version, key ID and stable user ID. Database-only read leak does not directly reveal seeds; compromise of application key/runtime or arbitrary DB writes is not covered. Same-user ciphertext rollback is not prevented by this primitive. Plan credential generation binding and lifecycle checks. The key must be independent of AUTH_OTP_KEY; no config or key provisioning in this candidate. Limit encryptions per key below 2^32, preserve old key material until all rows/backups that need it are retired, rehearse restore/rotation; missing or wrong key fails closed.
- [OWASP MFA guidance](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html): fresh enrolled factor for factor changes, recovery safeguards and security notifications. Existing BDSPro password-only fresh proof is not sufficient once MFA is active for sensitive changes.

## Source audit — pinned base

Scanned all 19 root non-test Go files. Two runtime `issueSession` callers: [user.go:532](https://github.com/datvtph41107/bdspro_v2/blob/f1709b8/user.go#L532), [google.go:284](https://github.com/datvtph41107/bdspro_v2/blob/f1709b8/google.go#L284). Only runtime direct `CreateSession` caller: [session.go:33](https://github.com/datvtph41107/bdspro_v2/blob/f1709b8/session.go#L33). HTTP session credential is written afterward at user.go:551 / google.go:311 through session_transport.go:117. Google auto-association mutates mapping and revokes sessions/proofs before issuance (google.go:263); do not commit these side effects before the applicable MFA policy is satisfied. Explicit link (google.go:314–364) does not issue a session but changes authentication method. Recheck policy under canonical identity transaction, not a stale pretransaction user lookup. Password reset (password_recovery.go:57) revokes sessions but must never clear MFA. Email change and sign-in mutation revoke old sessions (email_change.go:154, sign_in_methods.go:127–132). Reauthentication currently accepts only purpose-bound password proof (account_security.go:50–87).

## Implemented candidate files

- `mfa_totp.go`: secure secret generation, provisioning URI, RFC time-step code generation and matching; matching returns greatest matching counter, not an authorization or proof consumption. It does not read or mutate any account.
- `mfa_secret.go`: versioned authenticated encryption envelope, 53 bytes: 1 format + 4 key ID + 12 nonce + 20 encrypted seed + 16 authentication tag. No raw seed in envelope. User ID bound as authenticated data. Key selection/management not implemented.
- `mfa_totp_test.go`: six RFC 6238 Appendix B SHA1 vectors reduced to six digits, including leading zeros and post-2038 time; window, malformed input, wrong secret/code, epoch and URI round trip.
- `mfa_secret_test.go`: encryption round trip, nonce variation, wrong user/key/key ID, header/nonce/ciphertext/tag tampering, all truncated envelope lengths, invalid inputs.

Actual execution in isolated Go 1.23.2 linux/amd64 environment (repository go.mod requires 1.27.1; no full repo build or database in this lab):

```text
GO111MODULE=off go test -v -race -count=1 mfa_totp.go mfa_totp_test.go mfa_secret.go mfa_secret_test.go
--- PASS: TestTOTPReferenceVectors
--- PASS: TestTOTPWindowAndInput
--- PASS: TestTOTPSecretAndProvisioning
--- PASS: TestTOTPSecretEnvelope
PASS
ok command-line-arguments 1.019s
GO111MODULE=off go vet mfa_totp.go mfa_totp_test.go mfa_secret.go mfa_secret_test.go
PASS: go vet (isolated files)
```

## Decisions and cost

Use Go standard crypto primitives for bounded prototype; no new package dependency. `pquerna/otp` is an alternative worth reviewing before runtime integration; do not claim this implementation has the same assurance as a mature reviewed library. Use RFC vectors and independent authenticator acceptance to judge the candidate. A boolean `Validate` alone is insufficient for atomic counter consumption; verifier must carry matched counter to DB. No Redis or worker required for correctness in current PostgreSQL monolith. No traffic data or benchmark claim. No raw key or secret in logs, telemetry, error response or source; public RFC test vectors are synthetic. New key storage, backup, rotation, and migration costs are not eliminated by using standard library.

## TODO and acceptance (one active increment)

| ID | State | Work / acceptance |
|---|---|---|
| SEC-05.0 | SOURCE AUDIT | Pinned caller audit done; review auth changes and lock ordering in implementation. |
| SEC-05.1a | LOCAL UNIT PASS | RFC primitive and AEAD envelope; full repo CI not run. |
| SEC-05.1b | NEXT | Decide key config and backup/rotation, pending enrollment schema + session-bound expiry + fresh password proof. Generate SQLC and test migration 20 on disposable DB. No enabled credential exposed. |
| SEC-05.2 | PENDING | Atomic replay counter scoped to credential generation; account rate budget cannot be reset by creating another proof; use DB transaction for consume + action. |
| SEC-05.3 | PENDING | Generate high-entropy single-use recovery codes, hash at rest; atomic consume, regeneration invalidates prior set, show once. |
| SEC-05.4 | PENDING | Password and Google primary-auth intermediate proof (short-lived, hashed, browser/user/method/staySignedIn bound). No authenticated session, cookie or sign-in notice before success. Defer mapping changes until authorized. Revalidate proofs after account/security changes. |
| SEC-05.5 | PENDING | Enable/disable and credential replacement, fresh existing-factor proof, revoke other sessions on enable, reset/Google/link/unlink/email changes cannot bypass MFA. Lost-all-factors recovery needs reviewed process; no email-only disable. |
| SEC-05.6 | PENDING | Real authenticator interoperability, concurrent DB replay, HTTP, Chromium, parity, rollback, operations. Only then enable enrollment. |

## Transaction design for next increment (illustrative SQL, NOT applied)

Candidate state separates pending enrollment from enabled credential. Use one active credential per user until a business need for several; `user_id` canonical owner, generation/version to prevent stale verification; pending encrypted secret bound to issuing session and expiry. A generation is replaced atomically, not overwritten by a stale confirm. Record enrollment counter as consumed when enabling; initialize no-used counter via NULL or -1 under checked schema. Separate high-entropy recovery codes and login proofs have independent lifecycle. Names and physical schema are not approved or committed.

The final verifier must perform conditional counter consumption in the same transaction as its protected action, e.g.:

```sql
UPDATE user_totp_credentials
SET last_used_step = $3
WHERE user_id = $1 AND generation = $2
  AND (last_used_step IS NULL OR last_used_step < $3)
RETURNING user_id;
```

This assumes row is already an active credential and user/flow/generation/deadline checked in transaction. Exactly one row is required for authorization. Zero rows = stale/replay/failure; do not issue session. Use matching generation and authoritative server clock at transaction boundary. Concurrent same-counter requests should produce one successful commit and no second session; failure in session insert rolls back counter consumption. No proof that this works in current PostgreSQL until migrations, SQLC and concurrent integration tests run.

Do not deploy old binary against schema with active MFA. Downgrade that would remove enabled credentials must fail closed or require an explicitly reviewed recovery procedure. Empty-schema rollback rehearsals are not evidence that active MFA can safely be rolled back. No migration or real database mutation in this candidate.

## SEC-05.1a verified / SEC-05.1b pending-only persistence candidate

CI [46638832305](https://github.com/datvtph41107/bdspro_v2/actions/runs/46638832305), job 142612336544 at 6ca38cda5edcd2f39eeb334e52cc2f9cfae2b064 SUCCESS: strict SQLC parity, migration 19/full rollback, all four TOTP/AEAD tests, HTTP 1.14s and Chromium 6.27s. This supersedes the initial local-candidate status above; no active MFA yet.

Decision (provisional, review before activation): one pending enrollment per session rather than duplicate user ownership or an extra unique index; user is derived from sessions. Independent sessions can have pending setups; future activation must serialize per canonical user, reject a second active credential and invalidate all remaining pending setups. Session-bound generation (16 random bytes to be issued by the future endpoint) is a stale-operation guard, not authentication. Ciphertext AAD binds generation in addition to user and key ID; 53-byte envelope unchanged, no previously persisted envelopes existed. AAD does not prevent rollback of a complete matching old row by a DB writer. Five-minute pending TTL is a BDSPro proposal capped by existing session deadlines; active session view is rechecked on reads/writes. Password-capable accounts only; fresh password proof, rotation, authorization and rate limits still required in runtime. No API or active credential table is added. Pending expiry is logical; cleanup deferred. Rollback drops pending setup only; never removes active credentials. Retained-data gate rehearses 19->20->19->20 and full 20->0->20. Tests at generated SQLC boundary are authored, not yet executed.

Key config: optional pair MFA_TOTP_KEY / MFA_TOTP_KEY_ID until activation; malformed/partial/zero/shared registration key rejected without logging input. Single key accepted at this stage, no automatic generation or rotation. Keep key backups separate from DB, retain original keys for retained data/backups; do not change ID/key while ciphertext needs it. Multi-key read/rotation, active-credential startup safety and restore drill required before active MFA. No external service/API key, no secret in repo. No new dependency, main change, deployment or session lifetime change.

SQLC v1.31.1 clean generation required; committed generated files deliberately unchanged until exact CI candidate synchronization. Strict parity may fail before compilation by design; do not mark migration or integration PASS until full gate. Next: synchronize generated bindings, verify retained data and pending SQLC queries; then design active credential + replay and recovery enforcement. Global checklist remains 18/34 PASS.

## SEC-05.1b generated synchronization / Postman business policy reconciliation

Run [46639634507](https://github.com/datvtph41107/bdspro_v2/actions/runs/46639634507), job 142615091691 at b74769f62e551d6d802b32e205984f4efc109a37, failed at strict generated parity before Go compilation or DB execution. Candidate artifact 15484177350, ZIP SHA-256 ec89d6aa092181d209298fcd1ff83f54083083a331c936bcf39b14beca386f0a matches metadata; archive HEAD, SQLC v1.31.1 and all 13 individual SHA-256 checks verified. Only models.go and pending_totp_enrollments.sql.go differ; verify all 13 Git blob hashes against the candidate before updating dev. No manual generated algorithm changes. Migration 20 and persistence tests still require green CI.

Product evidence refreshed 2026-12-01: [Postman v12 Account Settings](https://learning.postman.com/docs/getting-started/installation/account/settings/) documents password-based enrollment, authenticator confirmation, download of single-use recovery codes, sign-out of other active sessions, regeneration, and password confirmation when disabling. [Sign in](https://learning.postman.com/docs/getting-started/installation/account/sign-up-for-postman/) documents authenticator/recovery-code prompt and support contact from registered mailbox when recovery codes lost. It does not establish provider-specific enforcement, internal schema, key storage, code count, or MFA proof TTL. BDSPro decisions: one active TOTP credential per canonical user initially; enrollment requires fresh password; Google-only enrollment deferred until separate binding policy (Google-first users can set password). Once enabled, all new password and Google sessions require MFA. Disable/regenerate require fresh existing-factor proof in addition to appropriate primary reauthentication (stronger than documented Postman disable UX; OWASP MFA guidance), invalidate superseded proofs/codes, notify security event. Password reset may change password but never clear MFA. Lost all factors: no automatic mailbox-only disable; support-assisted recovery requires separate reviewed identity/operations policy, not an existing service. Recovery codes must be issued before activation can be exposed, shown once, never emailed or stored raw. No active credential, endpoint or new service in this commit. Existing session deadlines unchanged.

Next after green migration 20 gate: active credential and atomic counter consumption (NIST SP 800-63B-4 authenticator guidance, RFC 6238). Concurrency acceptance must include distinct committed transactions, rollback of consume when protected action fails, stale-generation rejection, and a fail-closed downgrade policy. Do not enable real accounts until recovery and universal issuance enforcement are tested.

## SEC-05.1b verified / SEC-05.2 active credential persistence candidate

CI [46640667213](https://github.com/datvtph41107/bdspro_v2/actions/runs/46640667213), job 142618654518, HEAD 37ca03473099af24dee218b666d7f615696ce03d SUCCESS: exact SQLC parity; retained 19->20->19->20; full 20->0->20; pending session/generation/expiry/revocation query checks; key config; HTTP 1.04s; Chromium 6.15s. No live provider or real MFA enrollment.

Migration 21 creates one active TOTP credential per canonical user, unique generation, validated envelope length, nonnegative last accepted step (enrollment must consume the initial step). No default unconsumed counter, separate enabled flag or production insert endpoint. Conditional UPDATE advances only strictly greater step for exact generation; caller must verify code and perform consumption + protected action in same identity-locked transaction. The new integration test uses two real concurrent committed transactions and a deliberate subsequent SQL failure to prove rollback. Guarded down SQL locks table and refuses if active rows exist; gate invokes actual down file directly on synthetic active fixture to verify refusal without dirtying migrate metadata, then tests empty downgrade and full 21->0->21. This does not make old binaries safe once MFA activated: no runtime activation until universal enforcement, recovery and rollback procedure ready. Tests are authored, not executed yet. Generated SQLC candidate synchronization and full CI required. See RQ-IAM-MASTER-FLOW.md for overall business map. Global requirement remains 18/34 PASS. No main change, external key, dependency or deployment.

## SEC-05.2d generated synchronization checkpoint

Run [46641714323](https://github.com/datvtph41107/bdspro_v2/actions/runs/46641714323), job 142622304032, HEAD aebb017e27d2872d7c86ca93d3eae6687e1c34c3, failed at strict SQLC parity before build or migration execution. Artifact 15485937978 archive SHA-256 2d8a5013952c6311ae93e0d3fe2e080aadb3ba19606a21ca4e3bd40b1a43bbc2 matches GitHub metadata; archive HEAD and SQLC v1.31.1 match; 14/14 individual SHA-256 checks verified from downloaded bytes. Synchronize models.go and user_totp_credentials.sql.go and verify all 14 Git blob hashes before ref update. Full integration including real concurrent counter consumption and protected-action rollback still pending.

Next bounded task SEC-05.3 (only after green replay gate): recovery codes generated locally from cryptographic randomness, independent of TOTP and email OTP. Postman documents one-use recovery codes, download and regeneration; does not specify entropy/count/internal storage. BDSPro proposed initial policy: 10 independently generated 128-bit codes, Base32 display with grouping, strict canonical parsing, SHA-256 hash of high-entropy decoded bytes at rest, never store or email raw codes. One-time display only at successful activation/regeneration; if response is lost, require fresh existing-factor proof for regeneration. Store codes by user and current authenticator generation, unique hash per user/generation; atomic DELETE or conditional consume with protected action in same transaction; regeneration invalidates all old codes, disabling removes them. Account-level shared verification budget across TOTP/recovery, no reset by issuing a new proof. Do not expose codes or activation until enforcement and recovery lifecycle verified. Lost all factors remains a separately reviewed policy, not email-only MFA bypass. Count, entropy and naming are candidate BDSPro decisions, not inferred Postman internals. No changes to runtime behavior, schema beyond migration 21, external services or main.

## SEC-05.2 verified / SEC-05.3 recovery code candidate

CI [46642254831](https://github.com/datvtph41107/bdspro_v2/actions/runs/46642254831), job 142624155408 at 0aa3b1d16626a3f54fd1c2ce59c523d13058a2e6 SUCCESS: strict parity, guarded downgrade retains active credential, full 21->0->21, actual concurrent replay and protected-action rollback, HTTP 1.31s, Chromium 4.80s. No actual MFA activation or login.

Postman [Account Settings](https://learning.postman.com/docs/getting-started/account/settings/) documents single-use recovery codes and regeneration. [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) saved recovery guidance uses at least 64 random bits and hashed storage; BDSPro 128 bits/code, ten codes, SHA-256 hash of decoded high entropy bytes; this is not an AAL/compliance claim. Display uppercase Base32 26 chars, groups 4-4-4-4-4-4-2, accept exact grouping or ungrouped only; reject noncanonical pad bits and malformed input. No raw code in DB, email or logs. Candidate random generator, strict parser and unit test; no runtime consumers yet.

Migration 22 stores (generation, code_hash) with generation FK to globally unique active credential; user derived through credential and checked on every query. On credential removal cascade removes associated hashes; generation updates must remove old codes first. Down refuses while any active credential exists, even with exhausted codes. Insert/delete/count methods are persistence only; canonical user lock and fresh proof required at caller, protected action and consume commit together; full replacement delete+insert in one transaction, return raw codes only after commit. No endpoint, rate budget or key rotation exposed. Tests authored for wrong user/generation, simultaneous committed consume, failure rollback, replacement rollback/commit and old-set rejection, retained-data downgrade and full 22 rollback. Generated bindings deliberately pending exact artifact sync. Overall 18/34 PASS; normalized master tracker RQ-IAM-SEC-TRACKER.md.

## SEC-05.3d generated synchronization checkpoint

Run [46643219649](https://github.com/datvtph41107/bdspro_v2/actions/runs/46643219649), job 142627541763, HEAD dece8e82d302fe432dec0e75b6ebbc892e39570a, failed at strict SQLC parity before Go compilation or migration execution. Artifact 15484664968 archive SHA-256 6b3f9a1ab2f9c4838f1fe4228f024e13bf805caee4a27829368d718864b7034d matches GitHub metadata; archive HEAD and SQLC v1.31.1 match; 15/15 per-file SHA-256 checks verified directly from downloaded ZIP bytes. Synchronize models.go and totp_recovery_codes.sql.go and verify all 15 Git blob hashes before ref update. Full integration, downgrade and atomic recovery replacement/consumption tests pending. No endpoint or MFA activation change. SEC-05.4 starts after the replay and recovery persistence gate is green.
