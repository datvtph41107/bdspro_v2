# Email authentication V1 — review candidate

Scope IND-R01–07, ENG-03. Base de6accc. Local only; do not expose publicly. No database migration was executed and no SMTP was contacted by the assistant. Build, sqlc generation, database integration and concurrency tests NOT RUN (environment cannot clone/download Go dependencies and lacks sqlc). Main control documents unchanged; this direct dev review commit is authorized by the current developer request.

## Schema
- 000001 users: remove UNIQUE from the existing create migration; keep existing primary key, NOT NULL and defaults.
- 000002 email_verifications: candidate display name and Argon2id password hash, email, browser-token hash, OTP MAC, expiry and attempts. Candidate becomes a user only after proof, preventing an attacker-selected password from becoming active through someone else's registration.
- 000003 password_resets: one current reset per user, browser-token hash, OTP MAC, reset proof hash, expiry and attempts.
- 000004 sessions: hash of random 256-bit bearer credential, user ID, expiry.
- No ALTER history, foreign keys, CHECK, UNIQUE or extra indexes. Application email writers serialize using pg_advisory_xact_lock inside a transaction. This only protects cooperating writers. Before production enforce database invariants and indexes, schedule expiry cleanup, review delivery/rate limits and deploy TLS.
- Existing sqlc user queries are reused. New transaction queries currently use pgx directly; no fabricated generated files. Move new queries into db/query and regenerate with installed sqlc as a follow-up before schema acceptance.

## Contract (proposed for review)
All requests JSON, except GET /me and logout (Authorization: Bearer accessToken).
| Method/path under /api/v1 | Body | Success |
|---|---|---|
| POST /auth/register | displayName,email,password | 202 browserToken; 409 existing email |
| POST /auth/register/resend | email,browserToken | 202 |
| POST /auth/register/verify | email,browserToken,code | 201 user |
| POST /auth/login | email,password | 200 user,accessToken,tokenType,expiresAt |
| GET /me | none | 200 user |
| POST /auth/logout | none | 200 |
| POST /auth/password/forgot | email | 202 browserToken |
| POST /auth/password/reset/verify | email,browserToken,code | 200 resetToken |
| POST /auth/password/reset | email,resetToken,password | 200 |

Defaults selected for review: minimum 15 Unicode characters, max 256 bytes; 8-digit OTP, 5-minute expiry, 5 guesses, 60-second resend cooldown; 15-minute recovery proof; 7-day session absolute expiry. Browser token is a client-held secret, not a device fingerprint or cookie. Keep in transient client storage; do not log it. Recovery retries use forgot after cooldown; client should keep previous browserToken until a new email arrives. The generic forgot response does not fully eliminate SMTP timing-based enumeration. Register 409 intentionally exposes existing email, subject to product review. Source/target process-local throttling resets on restart; no trusted proxy, persistent limiter, cleanup worker, distributed coordination or production readiness claim. Argon2 work concurrency capped at 4, database operations bounded by DB_QUERY_TIMEOUT. SMTP only after DB commit, no delivery queue, recover via resend.

## Local review
Set AUTH_OTP_KEY to output of openssl rand -hex 32; do not commit .env. Configure local DB and existing SMTP. Run gofmt, go build ./..., go vet ./..., and sqlc generate only in local review. Do not migrate the developer database until schema is approved. Later use a disposable DB for migration up/down, concurrent registration, verification replay/expiry/wrong browser/attempt exhaustion, SMTP failure and resend, login rejection, /me, logout, recovery replay and all-session revocation. Inspect generated diff before acceptance.
