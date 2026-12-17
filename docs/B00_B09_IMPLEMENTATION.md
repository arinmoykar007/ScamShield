# B00–B09 · Backend implementation and handoff

The frontend checkpoint is `940898f793d37f8189e36b2bc10ee39d5f260e42`. The [F17 contracts](../frontend/src/services/contracts.ts) guide the API. The approved frontend continues to use its local services. External review approved the B00–B09 backend foundation and its targeted connectivity and security verification for the combined checkpoint. Production readiness remains open.

## Run locally

Use Node 24.19 or later in `backend/`. Install locked packages with `npm ci`. Copy `.env.example` to `.env` only when the local file is absent. Git ignores it and the development outbox. Keep both private. Use a separate database and key for each environment.

- Set `NODE_ENV=development`, `PORT=4000` and `ORIGINS=http://localhost:5173`. Use comma-separated exact origins without paths. Use a consistent hostname on both sides for same-site cookies.
- Set `MONGODB_URI` locally to the Atlas SRV connection string for the restricted user with path `/scamshield`. Percent-encode reserved characters in credentials. Use a replica set for transactions. Keep TLS verification enabled. Never use a Vite variable or paste the connection string into bug reports.
- `SECURITY_KEY` is a private 32-byte random value encoded as 64 hexadecimal characters. The initial ignored file already has one. Preserve it securely. Replacing it breaks existing authenticator secrets and CSRF proofs. Plan key migration before any rotation.
- `npm run atlas` performs an Atlas-only ping and one projected read without printing the record, building indexes or writing fixtures. `npm run dev` starts the API on loopback after connecting and creating missing declared indexes. `npm run build` then `npm start` runs the compiled server. SIGINT and SIGTERM stop HTTP and disconnect MongoDB.
- `npm run seed` is optional and restricted to a standalone local URI of the form `mongodb://127.0.0.1:27017/scamshield` in development. It inserts only the current rule manifest if absent. It creates no accounts. Never point tests or fixtures at Atlas.
- `npm run provision -- <userId> --confirm` promotes an existing verified, unsuspended member with MFA, invalidates sessions and records the action. Only a trusted operator with database access may run it. Verify the account ID independently. There is no default administrator or public role assignment.

## Design and boundaries

B00 selected one Express 5 process, strict TypeScript, MongoDB with Mongoose and Zod at the HTTP boundary. B01 added backend-only scripts and dependencies. B02 provides Helmet, exact-origin CORS, request IDs, a 32 KiB JSON limit, centralized errors and in-process IP rate limits. Pino records request ID, method and status without URLs, payloads, cookies or exception messages. Logging redaction is additional protection. Liveness is independent of the database. Readiness checks MongoDB.

B03 uses timestamped version 1 documents. `schemaRevision` supports Mongoose document versioning. For incompatible changes introduce a new document version, test a bounded backfill on an isolated copy, verify counts and indexes and plan rollback before removing old fields. Startup never drops indexes. No automatic production data migration is provided.

| Model | Stored data and indexes |
| --- | --- |
| User | Unique normalized email, Argon2id hash, verification, suspension, role, security epoch, encrypted MFA, recovery digests and embedded preferences with their own revision. |
| Session | Unique opaque-token digest, owner and expiry index, TTL, stage, coarse device and recent activity. Pending enrollment expires after five minutes. |
| Token | Unique digest and unique owner/purpose pair. TTL and application expiry checks for verification and recovery. |
| Scan | Owner, creation time and ID index, terminal status, severity, score, rule labels and release. TTL. No original, URL, attachment, transcript or matched text. |
| RuleSet | Unique release, pattern descriptions, weights and digest for explicit local fixtures. Only reviewed source code executes. |
| Audit | Actor/time and time/ID indexes. Security events, target IDs and controlled action names. 90-day TTL. |

Roles and permissions are fixed server policy in `database.ts`. Users can only access their own resources. Administrators get member status changes and audit reads. Other F13 permission controls remain illustrative. Administrator actions require an MFA-enabled account. Status changes require a fresh password and unused authenticator step and cannot target administrators. Changes and session invalidation share a transaction. TTL cleanup can lag, so credential and scan reads independently check expiry.

