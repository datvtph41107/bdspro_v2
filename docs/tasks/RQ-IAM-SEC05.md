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
