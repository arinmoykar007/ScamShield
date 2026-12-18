# B24 — Deployment preparation (in progress)

Local preparation only. No service, billing, DNS, Atlas change or public deployment is authorized. The goal is a personal, non-commercial portfolio demo using synthetic content. Keep the repository private. B24 stays open until hosted checks pass. See [B21–B23 evidence and limitations](B21_B23_IMPLEMENTATION.md).

**Release decision.** Hold public launch. Member signup and login work without email. Recovery, verified ownership and new MFA enrollment still need genuine delivery. The proxy destination is intentionally non-resolving. Verify the real domains, public abuse controls, data isolation, cookie round trip and resource budget before sharing a link.

## Dashboard settings for a later approved rollout

Use the same reviewed main revision on both platforms. Limit GitHub app access to this repository. Confirm personal ownership and author eligibility first. [Vercel Hobby](https://vercel.com/docs/plans/hobby) is for personal non-commercial use and [private organization repositories are restricted](https://vercel.com/docs/git). Stop if either platform requires billing or a plan upgrade. Keep auto-deploys and untrusted preview builds off while commissioning. Never grant previews access to production data.

### Render

| Setting | Value |
| --- | --- |
| Service | New Web Service, private GitHub repository, branch `main`, Node runtime, Free, single instance |
| Region | Closest supported region to the existing Atlas cluster with listed outbound ranges. Confirm the cluster region privately first |
| Root directory | Leave blank (repository root). TypeScript compiles shared sources from `frontend/src` including types that need frontend packages |
| Build command | `npm --prefix frontend ci --include=dev && npm --prefix backend ci --include=dev && npm --prefix backend run build` |
| Start command | `cd backend && npm start` |
| Health check | `/api/v1/health` for process liveness. Separately gate release on `/api/v1/ready` |
| Auto-deploy | Off. No disk, pre-deploy command, seed, scheduled job or keepalive |

Use Node 24.19.0 or a newer patched 24.x satisfying the backend minimum `>=24.19`. Keep optional native binaries and install scripts for the Linux build. The server starts `dist/backend/src/server.js` from backend. Production binds `0.0.0.0` on Render's supplied `PORT` (normally 10000). Leave PORT unset in the dashboard. Development remains loopback on 4000 by default. See [Render web services](https://render.com/docs/web-services).

Render runtime variables follow. These are examples only. Enter secrets directly in Render's protected environment settings. Never upload the local environment file, use secrets as build arguments, print them or copy them to Vercel. Review build scripts since they can see service variables.

| Name | Safe example or instruction |
| --- | --- |
| `NODE_VERSION` | `>=24.19.0 <25` |
| `NODE_ENV` | `production` is mandatory for HTTPS origins, secure cookies and no development outbox |
| `ORIGINS` | `https://portfolio.example.invalid` replaced by the one canonical Vercel HTTPS origin without a path or trailing slash. No wildcard, preview URL, localhost or Render origin |
| `MONGODB_URI` | Secret. Atlas `mongodb+srv` connection string with encoded credentials and database path `/scamshield` before any query. Keep certificate and hostname validation enabled |
| `SECURITY_KEY` | Secret. Stable, random 32 bytes encoded as 64 hex characters. Keep protected recovery material. Existing ciphertext and MFA require the matching key. Never generate a new key on startup or silently replace one |
| `GEMINI_ENABLED`, `GEMINI_DAILY_LIMIT` | `false`, `20`. Omit `GEMINI_MODEL` and `GEMINI_API_KEY` |
| `RESEND_ENABLED` | `false`. Omit `RESEND_FROM` and `RESEND_API_KEY` |

### Vercel

| Setting | Value |
| --- | --- |
| Project | Personal Hobby, same private GitHub repository, production branch `main`, framework Vite |
| Root | `frontend` only, no source outside the root needed |
| Node | `24.x`. Check resolved versions in build logs |
| Install | `npm ci --include=dev` |
| Build | `npm run build -- --mode live` (TypeScript and Vite) |
| Output | `dist` static hosting, no start command, no backend variables |
| Routing | [frontend/vercel.json](../frontend/vercel.json) in the project root |

Before the first deployment replace only `scamshield-api.invalid` in the external rewrite with the exact assigned, owner-controlled Render service hostname. Review this change before publishing. Never guess a service name or accept a destination from a request. Retire the rewrite before relinquishing that hostname. The API rule must precede the SPA fallback. Verify real files are served as assets and direct navigation returns `index.html`. [Vercel rewrites](https://vercel.com/docs/routing/rewrites) keep the browser on the frontend origin.

No frontend variables are required. Leave `VITE_SERVICE_MODE` and `VITE_API_BASE_URL` unset. Plain `npm run build` selects the mock demo. Its session-only identities, fixtures and simulated workflows cannot supply live data or authenticate API calls. The live build selects real routes at compile time. The local Vite proxy only exists during development. The Windows launcher stays local.

## Security and functional constraints

- The live client requests `/api/v1` with same-origin credentials. Direct cross-site calls to Render would lose session continuity. Keep the proxy, HTTPS, host-only `__Host-ss` cookie with Secure, HttpOnly, Strict SameSite and path `/`, exact credentialed CORS, Origin checks on mutations and `X-CSRF-Token` for existing sessions including pending MFA. Forward cookies, Set-Cookie, Origin, CSRF, query, status and multipart body intact. Never cache API responses (`no-store`). CORS cannot prevent direct scripted calls to Render.
- Express currently trusts the socket only. Behind proxies users may share IP buckets and forwarded headers can trigger limiter diagnostics. The direct Render route and Vercel route can have different lengths. Before public traffic verify provider header sanitization on both paths and establish a [trusted proxy policy](https://expressjs.com/en/guide/behind-proxies.html) or equivalent ingress controls. Never blindly trust forwarded headers or a guessed hop count. Require distinct client limits, resistance to spoofing and protection for the direct endpoint. No trust relaxation was made.
- Limits are process-local. Global 150/minute including probes, login 10/15 minutes, second factor 8/5 minutes, shared account throttle 12/15 minutes, scans 30/minute and OCR 5/minute. JSON is limited to 32 KiB. Rate counters reset after restarts. Gemini's 20/day counter also resets on restart and is separate per instance. Keep it off pending durable atomic quota enforcement, abuse controls, consent, privacy, regional/provider terms and free-tier review. Optional assistance prioritizes indicators and cannot change deterministic scores. No live reputation provider.
- With Resend disabled, `GET /api/v1/auth/delivery` reports `unavailable`. Registration starts a session without sending mail. Recovery, resend, verification and reset return 503. The private outbox has no public or development API path. The [owner utility](../README.md#owner-only-local-recovery) is outside the compiled server and refuses production. Keep operator tools and database credentials off public clients.
- Treat unverified addresses as untrusted labels. They cannot authorize administrator access, new MFA enrollment or email notifications. Preserve MFA challenges on existing accounts. Before enabling a verified sender, review legacy account provenance, email squatting and the risk of a mailbox owner recovering data entered under someone else's address. Keep demo data synthetic and isolated. A successful emailed reset requires a fresh single-use proof and revokes existing sessions.
- Login and recovery use generic errors or acknowledgements. Successful immediate registration creates a session while duplicate registration fails. This makes address availability observable despite generic conflict copy. Rate limits remain necessary. Verify proxy and abuse controls before public rollout.
- For an approved first administrator, verify ownership of a non-suspended verified member with TOTP enrolled. From a secured operator checkout of the same build in `backend`, using privately injected production settings and restricted network access, run `node dist/backend/src/cli.js provision <member-id> --confirm` with the reviewed ID substituted. Never run automatically. Verify audit entry, invalidated sessions, fresh login and MFA. No public role grant, local seed or database edits. The local-only seed command cannot bootstrap Atlas. Compiled rules and lesson content are bundled with the server.
- Application request logs contain ID, method and status with Pino redaction and generic startup errors. Restrict provider log access and retention. Check proxy access logs for query strings, cookies and identifiers. No body logging, debug dumps, secrets, real reports or verification proofs in URLs or screenshots. Review retention, deletion, backup handling and consent before public use.

## Atlas and free resource limits

1. Confirm the existing free cluster and fixed `scamshield` database are suitable for isolated demo data. If they contain private or development-only records, stop and resolve isolation before connecting. Use a dedicated cluster-restricted database user with `readWrite` only on `scamshield` and no project or cluster administration. Verify required collection, index and transaction permissions. Keep operator access separate.
2. After authorization, obtain all [Render outbound CIDRs](https://render.com/docs/outbound-ip-addresses) from the service's Connect → Outbound tab. Add only those required ranges to the [Atlas project IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/) with labels. Review project-wide impact and shared regional egress. No unrestricted entries or Vercel ranges. If unavailable, stop. Remove temporary operator IP access when finished.
3. Review existing schema, duplicate keys, expiry policies and recovery plan before first connection. Startup connects with pool size 10 and explicitly calls `createIndexes()` on every model before listening despite disabled auto-indexing. This can write metadata and activate TTL deletion. Resolve conflicts separately. Never drop indexes as a startup workaround. Readiness pings MongoDB (200 or 503) and cannot prove writes or transactions. Previous Atlas checks covered authentication, ping and read only.
4. [Render Free](https://render.com/docs/free) sleeps after 15 idle minutes, can take about a minute to resume, has ephemeral disk and 750 shared instance hours/month. Watch bandwidth, build and Vercel usage ceilings. Expect suspension or throttling on exhaustion. The client's 20-second ordinary timeout may expire on wake. Wait for readiness before retrying reads. Check mutation outcomes before retrying. [Atlas Free](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) has storage, transfer and throughput limits and can pause after 30 days without connections.
5. [Render Free compute](https://render.com/docs/compute-plans) provides 512 MB and 0.1 CPU. OCR uses in-memory multipart input (one file up to 5 MiB, 8 million pixels, 5000 per dimension), packaged language data, Sharp and a single child with Tesseract caching off. No persistent uploads needed. The 256 MiB old-space cap excludes native memory, WASM and parent overhead. Upload timeout is 30 seconds, worker timeout 20 seconds and client timeout 60 seconds. Verify Linux binaries, proxy upload limits, peak memory and latency before promising OCR. Stop rollout on resource exhaustion. Small or low-contrast screenshots remain unreliable.

## Later rollout and rollback

1. Obtain explicit authorization. Resolve the access model and security issues above. Confirm plan eligibility, stable frontend hostname, selected region, repository permissions, backup and cost limits. Prepare Render with no working database credentials until the network and data review is complete. An initial connection failure before allowlisting is expected.
2. Once authorized for database changes, set protected variables, deploy the reviewed backend and verify direct health and readiness. Confirm the assigned hostname, update the rewrite, review and deploy the matching frontend. Correct ORIGINS before login if the assigned domain differs. Keep previews disconnected.
3. Through Vercel check health, readiness, guest `/api/v1/auth/current`, unavailable delivery, an unknown API path returning JSON 404, direct reload of `/login` and a protected route, and JS/CSS content types. Verify a cold wake and no cached personal responses. Check origin rejection and missing CSRF rejection. Inspect flags without recording tokens.
4. With separate permission for synthetic writes and an eligible account, check login, refresh, logout, member/admin separation, MFA, audit, deterministic scan and history ownership. Test small synthetic OCR for each language and inspect memory. Verify disabled providers, no outbox, no sensitive logs and no billing. If prerequisites are absent, record checks as blocked. Prior local results cannot certify hosted behavior.
5. On failure stop traffic and suspend the API if necessary. For first launch disable both deployments. Otherwise restore the last compatible reviewed Vercel deployment and Render revision with matching origin, proxy, key and settings. Recheck readiness and auth. Application rollback cannot undo database writes, TTL deletions or index changes. Use a separately approved recovery procedure. Revoke unused access and remove only demo-specific network entries after decommissioning.

## Evidence

Local checks used Node 24.19.0 and existing installations. Both production builds including live mode passed. Focused listener lint and formatting and routing file formatting passed. Synthetic compiled-server checks covered listener arguments with stubbed connection and listen calls, HTTPS and TLS guards, cookie flags, health, disconnected readiness, CORS, disabled delivery and the former blocked-signup policy. Immediate member signup now supersedes that last check. The compiled OCR worker was present. No cloud, provider, Linux capacity or hosted browser verification occurred.

The later authentication checks passed 17/17 backend and 6/6 selected frontend cases. Browser tests used a disposable database. Verify immediate signup, unverified status, refresh, logout and subsequent login through the hosted proxy only after authorization for synthetic writes. Confirm that disabled recovery offers no form and creates no message. Genuine email recovery was simulated locally.

Prior B21–B23 results stand at 60/60 backend and 853/854 frontend with the recurring mock deep-link timeout, isolated 10/10 and administrator 7/7. Four visuals were approved. Detection errors, OCR accuracy, incomplete translation and accessibility review, page-only checklist state and the other linked limitations remain open.