## API v1

Use `/api/v1` as the prefix. `GET /openapi.json` exposes operation names, request schemas, authentication parameters and common errors. The table summarizes responses. Mutations require an allowlisted Origin. When a valid session cookie exists, also send `X-CSRF-Token` from the current session response, including during challenges. Refresh it after rotation. Use JSON bodies. Error responses contain `code`, `requestId` and optional field code arrays under `errors`. Handle 401, 403, 404, 409, 413, 422, 429, 501 and 503 explicitly. Never retry a write blindly.

| Methods and paths | Behavior |
| --- | --- |
| GET /health, /ready | Process liveness and database readiness. |
| POST /auth/register, /auth/resend, /auth/verify | Registration with terms acceptance and generic acceptance response. Verification requires the email code and registration password. Verify before login. |
| POST /auth/login, /auth/challenge, /auth/extend, /auth/logout | Rotate on login, successful second factor or extension. Logout revokes the cookie session. |
| GET /auth/current, /auth/sessions and DELETE /auth/sessions/{id} | Guest, challenge or active session, up to 100 active device summaries and owner-only revocation. |
| POST /auth/recover, /auth/reset, /auth/password | Request a reset, consume a proof or change a password with reauthentication. Revoke all sessions and outstanding proofs on success. |
| POST /auth/totp/setup, /auth/totp/enable, /auth/totp/disable | Password-confirmed enrollment URI, challenge confirmation and eight one-time recovery codes, or password and factor to disable for members. |
| POST /admin/users/{id}/status and GET /admin/audit | Suspend or restore a member with a reason code. Audit uses page and pageSize with a limit of 50 per page. |
| GET and PATCH /account/profile, /account/preferences | Own profile and validated settings. Email, role and security fields cannot be patched. Language codes en, hi and bn. Essential security alerts remain enabled. Preferences do not deliver notifications. |
| POST /scans and GET /scans/{id} | Synchronous analysis and owner-only retained summary. A transient result ID has no stored record. |
| GET /dashboard | Own retained totals, severity counts, UTC daily activity and five recent summaries. Empty arrays and zero counts for new accounts. |

B04–B06 use Argon2id (19 MiB, two iterations, parallelism one), random 256-bit session identifiers, SHA-256 token digests, HttpOnly SameSite Strict cookies and a session-bound CSRF proof. Production cookies use Secure and the __Host- prefix. A normal session lasts 15 minutes, remembered sessions 60 minutes and challenges five minutes. Verification and reset links expire in 24 hours and 15 minutes respectively. AES-256-GCM binds the TOTP secret to the user ID. An atomic step check rejects replay. Recovery codes are random, hashed and consumed atomically.

The development Mailer writes private JSON letters into ignored `backend/secrets/outbox/`. Retrieve the code locally and remove letters after use. The outbox contains live development proofs. Production has no delivery provider and returns 503 on mail-dependent requests. Generic responses and dummy login hashing reduce account disclosure. Timing resistance, distributed throttling and abuse monitoring need deployment review. The server assumes direct loopback access and does not trust forwarded IP headers. Configure TLS, proxy trust, secrets management and durable audit controls before hosting.

Security references include [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) and [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238).

## B07–B09 and F17 compatibility

The backend compiles the existing pure [analysis](../frontend/src/features/scans/analysis.ts) and risk modules from the repository. Keep both trees available at build time. Release `f17-v1` counts urgency 28, sensitive information 34, identity claims 10, payments 32, prizes 18 and web addresses 12 once per rule. Scores cap at 100. Moderate starts at 30, High at 60 and Critical at 80. Unknown has a null score. Bump the release and update parity tests before changing policy. No database regex is executed.

Input moves through validation, local evaluation, evidence checks and an optional summary write. Invalid input fails before storage. Database errors return a failure. There is no background job or fabricated pending result. Evidence uses half-open UTF-16 offsets into the approved original representation, including From and Subject lines for email. Text is limited to 5,000 code units, sender to 254 and subject to 200. URL host, transport and credential-path flags are informational and add no points. No site is visited. No classification verifies a scam or guarantees safety. Reviewed screenshot text can use the same rules. An attachment request returns 501. OcrProcessor is an interface only.

