# BDSPro V2

Backend Go được xây dựng từng bước bởi developer. Repo này bắt đầu mới, chỉ kế thừa tài liệu nghiên cứu có chọn lọc từ BDSPro cũ, không kế thừa implementation.

## Bắt đầu — luôn đọc từ nhánh main
- [Quy trình nhánh và phiên làm việc](docs/engineering/WORKFLOW.md): main điều phối tài liệu; dev tích hợp; nhánh requirement để code local.
- [HANDOFF.md](HANDOFF.md) và [TODO.md](TODO.md) xác định phiên/nhánh đang làm. Không lấy trạng thái từ chat cũ.
- Code Go ban đầu tập trung trong root `main.go`; test ở `main_test.go`. Chỉ tách khi có căn cứ.

- [REQUIREMENTS.md](REQUIREMENTS.md): mục đích, phạm vi và yêu cầu.
- [DECISIONS.md](DECISIONS.md): quyết định, căn cứ và điều kiện xem xét lại.
- [TODO.md](TODO.md): hàng đợi công việc duy nhất, mỗi task gắn với commit dự kiến.
- [S3: Authentication policy](docs/requirements/RQ-02-S3.md): các câu hỏi cần chốt trước khi xây dựng auth.
- [DEV-001](docs/tasks/DEV-001.md): nhiệm vụ HTTP đầu tiên, tự viết tại local.
- [AGENTS.md](AGENTS.md): nguyên tắc hướng dẫn và review.
- [HANDOFF.md](HANDOFF.md): prompt tiếp tục ở phiên mới.
- [Nguồn lịch sử](docs/research/README.md): tài liệu cũ chỉ để tham khảo.

Stack đã chốt: Go, PostgreSQL, sqlc, go-migrate. HTTP-first. Account-centric; đăng ký email/password/display name bắt buộc trong IND-01. Chưa có implementation; không có chứng nhận production readiness.

Tài liệu là baseline nghiên cứu do developer lựa chọn, không phải yêu cầu thương mại đã được doanh nghiệp nghiệm thu. Không sử dụng dữ liệu thật, secret hoặc credentials trong repo công khai.

## Active dev checkpoint — IAM baseline delivery

The original main-oriented bootstrap text above is historical for the current dev implementation. See [current IAM delivery scope and environment contract](docs/tasks/RQ-IAM-BASELINE-RELEASE.md) and [acceptance tracker](docs/tasks/RQ-IAM-SEC-TRACKER.md). APP_ENV=local for local Vite/Mailpit; deployed dev/production require explicit HTTPS origin, same-host loopback API behind proxy, configured Google callback and authenticated TLS SMTP. Main remains unchanged pending explicit reconciliation. No production deployment approval.

### Current signup and session target
Email signup takes username, email, password only. Complete display name and occupation after sign-in. New remembered sessions: 30-day idle, 90-day absolute. See deploy/README.md for environment and provider setup. Code-only; no new CI verification.

### Local code handoff (no CI)
Stop older binary; copy .env.example to .env if absent, set DATABASE_URL and AUTH_OTP_KEY, local Mailpit and optional Google. Run make sqlc, make migrateup, make server, then cd frontend && npm ci && npm run dev. Enable MFA only with dedicated key/ID. New migrations 24–26; do not run against production before manual acceptance. Workspaces and account deletion are now wired in React. See deploy/README.md for details.

The SEC-07 workspace implementation authorizes workspace metadata and membership; future BDS property/listing APIs must call the resource policy at their own transactional boundary. Do not claim production readiness or 100% acceptance. Transfer/delete workspace and account deletion require fresh password and active MFA factor if enabled. Historical tests are retained but not part of the current code-only handoff.

Final schema target is migration 27 (team-session grants). Earlier 24–26 handoff references are superseded. Team access requires a new sign-in after its 12-hour window or team-specific revocation; personal session remains valid.

## Final local IAM handoff
Canonical schema target: migration 29. Read [RQ-IAM-FINAL-HANDOFF](docs/tasks/RQ-IAM-FINAL-HANDOFF.md) before local setup. No CI, build or migration performed for this final source revision. SQLC source is canonical; run make sqlc locally. Do not treat partial business-resource integration or unapproved legal policy as complete.

## Current development database and frontend startup
Use a new empty database for migrations 000001–000022. `make migrateup`, `make migratev` (22), `make server`; the Makefile uses golang-migrate directly, with no schema-check target or fingerprint wrapper. Do not reuse historical databases at the same numeric version. Run `cd frontend && npm install && npm run dev` (or `npm ci` when a lockfile is present). Earlier migration numbers above are historical.
