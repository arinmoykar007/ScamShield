# ScamShield deployment and rollout

## U44 release candidate

Keep GitHub private. Before pushing, verify Render Auto-Deploy is off and Vercel Ignored Build Step is set to Don't build anything. Record both currently working deployment IDs and protected settings. Deploy one approved revision manually, backend first. Do not rely on push ordering.

**Render.** Replace any legacy AI_PROVIDER_ORDER with the following order. Preserve the current pilot and keep the other switches off. Cloudflare defaults to off if omitted.

```env
AI_PROVIDER_ORDER=groq,gemini,cloudflare,openrouter
GROQ_ENABLED=true
GEMINI_ENABLED=false
CLOUDFLARE_AI_ENABLED=false
OPENROUTER_ENABLED=false
RESEND_ENABLED=false
```

Leave GOOGLE_CLIENT_ID unset. No new secrets. Preserve GROQ_API_KEY, GROQ_SCORING_USERS, ZDR, admin AI policy and the existing lower of project limits or GROQ_DAILY_LIMIT=80, GROQ_RPM=8, GROQ_TPM=8000 and GROQ_TPD=200000. Keep one process for minute limits and recovery. Keep NODE_ENV=production, ORIGINS, MONGODB_URI, SECURITY_KEY, ORIGIN_SECRET, OCR and Safe Browsing settings unchanged. Do not supply optional disabled-provider keys or synthetic flags. Startup creates the sparse unique Google subject index. No account backfill or verification changes are required.

**Vercel.** No new variables. Leave VITE_GOOGLE_CLIENT_ID unset. Preserve BACKEND_URL and the matching server-side ORIGIN_SECRET. Deploy the exact backend revision with the existing live build. Do not set a Google ID on either platform for this rollout. Both IDs together would expose enrollment across signed-in accounts. External Testing alone cannot restrict this to the owner.

**Smoke and rollback.** Check Render /api/v1/health and /api/v1/ready before deploying Vercel. Check the same paths through the existing public URL, then ordinary login/logout, hidden Google controls, administrator MFA and health. Confirm only Groq is enabled for the existing pilot. With external checks declined, verify synthetic message, email, public URL and OCR transcript results, including critical credential phishing and rules fallback. Confirm a non-pilot cannot obtain AI access. Check existing Groq telemetry and quota continuity. Mark fresh inference unverified unless separately authorized and confirmed. Never force a production outage to test fallback.

If backend startup fails, hold the frontend and restore the previous Render deployment and saved settings. If both changed, restore the previous Vercel deployment first and then Render, including the previous provider order (the old backend expects three names). Preserve the database, index and encryption keys. Recheck readiness and login. Keep v1.2.0 intact. Record production results and deployment identifiers before tagging the verified revision.

## v1.2.0 production record

