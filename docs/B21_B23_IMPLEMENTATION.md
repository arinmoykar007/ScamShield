# B21–B23 · Live integration and local verification

The owner approved all four updated screenshots and authorized the combined B21–B23 checkpoint. Starting point was clean `main`, 21 commits, `37b3f2c55c96ed542cbac8e426cb2ff0997a7f3e`. This checkpoint includes the Windows launcher. B24 remains unstarted. Prior evidence and restrictions in [B00–B09](B00_B09_IMPLEMENTATION.md), [B10–B20](B10_B20_IMPLEMENTATION.md) and [F17](F17_IMPLEMENTATION.md) still apply.

## Run locally on Windows

After the one-time setup, double-click [Start-ScamShield.bat](../Start-ScamShield.bat) from the repository root. Its [readiness helper](../scripts/local-ready.cjs) checks for existing services, then polls API identity, database readiness and the Vite live proxy for up to 60 seconds. The browser opens only after readiness succeeds. Press Ctrl+C in each terminal you started to shut down. See [troubleshooting](../README.md#troubleshooting) for failures and conflicts. Manual commands follow.

Use Node 24.19 or compatible newer Node and two PowerShell windows. Dependencies are already installed in this workspace. On a fresh checkout run `npm.cmd ci` once in each package before starting. Use the private backend configuration only. Never put provider or database credentials in Vite variables.

**Window 1**

```powershell
Set-Location C:\Projects\ScamShield\backend
npm.cmd run dev
```

**Window 2**

```powershell
Set-Location C:\Projects\ScamShield\frontend
npm.cmd run dev -- --mode live
```

Visit [the live login](http://localhost:5173/login). Keep both windows running. Stop with Ctrl+C in each. For the original offline demo stop the frontend and use `npm.cmd run dev` without the mode flag. The demo needs no API. Avoid switching ports or substituting an IP for localhost because the exact origin must match. Live mode routes same-origin `/api/v1` to loopback port 4000. The live production build also needs a same-origin reverse proxy. Vite's development proxy is not a deployment configuration.

- Use `backend/.env.example` for variable names. Existing private settings were preserved. Development requires `NODE_ENV=development`, `PORT=4000`, `ORIGINS=http://localhost:5173`, a private 32-byte hexadecimal SECURITY_KEY and a MongoDB replica set or Atlas URI selecting scamshield with transaction and index privileges. The usual dev command uses **the configured database** and can create indexes and real records. Only run against an authorized database. Prior Atlas ping/read success does not validate write privileges.
- For manual QA use a dedicated test database, synthetic names and a unique example.invalid address. Keep Resend off. Register via /signup with a unique password of 15–128 characters. In local development the server operator can privately retrieve the matching one-use token from the latest matching ignored backend/secrets/outbox JSON file and enter it with the password at /welcome. Reset uses the same private outbox with a separate reset proof. Do not share or commit these files. No real inbox ownership is proven by development delivery. Protect and expire outbox files separately. Use Account security to delete disposable member records.
- To provision an administrator, first verify a dedicated account, enroll a standard authenticator in Settings → Account security and store the recovery codes securely. An authorized operator must verify the account ID in the target database. From backend run `npm.cmd run provision -- <verified-user-object-id> --confirm` replacing the bracketed value. This changes privileges and revokes sessions. Log in again and complete MFA. A second independently provisioned administrator is required for rule review. No default credentials, public role promotion or production provisioning were added.

### Windows launcher verification

A temporary copy in a path containing spaces ran real npm commands against fixture packages. Tests checked both command lines, unrelated listeners on either port, a shortened timeout, failure before database connection, recovery and reuse without duplicate launches. The compiled API, a disposable MongoDB replica and live Vite returned the expected readiness responses on isolated ports. The harness used background command shells and recorded browser handoff instead of opening interactive windows. The shipped timeout is 60 seconds. No Atlas writes, provider requests or email were needed. The recurring mock deep-link timeout remains an unresolved test reliability issue.

## Integration map

The original route manifest, layouts, navigation, repository, shared controls, risk presentation, content and validators remain in use. Live routes load separate adapters and forms so simulated outcomes cannot satisfy server actions. F17 identity operations and typed language, scan request and result contracts are reused where the wire semantics match. Registration waits for verification, OCR returns a review receipt in one request and history omits originals. These differences use explicit wire schemas. The generated API exposes 66 paths, adding GET auth/delivery, POST account/export and DELETE account.

| Area | Live behavior and boundaries |
| --- | --- |
| Identity | Current session on load, role guards, registration, verification/resend, login, challenge, recovery, reset, password change, TOTP enrollment and removal, device revocation, extension and logout. Session cookies are HttpOnly and SameSite Strict with Secure in production. CSRF stays in memory. API failure shows an error, with no demo fallback. |
| Dashboard and scans | Real profile, retained totals, daily activity, notices and shortcuts. Message, email, URL and screenshot use the existing validation and rules. PNG/JPEG uploads require consent and editable OCR review. A changed transcript is analyzed as manual input. Browser abort stops waiting but a committed operation can survive cancellation. URL analysis never opens the URL. Unknown reputation gives no assurance. |
| Results and retention | Exact UTF-16 evidence is checked against submitted text and rendered as React text. Scoring, evidence, explanations, optional AI priority, structural observations, supplemental flags and plans come from the API. Share by copying a summary, downloading JSON or printing. No public links. Enable 30 or 90 days under Settings before scanning for feedback and history. Session-only is default. History supports search, type/risk/bookmark filters, sort, comparison, bulk or individual deletion and print or CSV/JSON exports up to 100. Refresh loses the transient original. Retained details contain summary signals and plan only. |
| Community and learning | Consent, optional retained evidence, private titles and status, moderated category/platform projections and seven-day insights. No private prose in the feed. Lessons, saved items, completion, server grading, simulator and awards persist. No official complaint submission. |
| Account | Profile, language, compact layout, focus, motion, contrast, text size, scanner defaults, retention, notification controls, support and replies. Export requires password and applicable factor. Deletion also requires DELETE confirmation, disallows administrators and transactionally removes owned records, public projections, sessions and tokens. Existing time-limited audits remain. No external erasure, backup deletion or outbox cleanup is implied. |
| Administration | Server permissions govern overview, user inspection/suspension, moderation, literal indicator drafts, independent approval/publication/activation, version history, feedback, lesson edits, tickets, aggregates, audit, policy and health. Changes require password and fresh TOTP. Rule additions carry zero points. Role changes are operator-only and raw private monitoring is unavailable. |

## B22 evidence

Vitest covers password hashing and proof, session rotation, expiry and revocation, origin/CORS and CSRF restrictions, MFA replay, RBAC, ownership and mixed-owner rollback, NoSQL operator rejection, body limits, redaction, rate limits, malformed/oversize images, SSRF, URL parsing and private addresses, anonymization, export and deletion. Existing logging emits request IDs, methods and statuses without request bodies or query strings. Synthetic browser text resembling markup rendered literally. Credential checks are targeted pattern and local secret comparisons, not a comprehensive audit.

### Fixed evaluation

`backend/test/evaluation.test.ts` contains 28 handcrafted English, Hindi and Bengali cases. Labels reflect intended deception or theft versus ordinary activity and protective advice. Three ambiguous inputs are separate. Three more yielded no score (one positive Hindi job fee, two ordinary Hindi/Bengali messages). At the existing High threshold of 60 the 22 scored labeled cases gave the following counts.

| Actual | High or critical | Below 60 |
| --- | ---: | ---: |
| Fraud | 8 | 4 |
| Genuine | 1 | 9 |

Precision 88.9%, recall 66.7%, F1 76.2%. Counting the unavailable fraud case as missed would give 61.5% recall across all 13 positives. A protective warning about transfers triggered a false alarm. A job deposit, manager impersonation, social pressure and lookalike URL were missed. Keyword coverage, negation and script coverage need independent evaluation before any scoring-policy decision. No weights changed. This tiny sample including one prompt-injection attempt cannot establish population accuracy or robustness.

Gemini receives only language, kind and predefined indicator labels after opt-in. It can prioritize evidence but cannot change scores. Tests exercise structured output, invalid priority, failure, size bounds and cancellation. Reused the previous live en/hi/bn and rotated-key evidence. No additional live calls, billing or email. Model gemini-3.1-flash-lite, limit 20 per process per day. Resend remains disabled for general delivery pending a verified domain. External reputation is deferred.

### Synthetic local OCR

Sharp generated 920 × 180 fixtures with Nirmala UI. Exact comparison normalizes Unicode and whitespace. Times include worker startup and extraction, excluding upload.

| Fixture | Confidence | ms | Output |
| --- | ---: | ---: | --- |
| English 44 px PNG | 95 | 1190 | Exact |
| Hindi 48 px PNG | 96 | 826 | Exact |
| Bengali 46 px PNG | 96 | 735 | Exact |
| English 23 px two lines, gray JPEG quality 48 | 95 | 1110 | Exact |
| English 11 px very faint JPEG quality 18 | 0 | 1080 | Empty |
| Blank control | 0 | 1080 | Empty |

Four of five nonblank fixtures matched. Empty extraction requires manual input or another image. Real screenshot accuracy, unusual fonts and complex layouts remain unverified.

## Integration refinements after visual review

The review compared the approved local components with live routes. No Figma files or design tokens changed. External review approved the dashboard, analysis results, administrator user directory and mobile scanner (4/4). The integration, verification and launcher form one local-development checkpoint.

| Area | Restored behavior | Limits |
| --- | --- | --- |
| Dashboard | The same Dashboard, quick actions, metrics, charts, recent DataTable and safety panel now serve both modes. Live rows navigate to retained details using the full scan ID. The compact table displays the final eight characters. The chart uses UTC buckets to match the API. | Only retained summaries count. Empty history stays empty. |
| Results | The shared large score, severity badge, progress bar and EvidenceHighlight components display the server result. The source and contributions appear side by side at desktop widths. Optional AI priority is separate from deterministic scoring. Unavailable assistance leaves a plain-language rule-based explanation. Individual checklist steps use the approved Checkbox. Feedback, reporting, copy, JSON and isolated print remain available where authorized. | Original content and its exact offsets exist only in the transient result. Retained summaries cannot reconstruct them. Plan checkmarks last for the page visit. No endpoint persists checked steps or regenerates the explanation in another language. |
| Administrator | The user directory uses approved stats, search, pickers, badges, table, pagination and detail facts. GET admin/users accepts literal name search, exact email or ID, role, status and registration order. Status totals cover all registered accounts. Search and filters run before paging. The caller still needs users.read. Status changes still require a password and fresh factor, with server auditing and revocation. | No email column in list responses. Authorized details expose the email. No invented per-user scan counts. Query work has time limits, but aggregate and substring performance on large directories is unverified. |
| Other admin routes | Moderation, rules, feedback, tickets and audit use shared tables. Analysis and analytics use Bars for available scan series. Health uses Facts. | No individual private scan logs, staff assignments, invented priority fields, unrestricted role editor or simulated operational actions. Learning and policy edits retain their narrower API-backed forms. |
| Responsive navigation | At 800 px or less, a menu button opens the existing sidebar inside a modal drawer. The closed drawer takes no layout space. The dialog supports Escape, focus return, an explicit close control and dismissal after selection. Language, notifications and account remain on the top bar. | Long navigation can scroll within the open drawer. Wide data tables retain contained scrolling on small screens. Device and accessibility certification remain pending. |

The browser harness uses a free loopback API port and explicitly targets that port from Vite preview, so the configured development database and any running local backend stay separate. The default development commands above are unchanged. Use `--no-shots` after a scenario name to run browser checks without writing review images.

Updated bundle measurements for the default and live builds were 284.94 kB and 230.98 kB for the respective entries (90.83 and 72.97 kB gzip). HTML entry plus static JavaScript preloads totaled 649.20 and 613.51 kB respectively. The original measurements below are retained for comparison. Dynamic imports remain additional.

### Refinement verification

- The consolidated backend suite passed 60/60, including directory filtering and restricted projection. The affected administrator file passed 7/7 during implementation. Frontend regression passed 853/854. The previously documented mock deep-link case timed out at the Scan history heading after login. The unchanged route file passed 10/10 in isolation, including confirmed logout. The intermittent failure remains open. No timeouts or assertions changed.
- Chrome checked dashboard, analysis, user management and scanner at 320, 390, 768, 1024 and 1440 CSS pixels. No page or workspace horizontal overflow was measured. At all three compact widths the drawer opened, held focus, closed on Escape and returned focus. Language, alerts and account controls opened and dismissed. Drawer navigation reached the scanner. The desktop sidebar remained in place at both larger widths.
- Isolated browser tests checked four scanner types, a server score of 94 with three escaped highlights and the checklist, unavailable AI guidance, retained results, history print projection, reports, profile and notices. Administrator checks covered paging, search, status filtering, reset, fresh-factor suspension, report publication, independent rule transitions, audit, analytics, health, support and learning edits. No new live provider verification. Only the four review images listed below were replaced.
- Both frontend modes and the backend built successfully. TypeScript, ESLint, formatting, Git whitespace and targeted credential checks passed. The combined working tree contains 35 implementation, test and documentation files, including earlier B21–B23 work. No staged changes. Design assets, dependencies and scoring remained unchanged. B24 has not started.

## Original B23 verification

Used Windows, Node 24.19, Chrome headless, Vite live preview on 127.0.0.1:4313, compiled Express on loopback 4000 and disposable single-node MongoDB 8.0.12 replica sets. Tests generate random identities, credentials and encryption keys in memory. The browser harness restricts its database URI to loopback, uses an in-memory verification outbox and starts without provider configuration. It closes the services and removes its ephemeral data. No Atlas changes, provider load, outgoing email or Figma access. A separate live-mode dev server smoke on localhost:5173 returned HTTP 200 for login HTML and a proxied guest current session.

| Check | Observed |
| --- | --- |
| Backend | 59/59 across eight files. Corrected a TypeScript union in test-only ownership assertions and reran those two tests successfully. Compiled API smoke returned 66 paths. |
| Frontend | 853/853 across 25 files before the final print and date-filter update. The affected scanner and service files then passed 16/16, including one new print safety test. |
| Quality | Backend and frontend production builds, TypeScript, ESLint and Prettier passed. Live and default Vite builds exercised. Git whitespace and protected-file checks passed. The targeted scan found no credential matches in 33 changed files or the generated JavaScript bundles. The private backend environment remained ignored and untracked. |
| Member Chrome | Registration, local verification, invalid and valid login, session restoration, dashboard empty and populated, opted-in retention, all four scanners, rejected fake PNG, real extraction and review, deterministic fallback when AI unavailable, highlights, safety plans, feedback, history after reload, bookmark, comparison, selected history print document (intercepted before native printing), report with evidence, community, lesson bookmark and completion, quiz, profile, notices, security and logout. |
| Security Chrome | Password reset via private test outbox, password change and revocation, support conversation, simulation and grading, member TOTP setup and login with a recovery code. |
| Admin Chrome | Member rejected with 403. Two separately provisioned synthetic administrators used password and real TOTP challenges. Verified private moderation, anonymous publication, suspension, draft → independent approval → publication → activation, learning edit and support reply, analytics, audit and health. No test-only role bypass or TOTP replay reset. This run preceded the final scan export and filter change. |
| Failure Chrome | Blocked history traffic, restored connectivity, disconnected local database (503), reconnected and retried, expired the synthetic session (401) and reached the local login rate limit (429). Expected failures are separate from normal latency samples. |
| Accessibility and visual | Checked Tab focus, required validation, loading and retry states, English UI plus Hindi and Bengali site preferences and guidance. A production CSS ordering issue initially reset padding and button styling. Live builds now establish the existing layer order first. Hid a squeezed breadcrumb at narrow widths in live mode. At 390 px the scanner content region measured 375 px client and scroll width. The initial mobile layout had an independently scrolling sidebar, superseded by the drawer above. No repeat design audit or comprehensive accessibility certification. |

External review images under ignored `frontend/test-results/b23/` are `dashboard-1440.png`, `analysis-1440.png`, `scanner-390.png` and `admin-1440.png`. Synthetic data only. The analysis image intentionally contains inert markup and a provider-unavailable result.

### Bounded measurements

Eight authenticated deterministic scans with retention averaged **64 ms** (nearest-rank p95 **96 ms**). Sixteen history reads in four batches of four averaged **107 ms** (p95 **132 ms**). Timings include browser fetch through preview and response consumption. Zero errors in 24 measured requests. Four pages of two returned eight distinct IDs. A matching first-page query examined two index keys and two documents for two returned rows. Small local samples cannot establish production throughput, large-offset behavior or remote service latency.

Default JS entry 284.28 kB (Vite gzip 90.59 kB). Live entry 230.13 kB (72.70 kB). Summed HTML entry and statically preloaded JS were 648.55 kB default and 611.92 kB live, compared with 648.31 kB at F17. These figures exclude dynamic imports, including live session and schema dependencies and the 15.74 kB scanner chunk. Smaller entry size alone does not imply faster initial rendering.

### Reproduce

After dependency installation, use free local port 4313, the cached MongoDB binary and Chrome installed in its default Windows location. The following builds and test commands do not start the operator's normal backend. Browser runs replace their own review images. Administrator checks wait for fresh 30-second TOTP steps.

```powershell
Set-Location C:\Projects\ScamShield\frontend
npm.cmd test -- --maxWorkers=2
npm.cmd run build
npm.cmd run build -- --mode live --outDir dist/live
npm.cmd run lint
npm.cmd run format:check
Set-Location ..\backend
npm.cmd run build
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run format:check
npm.cmd test -- --reporter=verbose --silent=false
node verification/browser.cjs member
node verification/browser.cjs security
node verification/browser.cjs admin
node verification/browser.cjs failure
```

### Remaining review and operational limits

- Live forms and detail panels use the existing shell and components but consolidate some multi-step demo screens. Visual equivalence beyond the sample is unverified. Some labels, indicators, error messages and editorial content remain English. Full accessibility, broader mobile testing, translation, assistive technology and visual review beyond the four approved samples remain pending.
- No profile photo upload, email change, raw evidence attachments, community reactions, scheduled digests, external filings, permanent share links or original-text exports. Live report evidence is an owned retained summary. Print/save as PDF depends on browser support. Native PDF output and the new date controls were not independently exercised in Chrome. No authenticated production email or live provider traffic was tested here.
- Account export collects current results in memory. Review large accounts, simultaneous deletion and other writes, audit retention, local outbox cleanup, consent and backup erasure before deployment. Dev delivery must not be exposed publicly. Browser tests used a synthetic mail sink. The configured Atlas application was not exercised for writes.
- No claim of independent penetration testing, real-world detection accuracy or production readiness. Review detection gaps, operational HTTPS and same-origin routing, secret storage, verified sender, production database permissions, backups, monitoring, shared quotas and rate limits before any B24 decision. B24 has not started.