History is off by default. Session-only mode writes nothing. Enabling history and choosing 30 or 90 days permits summaries. Shortening retention shortens existing expiry, and disabling history removes owned summaries. Original retention is unsupported. The dashboard excludes expired records. No full history, notification delivery, OCR, LLM, reputation lookup or live frontend adapter is included.

F17 adapters still need to reconcile verification-first registration, CSRF, the asynchronous delivery workflow, step-up proofs, summary-only storage, partial admin operations and response validation. Rule labels and reasons remain in the existing language. The safety warning and recommendation support all three languages. Existing frontend visual, editorial, accessibility and simulation limitations remain.

## Verification and review status

Run `npm test` for Vitest and Supertest. Tests create disposable loopback MongoDB 8.0.12 replica sets using mongodb-memory-server-core and an in-memory test mailer. The first run requires an external MongoDB binary download. No Atlas credentials, Docker, installed database service or external delivery provider are needed. Run `npm run typecheck`, `npm run build`, `npm run lint` and `npm run format:check` from backend.

- B00–B03 initially passed 7/7. B04–B06 exposed an immutable default issue on session hydration. The two affected MFA tests passed after correction. B07–B09 passed 14/14.
- Consolidated backend results were 32/32 across three files, including 8 infrastructure, 10 authentication/authorization and 14 member and scan cases. Build, type checking, ESLint, formatting and a compiled OpenAPI smoke check passed. After stricter URI placeholder and TLS validation, all 8 core tests and the build, type, lint and formatting checks passed again. The npm production audit reported zero known vulnerabilities at verification time.
- The unchanged frontend ran once with 849/850 passing. The private deep-link test missed the Scan history heading. Its route file passed 10/10 in isolation, including that case. No repeat visual audit or Figma changes.
- The initial Atlas smoke test stopped before authentication with TLS alert 80 on all three nodes, including with the Windows trust store. IPv4 also failed. After the owner updated Atlas network access and the database password, a duplicate local URI assignment label was removed. The validated SRV URI selects `scamshield`. With TLS certificate verification enabled, authentication, ping and projected reads of users and sessions passed. No Atlas data was written.
- Before rotating the local `SECURITY_KEY`, read-only checks found no stored TOTP secrets, pending enrollment ciphertext or active sessions. The new random 32-byte key passed configuration validation, a synthetic AES-GCM round trip, rejection of the old key for new ciphertext and a CSRF proof change check. The existing Atlas smoke command passed again after rotation. Four targeted configuration, session, CSRF and MFA tests passed on isolated databases. The local environment file remains ignored by Git.

## Roadmap and scope

| Phase | Scope |
| --- | --- |
| B00–B03 | Contract audit, initialization, HTTP infrastructure and MongoDB foundation. Implemented locally. |
| B04–B06 | Authentication, account security and authorization. Implemented with development email delivery. |
| B07–B09 | Profile, preferences and dashboard, scan processing and rule engine. Implemented within the limits above. |

The following table records the original proposal at the B09 checkpoint. The [B10–B20 implementation record](B10_B20_IMPLEMENTATION.md) supersedes this proposed numbering and describes the current services and provider limitations. B21–B24 remain unstarted.

| Phase | Proposed area |
| --- | --- |
| B10 | Private evidence upload and storage controls |
| B11 | Screenshot OCR and review |
| B12 | Isolated URL reputation checks |
| B13 | AI processing safeguards and explanations |
| B14 | Safety plans and result feedback |
| B15 | History, comparison, exports and deletion |
| B16 | Private reporting and consent |
| B17 | Community publishing and moderation |
| B18 | Learning and simulations |
| B19 | Notifications and delivery |
| B20 | Account lifecycle and support |
| B21 | Remaining administrative workflows |
| B22 | Live frontend adapters and contract tests |
| B23 | Security, privacy, accessibility and reliability verification |
| B24 | Operational readiness and deployment review |