The owner confirmed application commit `3b24b8268f3c904b051e60015626ac5a2954572c` on [Render](https://scamshield-backend-hqjz.onrender.com/api/v1/health) and [Vercel](https://scamshield-tau-rust.vercel.app). Render Auto-Deploy is off. Vercel Automatic is restored and can build a documentation push. The final tag adds only release documentation. Compare application trees when deployment hashes differ.

Preserve the restricted Groq pilot. Gemini, OpenRouter and email delivery stay disabled. [Production smoke tests](TESTING_AND_EVALUATION.md#production-smoke-tests) cover Groq only. The provisioning steps below are for separately authorized operations. Do not repeat enrollment on the existing installation.

## U33 owner-only Groq grant

After release approval, deploy the reviewed backend with all AI and email delivery disabled. No frontend change or migration is needed. Use only the owner's own regular account. In a separate signed-in browser profile, match its active `/api/v1/auth/current` ID and member role with the administrator directory, the original registration records and the owner's private credentials. Do not export a session response. Independently establish adulthood (18+ and local majority) before attesting. The CLI checks account control and records the operator's approval. It cannot establish legal age or mailbox ownership. Never collect another person's password.

Only after authorization for production writes, use a trusted private terminal without recording, transcription, screen sharing or redirected input. Use the approved checkout and installed dependencies. Compare HEAD to the deployed U33 revision. Use the existing authorized Atlas network path. Build before entering secrets.

```powershell
Set-Location 'C:\Projects\ScamShield'
git status --short
git rev-parse HEAD
# Stop if there are changes or HEAD differs from the deployed U33 revision.
Set-Location .\backend
.\node_modules\.bin\tsc.cmd -p tsconfig.build.json
if ($LASTEXITCODE -ne 0) { throw 'Compilation failed' }
```

In that fresh PowerShell process run the following. Choose exactly one operation. All secret prompts use the current production values. Do not load the development .env or supply the Groq key. Closing this dedicated shell after the command clears process settings.

```powershell
$operation = Read-Host 'Type grant or revoke'
if ($operation -cnotin 'grant','revoke') { throw 'Invalid operation' }
$env:NODE_ENV = 'production'
$env:ORIGINS = 'https://scamshield-tau-rust.vercel.app'
$env:GEMINI_ENABLED = 'false'
$env:GROQ_ENABLED = 'false'
$env:OPENROUTER_ENABLED = 'false'
$env:RESEND_ENABLED = 'false'
try {
    foreach ($field in 'MONGODB_URI','SECURITY_KEY','ORIGIN_SECRET') {
        $value = Read-Host "Existing production $field" -AsSecureString
        try {
            [Environment]::SetEnvironmentVariable($field, [Net.NetworkCredential]::new('', $value).Password, 'Process')
        } finally { $value.Dispose() }
    }
    node .\dist\backend\src\cli.js pilot "--$operation"
    if ($LASTEXITCODE -ne 0) { throw 'Stop and check the audit before retrying' }
} finally {
    foreach ($field in 'MONGODB_URI','SECURITY_KEY','ORIGIN_SECRET') {
        [Environment]::SetEnvironmentVariable($field, $null, 'Process')
    }
}
```

Confirm `scamshield_production`, administrator sign-in email and password, checked member ID and member sign-in email. For a grant supply the member password, then type `I OWN THIS ACCOUNT AND AM 18+`. Use the member authenticator if enrolled. Otherwise add a separate member TOTP entry (SHA1, six digits, 30 seconds), enter a valid code within five minutes and vault the eight recovery codes. Type `GRANT GROQ` then enter a fresh administrator TOTP. The CLI expires after 15 minutes. Confirm `pilot.groq.granted` in the audit and log in again with a fresh member code. Check that verified remains false and twoFactorEnabled is true.

Only after provider approval use the Render settings below with this member ID alone. Check Admin AI policy, consent and eligibility. A Groq outage routes this pilot to rules. Revocation uses the same procedure with `revoke`, `REVOKE GROQ` and fresh administrator TOTP. It requires no member factor, leaves MFA intact and takes effect on subsequent requests without restart. Check `pilot.groq.revoked` and remove the ID from Render (disable Groq when removing the last ID). Already transmitted requests cannot be recalled. Password changes, MFA removal and suspension invalidate the grant. Reapproval is then required. Standard verified-account policy still applies if email is actually verified later.

## U32 restricted scoring

The [Groq Services Agreement](https://console.groq.com/docs/legal/services-agreement) §§2–4 and 6 allows integration into a customer application. Direct service access requires age 18+. For an application likely to reach minors, the customer must separately address applicable minor-use and privacy law. Do not assume email verification proves age. The adult pilot allowlist and per-scan checkbox are ScamShield safeguards. Groq requires input rights, necessary consents and notices, account protection, applicable model terms and lawful processing including transfers under the [DPA](https://console.groq.com/docs/legal/customer-data-processing-addendum). ZDR does not supply those rights.

Keep results advisory and evaluate accuracy. Do not make financial decisions, give professional advice, send protected health information or use the service for prohibited activities under the [AUP](https://console.groq.com/docs/legal/ai-policy). Use only submissions authorized for external analysis, including third-party content. Route private or uncertain material to local rules. No paid upgrade requirement for this integration was found in the reviewed terms. [Free plan limits](https://console.groq.com/docs/rate-limits) are ceilings shared with other usage.

Keep external scoring restricted to authorized pilots. The local v1.3.0 default is `AI_PROVIDER_ORDER=groq,gemini,cloudflare,openrouter`. A previously saved three-provider order preserves its explicit priority and appends Cloudflare. Update that setting only at an approved rollout. Deploy the backend first, then the matching frontend. Check readiness, signed-in rules results and administrator health. Retain the existing MongoDB replica set for transactional accounting. Rolling limits, cooldowns and recovery telemetry assume a single backend process.

### Cloudflare local verification only

Copy the Cloudflare block from [the backend template](../backend/.env.example) into private `backend/.env`. Enter `CLOUDFLARE_ACCOUNT_ID` and the account-scoped Workers AI Read/Edit `CLOUDFLARE_AI_API_TOKEN` only there. Keep `CLOUDFLARE_AI_ENABLED=false` for the web server. No hosting changes are approved. Use `CLOUDFLARE_AI_MODEL=@cf/openai/gpt-oss-120b`, `CLOUDFLARE_AI_DAILY_LIMIT=40`, `CLOUDFLARE_AI_RPM=2` and `CLOUDFLARE_AI_DAILY_NEURONS=8000`. Never enable Workers Paid, prepaid credits, Gateway logging or model substitution for this workflow.

After owner confirmation of Workers Free and available neurons, separate approval is required for an isolated development process to enable the adapter and call `ProviderPool.synthetic` for each approved fixture once. Stop on refusal, incompatible output or unavailable model. Production configuration rejects activation. Verify the [property-wide payment card restriction](https://www.cloudflare.com/terms/), [AI terms](https://www.cloudflare.com/service-specific-terms-developer-platform/), applicable privacy notices and processing rights before considering web eligibility.

Only after separate approval, verify project-specific limits, data rights, age and region controls, ZDR, applicable terms and the administrator AI switch. For a restricted adult pilot set backend-only `GROQ_API_KEY`, `GROQ_SCORING_USERS` (comma-separated approved account IDs subject to verification or the U33 grant), `GROQ_ENABLED=true` and limits no higher than `GROQ_DAILY_LIMIT=80`, `GROQ_RPM=8`, `GROQ_TPM=8000`, `GROQ_TPD=200000`. Reduce these to any lower project caps. Use synthetic content until review clears other data. Verify an opted-in scan, quota and fallback. Disable Groq to roll back. Keep `GEMINI_ENABLED=false` under the existing restrictions and `OPENROUTER_ENABLED=false` pending separate approval and successful zero-cost validation.

## v1.2.0 upgrade checklist

### U31 Gemini scoring

Leave Gemini scoring disabled on the current public service. [Gemini API terms](https://ai.google.dev/gemini-api/terms) restrict use to professional or business applications, prohibit clients directed at or likely to be accessed by minors and restrict regions and unpaid submissions. Treat consent and minimization as privacy controls only. They do not establish eligibility.

1. Before enabling, establish an eligible, restricted professional environment, enforce adult-only access and supported regions, and review data handling, disclosures and lawful use. A list of account IDs alone cannot establish these conditions. If the public audience cannot qualify, use a separate access-controlled deployment or assess a different service under its own terms.
2. This implementation reserves real contextual scoring for an approved paid project. Confirm terms, retention, model availability, billing approval and remaining quota separately. The server cannot check the billing tier or verify age or location. No billing or hosting change was made during U31.
3. After approval, use the existing protected backend configuration with `GEMINI_ENABLED=true`, `GEMINI_MODEL=gemini-3.1-flash-lite`, restricted `GEMINI_API_KEY` and `GEMINI_DAILY_LIMIT` at most 20. Set `GEMINI_SCORING_MODE=restricted-paid` and `GEMINI_SCORING_USERS` to comma-separated individually approved, verified account IDs. Never expose these settings in the client. The existing admin AI policy must permit scoring. The mode is an operator declaration, not a billing or compliance check.
4. With separate authorization, validate synthetic inputs on an eligible staging instance using the new structured schema before any production promotion. Check evidence, localized consent, model score versus final score, fallbacks, provider health and daily counter. No release or production activation is implied. Remove the scoring mode and allowlist to disable this path, or disable Gemini entirely. No database migration required.

### Baseline rollout

For a future approved rollout, record deployment IDs, revision and protected settings. Preserve https://scamshield-tau-rust.vercel.app and existing projects. Check auto-deploy triggers before pushing.

1. **Render baseline.** No mandatory new variables for rules-only operation. Preserve Node 24.19+ compatibility, `NODE_ENV=production`, `ORIGINS`, production `MONGODB_URI` targeting `scamshield_production`, `SECURITY_KEY`, `ORIGIN_SECRET` and platform port binding. Never copy local credentials. Preserve admin identities, MFA and indexes. No schema migration, reseeding or admin provisioning is planned.
2. **Provider controls.** Keep `GEMINI_ENABLED=false` and `RESEND_ENABLED=false`. Preserve the existing restricted Groq grant and keep OpenRouter off. Do not add VirusTotal credentials or client-side secrets. The Resend exposure remains unresolved. Preserve OCR policy. If disabled, leave `OCR_ENABLED=false` pending approved hosted resource tests. Manual transcript entry remains available.
3. **Optional reputation.** Default `SAFE_BROWSING_ENABLED=false`. After eligibility, non-commercial use, consent and quota review, set a dedicated restricted Render-only `SAFE_BROWSING_API_KEY`, `SAFE_BROWSING_DAILY_LIMIT=20` and enable the flag. Gemini's separate synthetic budget of 20/day grants no production approval.
4. **Build and order.** Use the existing Render build and start commands below. Deploy the approved backend first and verify readiness. Use the same revision for Vercel, root `frontend`, `npm run build -- --mode live`, output `dist`. Preserve `BACKEND_URL` and the shared server-only `ORIGIN_SECRET`. No Vercel changes expected.
5. **Smoke test.** Check canonical site, direct origin denial, login, session renewal, admin MFA, denied member access, language selection, scans with consent off, evidence, history isolation and System Health. Test image resources and live providers only under separate authorization. Watch errors, latency, quotas and memory.
6. **Rollback.** Stop on authorization, isolation, scoring, readiness or resource regressions. Disable affected optional integrations. Restore the previous Vercel deployment then its matching Render revision and compatible settings. Preserve the database and encryption key. Repeat readiness and authorization checks. Never restore revoked secrets or reset user data.

This guide records the original provisioning and commissioning steps for a personal, non-commercial portfolio application. See [current release status](DEVELOPMENT_PROGRESS.md#current-status) and [local setup](../README.md#start-scamshield-on-windows). Existing installations do not need another bootstrap. Do not use production credentials for development or publish operational settings.

**Deployment scope.** [B26–B27 verification](B26_B27_READINESS.md) covers local preparation. Use synthetic content with isolated accounts during commissioning. Obtain owner approval before changing any service, billing, DNS or Atlas setting. Normal signup and login can operate with email disabled. Only health and readiness probes should be accessible directly on Render.

## Dashboard settings for an approved rollout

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

Render runtime variables follow. These are examples only. Enter secrets directly in Render's protected environment settings. Never upload the local environment file, use secrets as build arguments, print them or copy database, encryption or provider secrets to Vercel. Review build scripts since they can see service variables.

| Name | Safe example or instruction |
| --- | --- |
| `NODE_VERSION` | `>=24.19.0 <25` |
| `NODE_ENV` | `production` is mandatory for HTTPS origins, secure cookies and no development outbox |
| `ORIGINS` | `https://portfolio.example.invalid` replaced by the one canonical Vercel HTTPS origin without a path or trailing slash. No wildcard, preview URL, localhost or Render origin |
| `MONGODB_URI` | Secret. Atlas `mongodb+srv` connection string with a `*.mongodb.net` host, encoded username and password and database path `/scamshield_production` before any query. Keep certificate and hostname validation enabled |
| `SECURITY_KEY` | Secret. Stable, random 32 bytes encoded as 64 hex characters. Keep protected recovery material. Existing ciphertext and MFA require the matching key. Never generate a new key on startup or silently replace one |
| `ORIGIN_SECRET` | Secret. Independently generated random 32 bytes in 64 hexadecimal characters. Share only with the Vercel Production function environment. Must differ from `SECURITY_KEY`. |
| `OCR_ENABLED` | `false` for initial commissioning. Set `true` for a supervised capacity trial only after approval. See the fallback and acceptance checks below. |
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
| Output | `dist` static hosting, no start command |
| Routing | [frontend/vercel.json](../frontend/vercel.json) in the project root |

Set **Production only** variables in the Vercel project rooted at `frontend`. The [Node function](../frontend/api/proxy.ts) replaces the earlier external rewrite. No Render code change is required.

- `BACKEND_URL=https://scamshield-backend-hqjz.onrender.com` (origin only). The function pins this exact deployment. Review and update the pin before any hostname change.
- `ORIGIN_SECRET` must exactly match the Render value, including case. Store it as sensitive. No `VITE_` prefix or preview access. Keep database and provider credentials and `SECURITY_KEY` off Vercel. Confirm Render `ORIGINS=https://scamshield-tau-rust.vercel.app`.
- Use Node 24.x and Fluid compute. [Vercel routes](../frontend/vercel.json) send the API namespace to the function before filesystem and SPA fallback. Deploy the approved revision to Production after saving the variables. Verify the handler receives the original API path and query, including repeated parameters. Direct `/api/proxy` must not forward requests. No local Vite changes are needed.
- The function discards inbound proxy credentials and forwarding headers, sets `x-origin-secret` and rebuilds XFF from one platform-supplied `x-vercel-forwarded-for` IP. It forwards the session cookie, Origin, CSRF and original payload, preserves separate Set-Cookie fields, rejects redirects and disables caching. Never log headers or bodies. A missing or invalid configuration returns 503. Invalid visitor metadata returns 403. A wrong but well-formed shared key can pass probes while protected requests fail with 403. Always check guest session retrieval too.
- The [Node handler](https://vercel.com/docs/functions/runtimes/node-js) uses an 85-second upstream deadline inside a 90-second function. Network and redirect failures return 502 and timeouts return 504. No automatic retries. The [Hobby function limits](https://vercel.com/docs/functions/limitations) allow this duration with Fluid compute. Buffered requests and responses must fit the default 4.5 MB limit including multipart overhead. Keep trial images below 4 MB and check export sizes. The backend's 5 MiB file ceiling is higher. Keep OCR disabled until verified on both platforms.

Leave `VITE_SERVICE_MODE` and `VITE_API_BASE_URL` unset. Plain `npm run build` selects the mock demo. Only the live mode build should be hosted. Use [Node 24.x on Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) and [a patched Node 24 on Render](https://render.com/docs/node-version).

## Security and functional constraints

- The live client requests `/api/v1` with same-origin credentials. Direct cross-site calls to Render would lose session continuity. Keep the proxy, HTTPS, host-only `__Host-ss` cookie with Secure, HttpOnly, Strict SameSite and path `/`, exact credentialed CORS, Origin checks on mutations and `X-CSRF-Token` for existing sessions including pending MFA. Forward cookies, Set-Cookie, Origin, CSRF, query, status and multipart body intact. Never cache API responses (`no-store`). CORS cannot prevent direct scripted calls to Render.
- Express socket trust stays off. Production first verifies the secret with a timing-safe comparison. Only then does the limiter use the first address forwarded by the function from the [Vercel forwarding boundary](https://vercel.com/docs/headers/request-headers). The first X-Forwarded-For entry must be a single IP. Missing or malformed first entries are rejected. Do not add another upstream proxy. Test that Render preserves the visitor at the left of the chain and Vercel overwrites incoming values. If either check fails, stop rollout.
- Per-process limits per client include API traffic 150/minute, login 10/15 minutes, second factor 8/5 minutes, shared account throttle 12/15 minutes, scans 30/minute and OCR 5/minute. Liveness is independent and production readiness uses 60/minute per socket address. JSON is limited to 32 KiB. These throttles reset on restarts. Operate one instance, monitor abuse and review distributed protection before expansion.
- Provider reservations are atomic. Local caps cannot account for other consumers of a provider project. Check recent provider outcomes and final fallback separately. Keep Gemini disabled under the U31 restrictions above.
- With Resend disabled, `GET /api/v1/auth/delivery` reports `unavailable`. Registration starts a session without sending mail. Recovery, resend, verification and reset return 503. The private outbox has no public or development API path. The [owner utility](../README.md#owner-only-local-recovery) is outside the compiled server and refuses production. Keep operator tools and database credentials off public clients.
- The [Resend testing sender](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain) cannot deliver general account mail. If approved later, verify a domain you control in Resend, publish the assigned DNS records including SPF and DKIM, verify sender status and limits, and set Render-only `RESEND_FROM` to a plain address on that domain, `RESEND_API_KEY` to a sending key and `RESEND_ENABLED=true`. Confirm delivery with an approved test mailbox first. Production rejects `@resend.dev` when enabled.
- Treat unverified addresses as untrusted labels. They cannot authorize administrator access, new MFA enrollment or email notifications. Preserve MFA challenges on existing accounts. Before enabling a verified sender, review legacy account provenance, email squatting and the risk of a mailbox owner recovering data entered under someone else's address. Keep demo data synthetic and isolated. A successful emailed reset requires a fresh single-use proof and revokes existing sessions.
- Login and recovery use generic errors or acknowledgements. Successful immediate registration creates a session while duplicate registration fails. This makes address availability observable despite generic conflict copy. Rate limits remain necessary. Verify proxy and abuse controls before public rollout.
- For the separately approved, first-only operator identity without mail, see [B28.7](#b287-first-administrator-without-email-delivery). For ordinary provisioning, verify ownership of a non-suspended verified member with TOTP enrolled. From a secured operator checkout of the same build in `backend`, using privately injected production settings and restricted network access, run `node dist/backend/src/cli.js provision <member-id> --confirm` with the reviewed ID substituted. Never run automatically. Verify audit entry, invalidated sessions, fresh login and MFA. No public role grant, local seed or database edits. The local-only seed command cannot bootstrap Atlas. Compiled rules and lesson content are bundled with the server.
- Application request logs contain ID, method and status with Pino redaction and generic startup errors. Restrict provider log access and retention. Check proxy access logs for query strings, cookies and identifiers. No body logging, debug dumps, secrets, real reports or verification proofs in URLs or screenshots. Review retention, deletion, backup handling and consent before public use.

## Atlas and free resource limits

1. Use the existing `scamshield_prod_user` restricted to `ScamShieldCluster` with only `readWrite@scamshield_production`. Leave development `scamshield` untouched. Use `mongodb+srv://scamshield_prod_user:<percent-encoded-password>@<actual-Atlas-SRV-host>/scamshield_production?retryWrites=true&w=majority` on Render only. Replace both placeholders privately. Preserve Atlas authentication settings and verified TLS.
2. After authorization, obtain all [Render outbound CIDRs](https://render.com/docs/outbound-ip-addresses) from the service's Connect → Outbound tab. Add only those required ranges to the [Atlas project IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/) with labels. Review project-wide impact and shared regional egress. No unrestricted entries or Vercel ranges. If unavailable, stop. Remove temporary operator IP access when finished.
3. Review existing schema, duplicate keys, expiry policies and recovery plan before first connection. Startup connects with pool size 10 and explicitly calls `createIndexes()` on every model before listening despite disabled auto-indexing. This can write metadata and activate TTL deletion. Resolve conflicts separately. Never drop indexes as a startup workaround. Readiness pings MongoDB (200 or 503) and cannot prove writes or transactions. Previous Atlas checks covered authentication, ping and read only.
4. [Render Free](https://render.com/docs/free) sleeps after 15 idle minutes, can take about a minute to resume, has ephemeral disk and 750 shared instance hours/month. Watch bandwidth, build and Vercel usage ceilings. Expect suspension or throttling on exhaustion. The session bootstrap read allows 90 seconds including the function deadline. Ordinary reads allow 15 seconds and standard mutations 20 seconds. A wake can still fail. Wait for readiness before retrying reads. Check mutation outcomes before retrying. [Atlas Free](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) has storage, transfer and throughput limits and can pause after 30 days without connections.
5. [Render Free compute](https://render.com/docs/compute-plans) provides 512 MB and 0.1 CPU. OCR uses in-memory multipart input (one live file up to 4 MiB, 8 million pixels, 5000 per dimension), packaged language data, Sharp and a single child with Tesseract caching off. No persistent uploads needed. The 256 MiB old-space cap excludes native memory, WASM and parent overhead. Upload timeout is 30 seconds, worker timeout 20 seconds and client timeout 60 seconds. With extraction disabled, enter a reviewed transcript directly in Screenshot. The API reports extraction unavailable before buffering an upload. Do not submit images in this mode. Verify Linux binaries, proxy upload limits, peak memory and latency before promising OCR. Stop rollout on resource exhaustion. Small or low-contrast screenshots remain unreliable.

## B28.7 first administrator without email delivery

**Owner procedure for a later approved production run.** First release the reviewed B28.7 backend and verify that Render serves that revision. The prior acae3df backend rejects an administrator without verified email. Use the matching compiled operator checkout. Never run bootstrap as a build step, hosted startup command or web request. Keep the ordinary account separate. Do not register the dedicated address on the website.

Authority comes from the trusted operator's existing production database access and protected configuration. The CLI cannot independently establish who is at the keyboard or compare the supplied SECURITY_KEY with Render. Check the target Atlas cluster and key against the deployed service privately. A different but syntactically valid key would make the authenticator unreadable to the service. Do not generate a replacement key. Use approved network access and TLS. No dashboard changes, paid domain, Gemini or Resend required.

### Windows PowerShell

1. Use a private, unrecorded Windows Terminal session, at least 60 columns by 16 rows. No PowerShell transcript, screen sharing, recording, pipes, redirection or shared clipboard. Use a trusted Node 24.19+ checkout with dependencies installed. Before loading any production configuration, run the following and confirm HEAD is the approved deployed revision and the checkout is clean.

```powershell
Set-Location 'C:\Projects\ScamShield'
git status --short --branch
git rev-parse HEAD
Set-Location .\backend
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
```

2. Use your existing authorized secret manager to inject NODE_ENV=production, ORIGINS (the exact live website origin), MONGODB_URI, SECURITY_KEY and ORIGIN_SECRET into a private process. Do not use backend/.env, which is for development. If the values are already available through your authorized configuration but not injected, the following alternative prompts privately in a fresh shell. It sets only local process variables. Close the shell immediately after the operation. Never put values in command history or a tracked file.

```powershell
$env:NODE_ENV = 'production'
$env:ORIGINS = 'https://scamshield-tau-rust.vercel.app'
$env:GEMINI_ENABLED = 'false'
$env:RESEND_ENABLED = 'false'
foreach ($field in 'MONGODB_URI','SECURITY_KEY','ORIGIN_SECRET') {
    $privateValue = Read-Host "Existing production $field" -AsSecureString
    try {
        [Environment]::SetEnvironmentVariable(
            $field, [Net.NetworkCredential]::new('', $privateValue).Password, 'Process'
        )
    } finally {
        $privateValue.Dispose()
    }
}
```

3. Run only after authorization to create the production account. The command inherits the process settings and never loads the development file. The secret values are in process memory until exit. Use a dedicated trusted machine.

```powershell
node .\dist\backend\src\cli.js bootstrap --confirm
```

4. Input is hidden. Type **scamshield_production** at the confirmation prompt. Enter an unused dedicated email identifier twice, then a unique password of 15–128 characters twice. Store it privately. The CLI checks the active database, existing administrators, permanent marker, unique email index and address availability.
5. In the authenticator app choose manual setup and time-based codes. Use ScamShield and the dedicated address as the label. Enter the setup key displayed only on the private terminal screen. Use SHA1, six digits and a 30-second period. Enter a current six-digit code within five minutes. The overall interactive timeout is 15 minutes.
6. Save all eight single-use recovery codes in a secure vault before continuing. Type **CREATE ADMIN** to commit. Ctrl+C before confirmation cancels setup. Wait for the success message and close the terminal. If the result is uncertain, check the existing account and audit events privately before trying again. Never clear the marker or edit account fields to retry.
7. Wait for the next authenticator code. In a signed-out browser open [Login](https://scamshield-tau-rust.vercel.app/login), enter the dedicated address and password, then complete [the challenge](https://scamshield-tau-rust.vercel.app/verify-admin). Open [Overview](https://scamshield-tau-rust.vercel.app/admin), then [System health](https://scamshield-tau-rust.vercel.app/admin/health). Check OCR. Disabled means the running flag is off, local means the worker exists with OCR enabled, and unavailable means the worker is missing. Local does not prove extraction works.

### Boundaries and recovery

The CLI establishes the operator identity, leaving verified false. Unverified labels are accurate. No verification email, email-based recovery or verification audit is issued for this identity. The account must have the administrator role, be unsuspended and have TOTP enrolled. A recovery code can satisfy a login challenge once. Administrators cannot turn off MFA. There is no password or authenticator bypass. Losing the password or all factors requires separate recovery review.

The new account, encrypted TOTP, hashed recovery codes, role, session and token invalidation, totp.enabled and admin.bootstrap.cli events and the permanent first-admin marker commit together. The new account ID identifies the audit target and actor. Audit entries expire under the existing policy. The marker does not expire. Any existing administrator, including a suspended one, blocks bootstrap. The normal provision command for separately authorized, verified, MFA-enrolled members remains available and also closes the first-admin path. No routine database edits are required.

## B28.4 and B28.5 production checklist

Historical settings for the original rollout follow. Use the v1.2.0 production record above for current provider policy.

1. Review the [scanner measurements and limits](B28_SCANNERS.md). No environment changes are needed for scoring. GitHub pushes may trigger automatic deployments. Check the running commit in both dashboards before testing. Stop on revision mismatch, including a stale frontend validator that lacks the new URL reason. Keep Render OCR_ENABLED=false, GEMINI_ENABLED=false and RESEND_ENABLED=false. No Vercel variable changes.
2. Check live mode, guest session, readiness, direct protected ingress rejection and a synthetic manual transcript. Verify the account-verification example gives 35 Moderate, Partial and unknown reputation. Check a genuine notification and explicit OTP theft in each language. Do not open submitted URLs.
3. Only with separate owner approval for a monitored capacity trial, verify all three traineddata.gz files in backend/dist/ocr-models and Linux Sharp availability. Set only Render OCR_ENABLED=true and redeploy the backend. Use synthetic images only.
4. Check English, Hindi, Bengali, mixed text, review edits, 4 MiB multipart, rejection above the cap, empty, invalid and blurry images, cancellation, overlapping uploads and recovery. Monitor total service RSS, CPU, latency, cold starts and restarts. Confirm no content is logged or retained.
5. Return to OCR_ENABLED=false and redeploy after the trial or immediately on errors, timeouts or inadequate headroom. Recheck readiness, login and manual review. Ongoing enablement requires owner approval.

### Hosted checks and controlled Render Free trial

1. On both the Vercel site and Render service, GET /api/v1/health and /api/v1/ready and expect 200 after wake. In a guest session GET /api/v1/auth/current through Vercel and expect 200. Direct Render access to that protected route must return 403. Verify the three disabled flags in Render before using a synthetic test account.
2. Keep history off and use manual Screenshot entry while OCR is disabled. Check Message, Email and reviewed Screenshot with “Send your OTP”, “अपना ओटीपी शेयर करें” and “আপনার ওটিপি শেয়ার করুন” at 65 High using a neutral email subject and sender. Confirm a routine internship notice scores 0 and “Please use our new beneficiary for the April invoice.” scores 32. Verify https://account-verification.example/secure-login as text only, expecting 35 Moderate, Partial and unknown reputation.
3. After separate trial approval, record idle service memory, CPU, restarts and health latency before and after enabling OCR. Monitor total instance usage throughout. Allow a natural idle sleep, time the first readiness response separately from the first extraction, then compare warm runs. Wait for readiness before submitting. Never automatically retry uploads.
4. Run one clear card per language and a mixed card, then a large valid image. Record elapsed time, confidence, transcript accuracy and peak memory without recording image contents. Check editing and resubmission, invalid type, low contrast, cancellation and recovery. Space requests within the five-per-minute OCR limit. During one active extraction submit a second request. Expect a prompt 429, one worker, completion of the first and success of a later single request.
5. Proposed conservative stop conditions include total memory reaching 80% of the plan, rising memory without recovery, worker overlap, failure to release a cancelled slot, a worker timeout (20 seconds), repeated warm extractions above 15 seconds, 5xx responses, failed readiness after wake, restarts, or content in logs. Stop uploads immediately, restore Render OCR_ENABLED=false and redeploy, then verify readiness, guest and member access, extraction unavailable and manual scanning. Keep Gemini and Resend off. Roll back at trial end even if all checks pass pending a separate decision.

## B28 rollout after separate approval

1. Use the same latest main revision including the production database fix on both providers. Reserve the Vercel production hostname first. Before connecting the API, restrict **all** deployment hostnames including aliases to approved testers, for example with an available firewall rule denying requests outside tester IPs. Verify denial from an excluded network. If no free access control is available, stop before connecting production. An unpublished URL and the origin secret alone do not restrict visitors.
2. Configure Render as above. Obtain its actual HTTPS origin and outbound ranges. Keep the service unconnected until access is ready.
3. Add only the assigned outbound ranges as described above. Confirm the existing production scope, index and TTL policies and transaction support.
4. Set the Render variables including the exact Vercel origin and the two independent keys. Deploy Render first. Verify direct `GET /api/v1/health` and `GET /api/v1/ready` return 200. Direct `GET /api/v1/auth/current` must return 403, including with a forged forwarding header. No secrets go into URLs.
5. Confirm both Vercel Production function variables, build the same revision and verify DNS and HTTPS. Test both probes, guest `/api/v1/auth/current`, unavailable `/api/v1/auth/delivery`, a JSON API 404, direct reloads of `/login` and a protected page, script and stylesheet types and the CSP console. Confirm no proxy credential appears in responses, assets or logs.
6. With approval for synthetic writes, check registration, duplicate handling, refresh, login, logout, CSRF, origin rejection, authorization and private history. Verify Secure, HttpOnly, Strict, host-only cookie round trip, expiry, no cache and no token logging. Confirm one visitor cannot rotate rate buckets with request headers and two networks get separate buckets. Verify throttling and recovery without locking real users. Check member/admin separation and MFA with an authorized test identity when available.
7. Check all four scanners using synthetic content, risk levels and supported languages. Verify manual Screenshot transcription first. For an authorized OCR trial enable extraction, then check each language, a large image, cancellation and a concurrent upload. Monitor Linux RSS, CPU, latency and worker failures. Revert to disabled on timeouts, instability or inadequate headroom. Verify a cold wake after idle. No synthetic keepalive.
8. Only share the link after checks pass and the owner approves release. Disclose synthetic-only use, unverified accounts, unavailable recovery, structural URL analysis and the OCR/AI status. Monitor service limits and logs. On failure restrict traffic, suspend the affected service or restore the last compatible approved pair. Preserve matching keys, domains and proxy settings. Do not roll back to an unprotected API. Database changes and TTL deletions require separate recovery procedures.

### Manual probes from an allowed network

Run in PowerShell with actual HTTPS origins, no trailing slashes. No keys or session cookies required. Wake the service first. Stop on unexpected results. Confirm denied access separately from an excluded network.

```powershell
$r = Read-Host 'Render HTTPS origin'
$v = Read-Host 'Vercel HTTPS origin'
function Test-ScamShieldRoute($url, $expected, $header = 'Accept: application/json') {
  $code = curl.exe -sS --max-time 120 -o NUL -w '%{http_code}' -H $header $url
  if ($LASTEXITCODE -ne 0 -or $code -ne "$expected") { throw "$url returned $code, expected $expected" }
  "$code $url"
}
foreach ($site in @($r,$v)) {
  Test-ScamShieldRoute "$site/api/v1/health" 200
  Test-ScamShieldRoute "$site/api/v1/ready" 200
}
Test-ScamShieldRoute "$r/api/v1/auth/current" 403
Test-ScamShieldRoute "$r/api/v1/auth/current" 403 'X-Forwarded-For: 192.0.2.1'
Test-ScamShieldRoute "$v/api/proxy" 404
Test-ScamShieldRoute "$v/api/v1/auth/current" 200 'X-Origin-Secret: invalid'
Test-ScamShieldRoute "$v/api/v1/auth/current" 403 'Origin: https://untrusted.invalid'
Test-ScamShieldRoute "$v/api/v1/missing" 404
Test-ScamShieldRoute "$v/login" 200
curl.exe -fsS "$v/api/v1/auth/delivery" # expect unavailable
```

For an approved Gemini trial after deterministic checks, confirm free model availability and project quota. Set the Render-only variables above with a daily limit of 1 and redeploy. Use a synthetic, consented, eligible scan. Check provider usage, unchanged score and deterministic fallback on a second eligible scan, including after restart. Disable with `GEMINI_ENABLED=false`, remove the provider key and redeploy. For OCR revert to `OCR_ENABLED=false` and redeploy. Repeat probes and manual scans. Keep Resend off. If there is no previous compatible production revision, suspend access rather than reverting to a build targeting development.
