# B26 and B27 production readiness

**Decision — ready for a restricted B28 commissioning trial after approval. Hold public sharing until the hosted checks pass.** This assessment covers the approved checkpoint `86ec581` on the approved B25 baseline `59ecac3`. No hosting account, deployment, remote push, purchase or Atlas operation was performed. B28 is unstarted and B29 remains deferred.

## B26 findings and changes

| Priority | Finding | Disposition |
| --- | --- | --- |
| Blocker addressed locally | A placeholder rewrite and socket-only throttling could collapse clients into a single rate bucket. A caller could reach Render directly. | B28 supersedes the original rewrite with a [Vercel function](../frontend/api/proxy.ts) that pins the destination and sets the private request header. Render verifies it before using the first forwarded IP, with IPv6 subnet grouping. Invalid requests fail closed. Direct liveness and bounded readiness remain available. |
| Blocker addressed locally | Startup accepted unsafe or incomplete combinations of deployment variables. | Require an independent proxy key, a single HTTPS origin and authenticated Atlas SRV URI. Reject disabled certificate verification, unsafe connection options, test-domain production email and a Render service running in development mode. The existing development IPv4 repair remains unchanged. |
| Blocker requiring owner action | No verified hosted origins, isolated Atlas credentials, approved outbound access, or production secrets were available. | Follow the [B28 commissioning sequence](B24_DEPLOYMENT.md#b28-rollout-after-separate-approval). Never connect the public demo to private development records. The first connection creates indexes, including TTL indexes. |
| Blocker requiring hosted evidence | Header replacement, IPv4/IPv6 behavior, cookie round trip, routing and capacity can differ on the provider network. | Keep access restricted until the real ingress, two-network throttling, cold-start and isolation checks pass. If forwarding is changed by another proxy, halt release. |
| Important improvement | A cold service could exceed the 15-second session request timeout. | Allow 90 seconds for the session read. Never automatically replay writes. Use refresh or manual recovery after checking the outcome. |
| Important improvement | In-memory Gemini limits reset on restart. | Reserve calls atomically in MongoDB using one shared key per Pacific calendar day, majority acknowledgement and TTL cleanup. Failure consumes a reservation or skips the provider. Limits persist across restarts and provider instances sharing that database. |
| Important improvement | OCR capacity on the free service is unproven. | Allow manual reviewed screenshot transcripts with production extraction disabled by default. A supervised trial can enable extraction. API health reports the disabled state to admins. |
| Optional later work | General email delivery, production AI assistance and broader public usage. | Enable providers only after configuration and separate approval. Review distributed abuse controls, monitoring, data retention and backup policy before accepting real private material. |

### Authentication, isolation and abuse controls

Simple registration signs members in without proving email ownership. Duplicate signup returns a generic conflict but availability remains observable. Passwords use Argon2id. Opaque sessions are stored by digest, expire in 15 minutes or 60 with remember-me, and rotate on authentication. Challenges last five minutes. Logout, revocation, suspended users, account export and deletion, proof requirements, admin authorization, MFA and cross-user isolation have automated coverage.

Production uses a host-only `__Host-ss` cookie with Secure, HttpOnly, SameSite Strict and path `/`. Existing sessions require CSRF tokens for writes, including challenges. Mutations require the exact registered origin. Requests use same-origin browser credentials. The API sets no-store and Helmet headers. Vercel configuration adds same-origin script and connection restrictions, denies embedding and limits referrer disclosure. Inline styles remain allowed for the approved UI. No client secrets are required.

Ordinary rate limits are still in process memory and reset after restarts. Keep a single instance for the trial. Monitor registration, failures, CPU and bandwidth. Counters do not provide DDoS protection. The direct endpoint still receives network traffic before application rejection. Do not treat CORS as authentication. API logs use request IDs, methods and statuses. Inspect hosted log retention and query-string exposure before handling sensitive data.

### Email and scanner behavior

The private local configuration has Resend disabled and uses a test sender. [Resend limits its test domain](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain) to the owner mailbox. General verification, password recovery and new enrollment requiring verified ownership remain unavailable. The existing unavailable-recovery flow stays in place. No code is exposed. Existing MFA remains required. A domain the owner controls, provider verification, DNS records and an approved sending credential are needed for general mail. No domain purchase is required for a restricted demo with email disabled.

Deterministic b25-v3 scoring and thresholds remain unchanged. Production-boundary fixtures covered Message 0 and 32, URL 68, reviewed Screenshot 93 and Email 100, with all four risk bands, evidence, actions and retained summaries. URL analysis does not resolve or visit the submitted destination. It cannot establish website safety. The reputation provider remains unconfigured.

Gemini stays off for commissioning. This session used only mock providers. When explicitly enabled and consented, the request contains fixed labels, strengths, input kind and language. No scan text, images, URLs or account identifiers go to the model. The fixed destination disallows redirects. A six-second deadline, two concurrent requests per process, a 16 KiB response ceiling and label/category validation constrain assistance. Assistance reorders guidance only. Daily accounting follows [the provider reset window](https://ai.google.dev/gemini-api/docs/rate-limits). The database cap cannot guarantee a free allowance, provider rate or billing status. Other applications and databases using the same project can also spend quota.

### OCR capacity

[Render Free web service resources](https://render.com/docs/compute-plans) are listed as 512 MB and 0.1 CPU. These observations used the compiled local Windows worker, synthetic high-contrast images, a loaded application process and a single extraction at a time. Child peak RSS came from Node resource usage at response time. Parent RSS was sampled separately. It excludes a loaded production database pool, concurrent requests and hosting overhead.

| Sample | Elapsed | Child CPU time | Child peak RSS | Parent RSS |
| --- | ---: | ---: | ---: | ---: |
| English 1366 × 768 | 1.07 s | 1.56 s | 183 MiB | 110 MiB |
| English 2000 × 4000 | 1.82 s | 2.53 s | 205 MiB | 111 MiB |
| Hindi 1366 × 768 | 0.91 s | 1.14 s | 115 MiB | 112 MiB |
| Bengali 1366 × 768 | 0.85 s | 1.26 s | 114 MiB | 112 MiB |

All four extracted text. The initial measurement hook failed in worker threads without IPC. Restricting the hook to the child with IPC fixed the measurement. Product OCR code did not need instrumentation changes. Memory appears plausible for these samples. CPU time under a 0.1 CPU allocation could exceed the 20-second worker deadline. Linux binaries, larger or noisier images, simultaneous authentication and real proxy limits require a hosted trial. Keep `OCR_ENABLED=false` initially. Enter text in Screenshot and confirm review directly. The upload control remains visible and an attempted extraction returns unavailable without server-side file buffering. Avoid uploading images until the trial.

## B27 local verification

Backend tests passed 93/93 across 10 files. The frontend run passed 24/25 files. Vitest recorded one failure in the private deep link and confirmed logout test. The complete affected file (`src/routes/App.test.tsx`) passed 10/10 on immediate isolated rerun without changes. The original assertion output was unavailable, so the cause remains unconfirmed. All 25 files have passing results across the two runs. The expected 856 cases reflect the B25 baseline plus one new test. Backend typecheck and build, frontend TypeScript and live production build, lint and formatting in both packages and `git diff --check` passed.

Tests used Node 24.19.0, existing dependencies, disposable loopback MongoDB replica sets, synthetic records and mocked delivery. No local Atlas connection, real mail, Gemini calls or deployment. The approved visual and calibration evidence remains in [B25 restoration](B25_RESTORATION.md) and [B25 detection](B25_DETECTION.md).

- Six focused production-boundary tests passed. These cover unsafe configuration, route configuration, missing or wrong proxy secrets, malformed IPs, origin rejection, login rate isolation, secure sessions, CSRF, authorization, four scanner types and private history. Focused provider tests exercised competing reservations, a fresh provider instance, Pacific midnight and storage failure. A Windows shell interpreted a combined test filter as a pipe. The midnight case passed with a single-name filter and the complete backend suite subsequently passed.
- Production-like startup used the built server with production validation. A harness substituted only the disposable connection for Atlas and constrained the requested `0.0.0.0:10000` listener to ephemeral loopback. Vite preview simulated the proxy header transform. Both direct and proxied health and readiness returned 200, direct session access returned 403, unknown API paths returned 404 and SPA reload and script serving worked. Signup, cookie forwarding, missing-CSRF rejection, logout and SIGTERM shutdown passed. The harness forwarded the Secure cookie explicitly over loopback. Hosted HTTPS cookie enforcement and the real Vercel routing engine remain untested.
- Chrome member and security workflows passed, including registration, return login, history, comparison, report submission, community, lessons, profile, settings, logout, support, simulated recovery, MFA, all four scans and evidence highlighting. A malformed image returned the expected 415 before real local OCR succeeded. Quiz and simulator each produced 100% with seven independent warning signs. Website and analysis languages persisted after refresh and fresh login. The synthetic internship, phishing, URL, verification-threat and Bengali browser checks passed. Existing admin tests covered role restrictions, MFA and suspended users. Ownership and deletion tests ran only against disposable data.
- Inspected 35 built HTML, JS and CSS files for credential markers and direct provider endpoints. None matched. No source maps were generated. This check complements the architectural review and does not certify hosted logs or unrelated secrets.

## Owner actions before release

The [deployment guide](B24_DEPLOYMENT.md) is the exact dashboard checklist and eight-step B28 runbook. It lists build and start commands, variables, approval boundaries, checks and rollback. In order, approve this report and a future Git checkpoint, confirm eligible free accounts and an isolated Atlas target, supply the assigned HTTPS origins, review Render outbound ranges and database privileges, configure independent protected keys, then verify hosting under restricted access. Do not send credentials through chat.

- Render only — `NODE_ENV`, `NODE_VERSION`, `ORIGINS`, `MONGODB_URI`, `SECURITY_KEY`, `OCR_ENABLED`, `GEMINI_ENABLED`, `GEMINI_DAILY_LIMIT` and `RESEND_ENABLED`. Leave the provider keys absent and use Render's assigned `PORT`.
- Vercel production routing only — `RENDER_API_ORIGIN`. Both routing and backend environments need the same independent `ORIGIN_SECRET`. Never expose it to browser code or preview builds.
- Atlas — dedicated cluster-scoped user, `readWrite` only on the isolated `scamshield_production` database, approved [Render outbound ranges](https://render.com/docs/outbound-ip-addresses) only, verified TLS and review of index and transaction permissions. The application creates required indexes on startup, including the usage counter's TTL index. Confirm existing data and index compatibility before allowing a connection. No Atlas permissions or indexes were tested or changed in this session.

## Changed files

- Backend settings and request processing — `backend/.env.example`, `backend/src/config.ts`, `backend/src/core.ts`, `backend/src/database.ts`, `backend/src/scans/assist.ts`, `backend/src/scans/ocr.ts`, `backend/src/admin/operations.ts`.
- Verification — `backend/test/analysis.test.ts`, `backend/test/auth.test.ts`, `backend/test/production.test.ts`, `frontend/src/services/live.test.ts`.
- Live client and routing — `frontend/src/services/live.ts`, `frontend/vercel.json`.
- Documentation — `docs/B24_DEPLOYMENT.md`, `docs/B26_B27_READINESS.md`, `docs/DEVELOPMENT_PROGRESS.md`.

No Figma or UI design changes, scoring changes, additional dependencies, credential changes or B29 materials.
