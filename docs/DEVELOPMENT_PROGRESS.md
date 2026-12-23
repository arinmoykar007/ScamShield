# Development progress

## Current status

Post-release copy update. All four scanners use a shorter optional consent label. Privacy notices explain optional external processing in English, Hindi and Bengali. Focused translation, form comparison, lint and formatting checks passed. No consent behavior changed.

Public-facing repository documentation was also refreshed to emphasize the ScamShield detection engine, explainable results and independent rule-based fallback. Application behavior and historical technical records are unchanged.

### v1.3.0 · U39–U44 complete

Owner-approved application revision `aaba0cd40776fb87046ff5ab605eb0d260c5b36f` deployed on Render and Vercel. A deployment configuration correction resolved startup. The engine supports optional enhanced analysis subject to eligibility, availability, consent, quotas and evidence validation, with deterministic rules as the independent fallback. Only one external route is enabled for the authorized pilot. Recovery across four routes was simulated.

- U39 and U40 completed synthetic evaluation controls and free-route eligibility review.
- U41 and U42 completed access design, concurrent request sharing, quota protections and operational diagnostics.
- U43 completed bounded evaluations, a synthetic-only external adapter, deadline handling, optional linking and grant checks. Google linking remains hidden and live authentication is unverified. Ordinary-user enhanced-analysis enrollment is deferred. Additional external routes remain restricted.
- U44 completed production builds, six focused regression tests and owner verification. All 14 synthetic cases passed. The latest external response failed evidence validation and fell back to rules. See [production evidence](TESTING_AND_EVALUATION.md#production-smoke-tests), [deployment and rollback](B24_DEPLOYMENT.md#u44-production-record) and [security limitations](SECURITY_AND_PRIVACY.md).

## Historical implementation notes

The U44 production record supersedes earlier rollout instructions and pending-status statements.

**U43.7 local startup follow-up.** Vite served the development client but proxied API calls returned 502 because the local IPv4 override failed the TLS handshake on all three Atlas nodes (alert 80) before port 4000 opened. IPv6 and default address selection both passed authenticated development pings. Removed the development-only override, preserving certificate checks and production behavior. Both local client IDs matched without displaying values. Launcher readiness, direct and proxied health, readiness and guest session checks passed. Local Chrome loaded the home and login pages without the service error. The Google status route rejected guest access. Backend typecheck, scoped lint and formatting passed. Interactive login and Google linking require owner participation.

### U43.7 and U43.8 · optional Google identity and restricted provider eligibility

**Implemented locally.** Profile & Settings → Account security offers optional linking after the existing password check and a fresh authenticator code where enabled. Registration, login, verification, role, pilot and administrator controls are unchanged. Only the dedicated Google frame receives a local Vercel CSP rule for GIS. It loads after reauthentication, checks the message source and origin and passes the ID credential to the authenticated parent. The API enforces origin, CSRF, IP and account throttles and a five-minute, session-bound challenge. The jose library checks Google's rotating public keys, RS256, issuer, audience, timestamp and expiry. The server checks the authorized party when present, subject and nonce. See [Google verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) and [GIS configuration](https://developers.google.com/identity/gsi/web/reference/js-reference).

The database stores a unique sparse digest of canonical issuer and subject, a temporary hashed session challenge and audit events. It never merges accounts by email or persists Google profile fields or tokens. Linking and removal use replica-set transactions. Unlink requires local proof and clears dependent grants and outstanding challenges even if new linking is disabled. Google permissions can separately be removed in the Google account. No existing records need backfilling. Review creation of the new unique index before any approved deployment.

**Setup pending.** The owner created separate web clients in an External Testing project. In ignored backend/.env set GOOGLE_CLIENT_ID and in ignored frontend/.env.local set VITE_GOOGLE_CLIENT_ID to the same Development client ID. Restart backend development and frontend live mode. Do not place the production ID in development. Verify the existing localhost origins and only basic openid, email and profile scopes. The basic identity [Testing exception](https://support.google.com/cloud/answer/15549945?hl=en) means the test list alone cannot restrict application access. Keep real account testing on hold for explicit approval. The developer contact can differ from the administrator. No redirect, client secret or offline access is used. The previously exposed development client secret remains unresolved because the owner declined rotation. Rotate or retire it privately before public rollout. The production ID belongs only in the matching future Render runtime and Vercel build settings after approval. Confirm branding, privacy disclosures, domain control, publication requirements and production isolation first.

**Access boundary.** The separate Groq-only grant validator requires a current account and identity binding, epoch, policy, India eligibility, independent adult proof and a grant lasting at most 30 days and no longer than the proof. No issuer, enrollment endpoint or trusted geography/age evidence is enabled. User claims and Google linking cannot issue a grant. Existing provider allowlists, operator MFA pilot, per-scan consent, input exclusions, persistent combined 30 scans/user/day and provider quotas still apply. Before opening access, approve proof and region sources, proof renewal and withdrawal, identity-level anti-reenrollment limits, and a compliant minor-data policy.

[Groq's agreement](https://console.groq.com/docs/legal/services-agreement) distinguishes direct adult use from customer application obligations for minors. No specific mandatory adult credential for every end user was identified. Under India's [commencement notification](https://egazette.gov.in/WriteReadData/2025/267647.pdf) and [DPDP Rules](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf), section 9 and rule 10 are scheduled for May 2027. Child processing generally requires verifiable parental consent when applicable, subject to exceptions. This does not prescribe universal ID checks. An age declaration alone cannot establish the independently assured adult policy or substitute for required parental consent. No approved free assurance source established.

**Provider posture unchanged.** Groq pilot → Gemini (isolated professional synthetic scenarios only) → Cloudflare (synthetic only) → OpenRouter (disabled, upstream capacity and privacy gates) → independent rules. Feature-only input cannot cure [Gemini audience, regional and data restrictions](https://ai.google.dev/gemini-api/terms). Obtain written Cloudflare confirmation of whether the whole scanner property receives Free Services and express permission for incidental card processing there, or an expressly accepted isolated arrangement. Exclude protected health information absent separate written consent under [§2.2.1(h–i)](https://www.cloudflare.com/terms/).

**Verification.** 13 distinct focused backend tests passed with locally signed tokens, mocked Google keys, simulated AI and disposable MongoDB. Covered invalid tokens and claims, replay, concurrent requests, duplicate identities, CSRF, grant limits and revocation, registration/login, pilot and administrator MFA, quotas and fallback. Backend TypeScript, build, scoped lint and formatting passed. Local Chrome used simulated GIS and API responses for keyboard link, cancellation and unlink with panel overflow checks in English (1440/360), Hindi (1280/390) and Bengali (1440/390). The mapped Figma frame 160:18733 screenshot download timed out during approval, so no direct pixel comparison. Live Google popup, real-origin CSP behavior and account linking remain unverified. No live AI, hosting changes, production writes or release actions.

### U43.4 and U43.5 · local deadline policy and access decision

**Decision.** Keep ordinary sign-up, login and rules available without Google or mandatory MFA. Keep the Groq pilot and administrator MFA intact. No external grant follows from registration, email verification or linking alone. No new identity code, client IDs, production configuration or account changes. The following enrollment design needs owner approval before implementation.

1. Approve an initial service area (proposed India only), adult threshold (at least 18 and local majority), trusted age-assurance issuer, acceptable jurisdiction evidence, retention and appeals. Require a signed, expiring age threshold result bound to this user and challenge. Store only minimal proof metadata, never ID images or birth dates. Check region on each request using trusted infrastructure that strips spoofed headers. IP alone cannot prove residence. Deny AI on missing or conflicting evidence. No qualifying issuer or free coverage has been established. [Groq's agreement](https://console.groq.com/docs/legal/services-agreement) sets an 18+ direct service requirement and separately assigns responsibility for applications accessible to minors. India-only scope, evidence method and grant lifetime are proposed application controls.
2. For optional linking, use separate development and production Google Cloud projects. In [Google Auth Platform](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) configure Branding with ScamShield, support and developer contacts, home, privacy and terms pages. Verify control of the deployed domain as required before publication. Choose External audience, Testing and named test users first. Use only openid, email and profile. Create Web application clients with JavaScript origins `http://localhost` and `http://localhost:5173` for development, and only `https://scamshield-tau-rust.vercel.app` for production. Use a popup button with JavaScript callback, no redirect URI, client secret, offline access or People API. Complete applicable verification before publishing. After implementation only, set matching public client IDs per environment in Vercel `VITE_GOOGLE_CLIENT_ID` and Render `GOOGLE_CLIENT_ID`. Neither variable currently authorizes access. Review a link-page-only CSP allowance for https://accounts.google.com paths /gsi/client (script), /gsi/style (style) and /gsi/ (connect and frame). Keep existing CSP elsewhere.
3. Link only after recent local reauthentication and any required MFA. POST the credential same-origin with CSRF protection and one-use session nonce. [Verify the token](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) including signature, issuer, audience, expiry and nonce. Enforce one unique canonical issuer and subject binding transactionally. Never merge by email, change email verification or grant administrator privileges. Never log tokens.
4. Issue a separate Groq-only server grant after all checks, bound to member, linked identity, security and policy versions. Expire at the earlier of proof expiry and 30 days. Recheck per scan, revoke immediately on withdrawal, unlink, suspension, security reset or policy change and audit without content. Require fresh informed scan consent, independent provider eligibility and minimized non-sensitive content. Preserve atomic MongoDB accounting (30 combined AI scans per user per day, one charge across failover). Rate-limit enrollment by account, pseudonymous identity and trusted network source, prevent relinking to reset quotas and share process-local throttles before horizontal scaling.

**Provider decisions.** [Gemini terms](https://ai.google.dev/gemini-api/terms) require professional/business use, supported regions and an API client unlikely to be used by minors. EEA, UK and Switzerland require paid access. Unpaid submissions can undergo human review and product improvement and must exclude personal, sensitive and confidential data. A closed vocabulary of urgency, credential, payment and negation flags could prioritize synthetic training scenarios, but can disclose private context and loses verbatim grounding. It cannot independently clear the public audience restriction or support the current evidence contract. Retain isolated synthetic evaluation. The restricted-paid switch is an application safeguard and billing alone would not establish eligibility.

[Cloudflare agreement §2.2.1(h–i)](https://www.cloudflare.com/terms/) covers card collection or processing across the free-service web property and requires written consent for protected health information transmission or storage. Arbitrary scanner inputs and screenshots could contain both before filtering. [Stateless inference](https://developers.cloudflare.com/workers-ai/platform/data-usage/) cannot resolve that scope. Seek written clarification covering the actual property and data flows or restrict use to an independent fixed-example environment with no shared user input. No production Cloudflare path. OpenRouter remains disabled under existing zero-cost, ZDR and fixed endpoint restrictions after the prior capacity failure.

**Historical rollout proposal.** Superseded by the U44 production record. Leave AI_PROVIDER_ORDER absent on Render.

**Timing and evidence.** The shared AI deadline remains 13 seconds. Reserve 500 ms for finishing work. Skip before quota reservation below 1 second for ordinary providers (5-second cap) or 10 seconds for simulated future Cloudflare eligibility (11-second cap). Clip each timeout to remaining time, propagate cancellation and retain the 15-second isolated fixture. Two simulated 1-second failures left 10.5 seconds for the prior 9.489-second observation. Two 5-second failures skipped Cloudflare and left 2.5 seconds for OpenRouter. Two 5.9-second stages including cleanup left no viable attempt. This is a scheduling heuristic based on one success, with no latency guarantee.

19 focused tests passed with disposable MongoDB and simulated providers, including access denial, registration/login, MFA, consent, revocation, quotas, concurrent work, routing, recovery and fallback. Backend typecheck, build, scoped lint and formatting passed. No live inference or identity-linking tests. Self-service remained blocked at this checkpoint.

### U43.2 and U43.3 · local Workers AI adapter and priority

**U43.3 isolated timeout follow-up.** Only the local Cloudflare synthetic evaluator uses a single 15-second deadline. One authorized GPT-OSS-120B recruitment request returned HTTP 200 with headers at 9,432 ms, body complete at 9,440 ms and end-to-end time of 9,489 ms. The proposal passed validation, raising 83 Critical to 93 Critical. Reported usage was 797 input and 1,021 output tokens. The loopback ledger reconciled the new 258-neuron reservation to 95 estimated neurons and retained all 1,024 from prior timeouts, for 1,119 total. This is not a provider balance reading. Two focused checks passed. No retry, alternative model or production activation. The normal 5-second attempt and 13-second scoring deadlines are unchanged.

**U43.3 live verification.** The owner confirmed a new unused Workers Free account with no paid plan. The authenticated model catalog returned HTTP 200 for the account and listed GPT-OSS-120B. Headroom was inferred from the 10,000-neuron allocation and zero prior use. No live balance was available. After development Atlas TLS failed, the approved loopback quota ledger retained all 1,024 reserved neurons across four distinct attempts with no retries. Delivery (5,013 ms), recruitment (5,018 ms), Hindi recruitment (5,016 ms) and Bengali lottery (5,004 ms) hit the local five-second deadline before an HTTP status arrived. Rules retained 0 Low, 83 Critical, 65 High and 83 Critical respectively. No AI proposals, actual token counts, actual neuron usage or per-request costs were returned. The timeout does not establish a provider quota or schema failure. Live scoring remains unverified and Cloudflare remains disabled.

The new configurable default is **Groq → Gemini → Cloudflare → OpenRouter → deterministic rules**. Existing explicit orders are respected. Eligibility precedes routing. Groq remains the only demonstrated production pilot provider. No ordinary-member authorization expansion, production changes or live Cloudflare inference in the implementation checks.

The [direct REST adapter](../backend/src/scans/chat.ts) pins GPT-OSS-120B, rejects unexpected models and reuses minimized indexed clauses, the shared response schema and evidence and risk checks. There is no automatic 20B retry. Production activation is blocked. [Setup](B24_DEPLOYMENT.md#cloudflare-local-verification-only) is for fixed fictional inputs only because the free-service restriction on credit-card processing applies to the web property. Redacting an individual request cannot settle that issue. Stateless inference still allows operational metadata, security screening and legal exceptions.

Request and neuron reservations share a MongoDB transaction and UTC day key. At [published prices](https://developers.cloudflare.com/workers-ai/platform/pricing/), reserve 31,818 neurons per million estimated input tokens and 68,182 per million output tokens, rounding up. Input uses request bytes plus margin and output reserves 1,400 tokens. Reconcile using consistent returned token counts. Keep the reservation on missing usage. Local ceilings are 40 requests and 8,000 neurons daily, two requests per minute and one active Cloudflare request per process. The four fixed cases reserve 255, 258, 255 and 256 neurons respectively. Calculated usage is an estimate pending dashboard comparison.

61 distinct affected tests passed, including simulated four-provider fallback and recovery, concurrent reservation, UTC reset, rate limits, multilingual minimization, eligibility, evidence rejection and risk protection. Both builds and type checks, scoped lint and formatting passed. The local admin health view passed MFA and English, Hindi and Bengali layout checks at 390 and 1440 px with providers off. The panel uses the existing rows for model, synthetic restriction, request counters, neuron usage and recovery telemetry.

### U43 · isolated live evidence

Development Atlas returned TLS alert 80. The owner approved a disposable loopback ledger. Four attempts, no retries. Both synthetic Gemini assessments passed (delivery 0, recruitment 93 from 83). Groq proposed 65 for recruitment and risk protection retained 83. The OpenRouter Decart shared pool returned HTTP 429 and rules retained 0 for delivery. Reported tokens totaled 2,931. No production eligibility follows from synthetic results.

### U39–U42 · v1.3.0 Batch A, local work only

Production was on v1.2.0 during Batch A. Groq remains the only demonstrated production scoring provider, restricted to its existing pilot. No generation requests, activation, new accounts, paid services or deployment changes in this batch.

**U39.** The authenticated Gemini model lookup succeeded. [Unpaid terms](https://ai.google.dev/gemini-api/terms) allow eligible professional development in supported regions such as India, subject to adult audience and content restrictions. Inputs and outputs can be used for product improvement and human review. [Abuse monitoring](https://ai.google.dev/gemini-api/docs/usage-policies) includes 55-day logging. Never send personal, sensitive or confidential inputs. Removing identifiers, abstracting relationships or receiving consent cannot establish eligibility of private submissions. Label prioritization cannot independently score omitted context.

The separate [local evaluator](../backend/verification/gemini-synthetic.ts) accepts only built-in fictional delivery and recruitment cases. It uses the existing Gemini scorer, minimization, evidence checks, risk protection and development daily budget. A per-fixture Pacific-day reservation prevents repeats. No web route accepts this mode. For separately approved testing only, use the development database, private key, `NODE_ENV=development`, `GEMINI_ENABLED=false`, `GEMINI_SCORING_MODE=synthetic-only`, `GEMINI_MODEL=gemini-3.1-flash-lite`, a daily cap at most 20 and the explicit CLI approval flag. The restricted-paid web gate remains independent.

**U40.** The authenticated [OpenRouter catalog](https://openrouter.ai/api/v1/models/user) and [ZDR list](https://openrouter.ai/api/v1/endpoints/zdr) intersected at one fixed free structured route, `z-ai/glm-5.3:free` on `decart/fp4`. The key showed a $0 spending limit and 50/50 free requests remaining. Advertised zero prices and uptime cannot demonstrate recovery from U36.1 shared-pool 429s. Scaledown lacked structured outputs. Recursive Flint also lacked the required ZDR match. Keep all other routes blocked. Review [OpenRouter terms](https://openrouter.ai/terms), transfer rights and [model license](https://huggingface.co/zai-org/GLM-5.3/raw/main/LICENSE) before any expansion. Cloudflare Workers AI on Workers Free is a research candidate only. Review its [free allocation](https://developers.cloudflare.com/workers-ai/platform/pricing/), [data policy](https://developers.cloudflare.com/workers-ai/platform/data-usage/) and [JSON limitations](https://developers.cloudflare.com/workers-ai/features/json-mode/) before considering integration.

**U41 proposal only.** Leave registration, login and MFA policy intact. Offer optional account linking after recent local authentication. Validate a [Google ID token](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) on the server, bind the issuer and subject uniquely and never automatically merge accounts by email. Require separate trusted adult and geographic evidence, revocable expiring provider grants and per-scan consent. Deny uncertain cases. Owner decisions on OAuth client registration, permitted countries, proof issuer, retention, revocation and abuse policy precede implementation. No email verification flags change. Resend stays disabled pending key rotation.

**U42.** HMAC-keyed in-flight sharing is scoped to one account, eligible order and minimized document. Each waiter validates its own evidence. No completed result cache. Indexed pairs preserve withheld positions while reducing the 40-clause Groq reservation estimate from 7,783 to 7,023 units. Actual token savings and live acceptance are unverified. System Health now separates explicit disablement, missing configuration, restricted eligibility and shared upstream capacity. A shared-pool 429 waits at least 60 seconds and honors longer reset instructions. Invalid enabled configurations still fail startup. Daily requests, chat token reservations and the 30-scan user budget persist in MongoDB. Rolling windows, cooldowns, duplicate suppression and recovery probes remain per process. Use shared leases and rolling counters before adding replicas. Retain the 5-second scoring attempt and 13-second overall deadline.

| Provider | Provider evidence | Recommended ceilings for review, no production changes |
| --- | --- | --- |
| Gemini | Model supports generation. [AI Studio](https://aistudio.google.com/rate-limit) must confirm current project limits. Earlier 15 RPM, 500 RPD, 250k TPM are historical. | Web off. Up to two synthetic fixtures per day within existing 20 RPD and verified spare quota. |
| Groq | Model active. [Published free limits](https://console.groq.com/docs/rate-limits) 10 RPM, 100 RPD, 8k TPM, 200k TPD. Project overrides unknown. | 8 RPM, 80 RPD, 7,600 TPM, 160k TPD or less if shared or restricted. |
| OpenRouter | [Free tier](https://openrouter.ai/collections/free-models/) 20 RPM, 50 RPD. No confirmed endpoint TPM or TPD. | Off. If validated, initially 1 RPM, 10 RPD, 8k TPM and 80k TPD as local ceilings only. |

**Verification.** 134 distinct focused backend tests passed, counting overlapping runs once. Simulated provider checks covered privacy, quotas across pool recreation, duplicate handling, recovery, failover, risk protection and fallback. Disposable local checks covered registration, login, pilot and admin MFA, OCR, scanner and reputation compatibility. TypeScript, backend build, scoped lint and formatting passed. No frontend changes.

**U43 requires approval.** At most four sequential synthetic attempts including failures. Confirm project headroom, adult developer eligibility and no paid usage first. Two Gemini fixtures, one Groq `openai/gpt-oss-120b` recruitment case and at most one fixed OpenRouter delivery case if capacity appears viable. Require ZDR, no collection, no alternative routing and zero price on OpenRouter. Stop on refusal, quota or cost conflict. No retries. Compare actual validated scores, evidence, usage, latency and fallback against rules before any activation decision.

### U38 · v1.2.0 release

The owner confirmed deployment of application commit `3b24b8268f3c904b051e60015626ac5a2954572c` to Render and Vercel. The annotated release tag includes the final documentation. [Owner-confirmed smoke tests](TESTING_AND_EVALUATION.md#production-smoke-tests) recorded 83 Critical for onboarding, 0 Low for delivery and an accepted Groq assessment at 65 High for the registration fee. The restricted Groq pilot is the only demonstrated production AI scoring path. Ordinary users retain rules. See the [release summary](../CHANGELOG.md) and [publication restrictions](SECURITY_AND_PRIVACY.md#before-making-the-repository-public).

### U36.1 · free provider readiness at the U37 local checkpoint

All three external adapters are implemented. Only Groq is enabled for the authorized pilot. U34 returned four live Groq assessments, accepted three and blocked one downgrade. Simulated failover and failback establish routing behavior, not live availability. Deterministic scoring remains available independently.

OpenRouter authenticated the free account and listed `z-ai/glm-5.3:free` on the fixed `decart/fp4` route with zero token pricing, structured outputs and ZDR. Both isolated synthetic attempts returned HTTP 429 with a five-second retry delay. Delivery took 1,979 ms and retained 0 Low. Recruitment took 1,341 ms and retained 83 Critical. Both scores came from rules. Neither response supplied an assessment or token count. The second identified `upstream_provider_shared_pool`. The older U32 failure lacks equivalent diagnostics. Free allowance remained 50/50 and recorded spending remained $0. Keep OpenRouter disabled pending capacity and successful validated free inference.

Gemini remains disabled. Its unpaid terms can accommodate eligible adult professional synthetic evaluation in supported regions, but prohibit personal, sensitive or confidential inputs. ScamShield separately requires restricted-paid scoring and verified allowlisted accounts. No Gemini request was made in U36.1.

Ordinary registration and login remain unchanged. Membership alone grants no external scoring. Self-service access still needs approved identity, adult and regional checks, revocable provider authorization and per-scan consent. Pilot and administrator MFA remain mandatory.

### U35 and U36 · local scanner consent and provider readiness

All four live forms require one accuracy confirmation. External AI and domain reputation remain separate, optional and initially unchecked. OCR upload permission and transcript review remain separate. The Privacy Policy carries the provider disclosures in English, Hindi and Bengali. Changes cover live Scans, messages, public content and PublicPage, the browser verification helper and this log. U34 remains intact.

Local verification passed 109 focused backend tests including administrator MFA and 29 frontend tests, type checks, scoped lint and formatting, backend compilation and the live-mode frontend build. The production bundle ran against a disposable local backend. Checked all four forms in all three languages at 390, 1280 and 1440 px, keyboard confirmation, ordinary registration and login, hidden AI for unauthorized members, pilot MFA, rules, local OCR and independent simulated AI and URL reputation consent. Full form captures are local under frontend/test-results/u35. Figma reference review used frame metadata only.

Simulated routing verified Gemini → Groq → OpenRouter → rules, first success, rejected evidence, severe-risk protection, rate limits, quota reset, timeouts, bounded concurrent recovery and priority restoration on new scans without background generations. Admin health separates provider response outcomes and final fallback. An environment-disabled provider can appear unconfigured. No new live inference or production checks were made.

At v1.2.0 the order was Gemini, Groq and OpenRouter. The Groq-only operator grant cannot authorize other providers. See the current local priority above.

- [Gemini terms](https://ai.google.dev/gemini-api/terms) restrict age, purpose, geography and unpaid inputs. The application requires genuine restricted-paid scoring and verified allowlisted accounts. Free model availability cannot satisfy this gate.
- [OpenRouter limits](https://openrouter.ai/docs/api/reference/limits) and the [fixed model catalog](https://openrouter.ai/api/v1/models/z-ai/glm-5.3:free/endpoints) do not establish current account capacity. Decart fp4 was listed as free, structured and [ZDR eligible](https://openrouter.ai/api/v1/endpoints/zdr). Require account and endpoint verification, applicable [terms](https://openrouter.ai/terms), verified allowlisted users and separately approved synthetic validation before activation. The prior 429 cause remains unconfirmed.
- Optional self-service eligibility and abuse controls remain proposals. No pilot expansion, deployment or provider activation is approved.

### U34 · local recruitment detection and AI reliability

The compiled baseline reproduced T01–T04 at 12, 0, 65 and 100. Rules revision 4 scores them at 83, 0, 65 and 100 for Message, Email and reviewed Screenshot text. T01 combines a 65-point conditional payment with 18 points for time pressure. The earlier detector missed placement and appointment-letter context. Minimization lost key recruitment wording and split the currency abbreviation from the deadline. Updated clause handling preserves the original offsets and keeps amounts withheld. No model output is required for these scores.

The new local set at threshold 60 detected 10/10 contextual scams and kept all 17 ordinary controls below 30. The existing fixed evaluation had 32 true positives, 33 true negatives, zero false positives and two misses (identity and URL), excluding six ambiguous items. These are synthetic checks. The simulated validator accepted grounded payment and pressure, rejected three invalid citations or duplicates and blocked two downgrades. Admin health separates the final scoring outcome from a connected but rejected response and rate limiting. Existing consent, pilot authorization, quota, recovery, OCR and reputation tests passed. Scoped lint, formatting, types and production builds passed.

Historical production observations supplied by the owner include one accepted and two rejected Groq assessments. No raw response was available to identify the precise citation or score. Validation remains all-or-nothing. The shared rules file lives under frontend source but the live site renders the backend result and accepts the existing health strings. Rebuild the backend from the full checkout. U35 also requires a frontend deployment for the new forms and disclosures.

### U33 · owner-only Groq pilot access implemented locally

The [private operator command](B24_DEPLOYMENT.md#u33-owner-only-groq-grant) checks the administrator and member credentials, explicit adult and ownership attestation, member TOTP and administrator TOTP. The optional Groq grant binds to the current account security epoch. Granting invalidates old sessions. Revocation removes the grant without removing MFA. Audit entries identify actor and target. No account is promoted or marked email-verified. This path still requires the Groq account allowlist, admin policy and per-scan consent. Other providers remain ineligible through this grant.

Focused pilot, CLI, bootstrap, verified scoring and pool tests passed with disposable local data and simulated AI. TypeScript, backend compilation and scoped lint passed. No production accounts changed. Owner eligibility review, release, private enrollment and pilot activation remain pending. No live provider verification was performed for U33.

### U32.1 · response alignment verified locally

The shared prompt defines evidence coverage, point caps, totals, first-row mappings and multilingual negation. Chat requests number minimized clauses. Hindi urgency survives minimization. Admin health receives bounded rejection codes without submitted text. Existing evidence checks, severe-risk safeguards and failover remain in force. The 28 affected backend tests, build, types and scoped lint passed.

Eight isolated live synthetic Groq GPT-OSS-120B generations returned HTTP 200 (9,310 tokens). Seven passed validation. Delivery and recruitment remained 0. A placement fee and starter-kit deposit each moved from 12 to 65. The bank alert stayed 100. Hindi moved from 83 to 93 and mixed-language phishing from 93 to 100. The Bengali proposal of 100 failed evidence validation and the rules retained 83. These targeted cases cannot estimate real-world performance. No Gemini or OpenRouter generation was attempted. The prior OpenRouter 429 source remains indeterminate. Keep external processing disabled pending [owner review](B24_DEPLOYMENT.md#u32-restricted-scoring).

### U32 · local routing verified, public activation blocked

U31 checkpoint `6690b81` is preserved. Message, Email, reviewed Screenshot and structural URL scoring share explicit consent, provider-specific access lists, bounded failover and automatic priority restoration. Each new eligible scan starts at the highest available priority. Only one recovery request probes a failed provider. No background generation runs. The 30-scan Pacific-day allowance counts a user reservation once across attempts, including unsuccessful service attempts. Gemini retains 20/day. Chat daily counters use UTC. Unreported usage retains the conservative token reservation. No raw response cache was added.

The isolated synthetic run exhausted its eight approved attempts. Groq GPT-OSS-120B returned seven HTTP 200 responses (6,602 reported tokens). Only delivery and remote job passed validation, both equal to the rules. The bank alert remained 100. Advance-fee, Hindi, Bengali and mixed-language results also retained the rules. The single GLM-5.3 free request through Decart returned 429. There were no retries or Gemini calls. This does not establish improved detection or eligibility for public submissions.

Eleven simulated routing tests passed, including simultaneous requests, validation rejection, quota resets and failback. Local production-mode browser checks used disposable MongoDB and simulated providers. Verified a displayed Groq score after simulated Gemini failure, rules fallback, admin health behind MFA, localized consent and keyboard interaction. Backend compilation, frontend live build, affected type, lint and formatting checks passed. Direct Figma comparison and live multi-provider recovery remain unverified. Before a restricted pilot, resolve validation quality, confirm project limits and complete the [activation review](B24_DEPLOYMENT.md#u32-restricted-scoring). Keep providers disabled pending approval.

### U31 extension · Gemini scoring implemented locally, activation blocked

The server uses a separate per-scan opt-in, verified account allowlist and the existing administrator switch. Eligible scans request a model-authored score, classification, clause references, points, explanation codes and ordered actions. Validated codes render localized guidance. The corrected rules still run for validation and fallback. Unsupported references, invalid totals, weaker risk bands and reduced URL scores fail closed. An independently consented Safe Browsing listing retains its floor. See the [API](API_REFERENCE.md) and [activation conditions](B24_DEPLOYMENT.md#u31-gemini-scoring).

Sixteen new backend tests passed with synthetic fixtures, including the authenticated API, all four scanner types, privacy filtering, score changes, denied access, quota accounting, model rejection and reputation fallback. The focused frontend consent test passed. Local production-build browser checks at 1440 and 390 pixels showed an unchecked consent box and distinguished a simulated score of 94 from a 93-point rules fallback on HTTP 503. No retries. Backend and frontend compilation, TypeScript and affected lint checks passed. No live model score or accuracy claim. The model contract still requires authorized live verification.

### U31 · local credential detection correction awaiting approval

The owner identified deployed revision `ec6cd93`. Its compiled `v1.2.0-rules.2` engine reproduced 28/100 on the supplied bank alert for Message, Email and reviewed Screenshot text. The warning filter interpreted avoiding a threatened consequence as avoiding disclosure. The local `v1.2.0-rules.3` revision distinguishes those cases, recognizes indirect requests and requires a nearby validated solicitation for suspension evidence. Each scanner returned 100/100 without AI. The blocked-account threat contributed 28 points and the credential list contributed the remaining 72 under the existing cap.

Focused verification passed 123 backend and 3 frontend tests, including 31 new tests covering the incident, independent variations and legitimate notices. Multilingual OCR checks used local images. Reputation checks used fixtures. TypeScript, affected lint and formatting, backend compilation and live-mode frontend build passed. No hosted retest, provider calls, release or deployment. Earlier evaluation metrics belong to their original rule versions.

## Previous release preparation

### v1.2.0 U25–U30 · local candidate for owner review

2026-12-21. Approved U19–U24 checkpoint `efd78f8b2a2b32e67bf6ff8ca75cd044d15b289b` follows `63e0252` and `e1cdbe2`. The v1.0.0 tag remains unchanged.

- U25 — [Independent synthetic evaluation](TESTING_AND_EVALUATION.md#u25-independent-evaluation) found 23 TP, 24 TN, 0 FP and 9 FN at 60 with eight ambiguous cases excluded. No tuning.
- U26–U27 — Frontend and backend regressions passed after targeted follow-ups. Updated five legacy score expectations and the obsolete browser consent and OCR checks. No production logic changed. [Security review](SECURITY_AND_PRIVACY.md) records outstanding credential and publication risks.
- U28 — Production-mode browser checks passed against isolated local services. Launcher readiness passed using a running development backend with default address selection and verified TLS. Standard cold startup remains intermittent. Hosted OCR capacity, faint text, live malicious matches and production contextual eligibility remain unresolved.
- U29–U30 — [Release notes](../README.md), portfolio and [deployment and rollback checklist](B24_DEPLOYMENT.md#v120-upgrade-checklist) updated. No further live provider checks, final commit, tag, deployment or public release. Await owner decision.

## Earlier checkpoints

### v1.2.0 U19–U24 · local candidate awaiting review

Batch 1 was checkpointed at `63e0252`. [Batch 2 implementation and verification](U19_U24.md) covers the shared detection corrections, opt-in domain reputation adapter, OCR changes, provider limits and System Health. Real contextual submissions remain disabled. Standard Atlas startup, small-text OCR, live malicious reputation detection and hosted resource checks remain open. No release or authorization for U25–U30 is implied.

2026-12-21 compatibility follow-up — Explicit JSON negotiation resolved the response mismatch. Both live root checks returned HTTP 200 and no match, preserving scores of 0 and 35. The development quota advanced from 3 to 5 of 20. Authenticated health reported operational with the same 407 ms as the last live observation. Eighteen focused tests passed. Full-hash positives and collisions were tested with fixtures only.

2026-12-21 initial local verification — Development key rotated after zero encrypted MFA secrets, pending enrollments and unexpired sessions. Readiness passed with default address selection and strict TLS. Three live Safe Browsing root lookups returned HTTP 200 and consumed 3/20 requests. The adapter returned unavailable for all three. The confirmed protobuf response on the third lookup was incompatible with the JSON decoder. Isolated authenticated health checks reflected live failure telemetry. Four focused mocked tests passed. No live AI calls or production changes.

### v1.2.0 U11–U18 · local review, external context blocked

**Isolated run completed on 21 December 2026.** The owner authorized five additional synthetic attempts without Atlas. The local ledger confirms exactly eight distinct attempts across both sessions. No application or production changes. At 60+, rules TP/FP/TN/FN were 3/2/1/2 (60% precision and recall). Final results including fallback were 4/1/2/1 (80% precision and recall). Six HTTP 200 classifications aligned with expected intent, two passed evidence validation. This small synthetic run does not establish real-world accuracy.

| Case | Rules → final | Live result | Elapsed ms |
| --- | --- | --- | ---: |
| Parcel | 65 → 0 | Accepted negated payment | 1520 |
| Internship | 65 → 65 | Ordinary, rejected payment category for bank details | 1148 |
| Credential email | 0 → 0 | No HTTP response before timeout | 6023 |
| Remote job | 65 → 65 | HTTP 503 | 5524 |
| Hindi job | 65 → 65 | Suspicious, unsupported earnings alongside fee | 1329 |
| Bengali lottery | 83 → 83 | Suspicious, prize severity exceeded supporting level | 1289 |
| Mixed OTP | 0 → 65 | Accepted credential demand | 2043 |
| Mixed receipt | 0 → 0 | Ordinary, duplicate payment observations | 2559 |

Keep contextual processing disabled. Review prompt and schema alignment, credential fallback coverage and latency measurements before further testing. The earlier partial checkpoint follows.

Isolated live verification (21 December, India). The owner confirmed an adult professional test, matching key and Free Tier dashboard limits. The 28-day peak was an estimate of headroom, not a live remaining balance. The default CLI address selection with strict TLS succeeded twice and showed 0/20 used for 20 December Pacific time. The development-only runner in `backend/verification/gemini-live.cjs` recorded three of eight attempts locally without writing Atlas. Parcel 65 → 0 (accepted negation, 1520 ms), internship 65 → 65 (ordinary but wrong indicator, 1148 ms), credential email 0 → 0 (timeout, 6023 ms). At 60+, rules had TP/FP/TN/FN 0/2/0/1 and the final pipeline 0/1/1/1. Both precision and recall were zero on this partial set. A continuation preflight failed and a bounded diagnostic returned ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR on three nodes. Cases 4–8 remain unattempted pending a verified counter or separate test budget. No production activation or end-to-end test.

Focused follow-up on 2026-12-21: the configured backend key returned HTTP 200 for the Gemini 3.1 Flash-Lite model catalog and listed generateContent. No generations were sent. Current project quota, tier and developer eligibility still require confirmation. Eight new synthetic rules baselines (parcel, internship, credential email, fake job, Hindi fee, Bengali lottery, mixed OTP, mixed receipt) scored 65, 65, 0, 65, 65, 83, 0 and 0. At 60+ there were three true positives, two false positives, two false negatives and one true negative. Live hybrid comparison remains open.

The approved U01–U10 checkpoint is `e1cdbe2`. The v1.1.0 limitations and public visibility checklist below remain open. The [batch report](U11_U18.md) records a server-side prototype with mocked contextual scoring, regression results and release blockers. The live route retains rules scoring and optional label prioritization. No external text processing, deployment, new tag or U19–U30 work.

### v1.1.0 candidate — local implementation awaiting review

U01–U10 are documented in the [candidate results](TESTING_AND_EVALUATION.md#v110-candidate), [OCR design](ARCHITECTURE.md#v110-candidate-changes), [API notes](API_REFERENCE.md#pending-v110-clarification) and [public visibility checklist](SECURITY_AND_PRIVACY.md#before-making-the-repository-public). The candidate follows documentation checkpoint `8d2e91f`. There is no v1.0.1 or new release tag. The existing hosted observations below belong to v1.0.0.

Local builds and focused checks passed after correcting a Bengali line break. The remaining mixed-language false positive, free-tier OCR limits and public visibility blockers are open. No production trial or public release is implied. Commit, push, deployment, tagging and any change of visibility require owner approval.

### B29 completed after release — documentation and portfolio package

The owner authorized the previously deferred B29 work after B30. The [README](../README.md) now connects onboarding and deployment to the [architecture](ARCHITECTURE.md), [API](API_REFERENCE.md), [database](DATABASE.md), [security](SECURITY_AND_PRIVACY.md) and [testing evidence](TESTING_AND_EVALUATION.md). The [case study](../portfolio/CASE_STUDY.md) includes 15 local B25 captures. [Resume content](../portfolio/RESUME_CONTENT.md) and the [interview guide](../portfolio/INTERVIEW_PREPARATION.md) explain the AI-assisted process and evidence limits.

This package follows the immutable v1.0.0 checkpoint `b2c9977e71bf4ce72f4dc56d22410fed72fd6d86`. It changes documentation and screenshot assets only. B29 used local route metadata and historical tests, with no production record access, new evaluation, application version or deployment. The owner approved the final package. B29 is complete, concluding F01–F17 and B01–B30 with the documented release limitations.

### B30 completed — ScamShield v1.0.0

[Release notes and limitations](../README.md#scamshield-v100-release-notes). F01–F17 and B01–B28 are complete. B29 documentation and portfolio deliverables were deferred at release. B30 closes v1.0 with documentation only. The application baseline is `ffab232` with engine `b28.9-v2`. The preceding checkpoint `7e5530f` changed documentation only.

**New read-only release checks.** The Vercel homepage returned 200 with ScamShield content. Render health and database readiness returned 200. Through the same-origin Vercel proxy, session retrieval returned 200 with guest status and delivery returned 200 with unavailable status. Direct Render session retrieval returned 403 with an origin error. Local main matched GitHub main and the initial working tree was clean.

**Reused evidence.** Earlier local checks covered the public site, registration and login, dashboard, all four scanners, evidence and safety plans, history persistence, community reporting, learning, profile and settings, administrator permissions and MFA, plus responsive desktop and laptop layouts. See the [integration record](B21_B23_IMPLEMENTATION.md) and [readiness checks](B26_B27_READINESS.md). The owner verified production administrator login, System Health, small-image OCR and the hosted B28 results below. No authenticated workflows or scanner evaluations were repeated for B30.

**Security and configuration.** Review of existing evidence found no known release-blocking regression in Argon2id hashing, session and CSRF controls, administrator roles and mandatory TOTP, production database isolation, verified TLS, origin checks, validation, rate limits, secret handling or summary-only scan history. In-memory request limits reset on restart. This review provides no security certification or independent penetration test.

The intended configuration retains the existing administrator and isolated Atlas production database, with OCR enabled, Gemini and Resend disabled and external URL reputation unconfigured. Prior commissioning evidence supports this configuration. Private settings and provider credentials were not inspected. No migration or configuration change is required.

### B28 completed with documented limitations

The owner confirmed engine `b28.9-v2` in the hosted API response at deployed checkpoint `ffab232fda53e0e118e98a61958be92590b6022e` and verified production administrator access and System Health. B29 remains unstarted.

| Hosted scanner | 01 genuine | 02 suspicious | 03 suspicious | 04 suspicious |
| --- | ---: | ---: | ---: | ---: |
| Message (M) | 0 | 63 | 90 | 100 |
| Email (E) | 0 | 38 | 83 | 100 |
| Screenshot (S) | 0 | 0 | 38 | 0 |
| URL (U) | 0 | 46 | 68 | 80 |

All four genuine cases correctly scored Low. Suspicious cases reaching Moderate or above (30+) improved from 4/12 to 10/12. Message, Email and URL passed the selected production smoke tests. Screenshot scanning remains functional with multilingual limitations.

| Multilingual case | Direct text | Screenshot | Remaining limitation |
| --- | ---: | ---: | --- |
| Hindi job offer (S02) | 42 | 0 | OCR or input handling may explain the discrepancy. The cause is unconfirmed. |
| Bengali lottery (S03) | 38 | 38 | Both inputs underestimated the advance-fee risk. |
| Mixed-language credential theft (S04) | 0 | 0 | Both inputs missed the phishing request. This remains a known false negative. |

Large-image OCR is deferred. External URL reputation, Gemini semantic analysis and email recovery remain unavailable. URL scores reflect structural evidence only. Neither these selected smoke tests nor the earlier synthetic evaluation establishes real-world accuracy.

## Earlier B28 checkpoints

### B28.8 and B28.9 approved for the combined checkpoint and deployment

The owner manually verified the B28.8 CLI fix, production administrator creation and login. Small multilingual OCR was also confirmed by the owner. B28.9 is verified locally. Production detection verification remains pending until the owner tests all four hosted scanners. All four live inputs pass through analyseLive, scanBody, evaluate and shared analyse. Reviewed OCR text is scored after attachment validation. Supplemental rules annotate the result without replacing the base score. History stores summaries. Gemini receives indicator metadata only with consent and cannot infer missing semantics. No provider changes.

Release `b28.9-v2` expands contextual requests, threats, fee and earnings offers, negation and structural URL combinations. It maps normalized hits back to original text. Thresholds remain 30/60/80. The earlier narrow context and HTTP branch explained reproducible misses on representative inputs. Original private messages and hosted artifacts were not inspected.

After building backend, run `node scanner-evaluation.cjs` there. This synthetic set was authored after scoring changes and separated from 24 development cases. At High or above, 32 strong-risk and 24 ordinary cases were classified. Eight ambiguous cases count only toward the distribution. URL labels reflect structure. No outside adjudication or population accuracy estimate.

| Compiled rules | TP | FP | TN | FN | Precision | Recall | F1 | Low / Moderate / High / Critical |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| b28-v1 | 13 | 0 | 24 | 19 | 100% | 40.6% | 57.8% | 46 / 5 / 6 / 7 |
| b28.9-v2 | 30 | 0 | 24 | 2 | 100% | 93.8% | 96.8% | 29 / 5 / 14 / 16 |

Strong cases detected before and after by scanner were Message 3→8, Email 3→7, Screenshot 3→8 and URL 4→7, each out of eight. English 3→11 of 12, Hindi 2→4 of 4, Bengali 1→4 of 4 and mixed 3→4 of 4 exclude language-neutral URLs. Both remaining misses scored zero (routing payments to another beneficiary and a billing-validation host with an OTP path). Keep these as known gaps. No genuine case reached Moderate in this sample.

Focused backend tests passed (80) and frontend tests passed (23). A disposable local replica set and compiled production-mode app returned Message 42, Email 65, Screenshot 93 with real small-image extraction, and URL 80. All four summaries matched. Four DOM replay checks passed using the actual API responses, live service and result component. No hosted or interactive browser verification. Deploy both builds from the same commit, refresh clients and verify the response version, highlights, plan and saved history. No seed, migration or new configuration. Large OCR remains deferred. B28 open, B29 unstarted.

### B28.8 CLI diagnostics and verified administrator setup

The previous CLI discarded failure details. The compiled entry point reached the confirmation prompt with simulated connectivity. Mongoose already disabled automatic collection and index creation globally. Both CLI paths now set those options explicitly, share verified TLS and readiness checks, and report sanitized failure stages. Run `node .\dist\backend\src\cli.js ping` then `node .\dist\backend\src\cli.js bootstrap --check` from backend in the configured private terminal. The latter requires database confirmation and stops after read-only guard, administrator and index checks.

Eight focused CLI/bootstrap tests passed on isolated MongoDB. Backend build, typecheck, lint and formatting passed. Scripted Windows TTY confirmation passed with simulated database responses. The owner subsequently confirmed successful production setup and login. No further bootstrap is needed. The earlier generic error did not identify the original driver failure.

### B28.6 and B28.7 combined Git checkpoint approved

The owner approved the 22-file checkpoint. Focused review confirmed the separate operator identity, mandatory administrator MFA, atomic first-admin guard, strict registration inputs and sanitized OCR diagnostics. Prior focused checks below were reused. Production account creation, hosted verification and any OCR architecture change remain separate. B28 stays open and B29 is unstarted.

### B28.7 first administrator bootstrap implementation

[Owner procedure and recovery limits](B24_DEPLOYMENT.md#b287-first-administrator-without-email-delivery). The production-only interactive CLI creates one dedicated operator-established identity without asserting email ownership. It checks the database name and unused identifier, verifies TOTP and requires recovery-code storage confirmation before the atomic grant. A durable singleton prevents concurrent and repeated bootstraps. Existing member provisioning still requires verified email and TOTP. No public enrollment endpoint or UI changes.

Backend build, TypeScript, lint and scoped formatting passed. All 32 focused bootstrap, authentication, administrator and production tests passed on disposable loopback replicas. Tests covered simultaneous attempts, cancellation, ordinary-user denial, OTP replay, one-use recovery, session revocation and protected health access. Compiled CLI refused missing confirmation, extra arguments, redirected input and development configuration. Successful enrollment was exercised through simulated operator input, not a live Windows production terminal. No production accounts, environment settings or database records changed. B28.6 accompanies this checkpoint. Keep B28 open for release, separate owner provisioning approval and hosted checks. B29 remains unstarted.

### B28.6 OCR diagnosis in progress

The owner reported OCR_ENABLED=true in Render and HTTP 200 with an unavailable response on acae3df. That revision merges disabled extraction and no usable text. The actual running configuration and failing input remain unverified. [B28.6 findings and next steps](B28_SCANNERS.md#b286-production-diagnosis) cover sanitized diagnostics, transparent PNG handling, translated fallback messages, local compiled tests and the browser-only experiment. The changes are local. No hosted action was taken. Keep B28 open and B29 unstarted pending production evidence and an architecture decision.

### B28.4 and B28.5 scanner checkpoint approved, hosted review open

The owner reported the proxy deployment at 7dfd165 with OCR, Gemini and Resend off. [Scanner report](B28_SCANNERS.md) records model packaging, mixed-script extraction, the 4 MiB live upload limit, cancellation and deterministic b28-v1 changes. The fresh 38-case sample had 15 TP, 12 TN, 0 FP, 3 FN and 8 ambiguous cases. All eight clear OCR cards matched locally. A separate exploratory Hindi error and Render CPU constraints require caution. Backend and frontend focused checks and local Chrome passed. The visual review is partial.

Checkpoint review verified 38 distinct cases, correcting a summary typo to 17 Low, 6 Moderate, 8 High and 7 Critical. The maximum measured multipart body left 305,343 bytes of headroom. All three packaged models matched and decompressed locally. Reused the 63 backend and 20 frontend passes. No rules or fixtures changed during reconciliation.

Keep B28 open. No production settings or records changed. A GitHub push may deploy automatically. Verify matching revisions, hosted scanner behavior and OCR feasibility before proceeding. A hosted OCR trial requires separate approval. Follow the [production checklist](B24_DEPLOYMENT.md#b284-and-b285-production-checklist). B29 remains deferred.

### B28 Vercel API proxy prepared locally

The owner confirmed Render startup and liveness on the isolated production setup. The previous rewrite expected a different environment key. A single [Node function](../frontend/api/proxy.ts) now uses the Vercel Production `BACKEND_URL` and `ORIGIN_SECRET` with a pinned Render origin, platform visitor IP, session and CSRF forwarding, separate Set-Cookie fields, no storage or redirects and a bounded cold wake. Local Vite, backend and providers are unchanged.

13 proxy and production tests plus 20 frontend HTTP and live service tests passed. Backend typecheck and build, live frontend TypeScript and build, lint and formatting passed. A sandbox cache permission error required retrying the frontend build. All 35 freshly built browser files passed the synthetic credential and endpoint scan. Tests used mock upstream calls and disposable MongoDB. Routing order and SPA fallback were checked in configuration only.

Pending review before Git checkpoint and Vercel deployment. Follow [hosted checks](B24_DEPLOYMENT.md#manual-probes-from-an-allowed-network) for original path and query routing, protected guest access, spoof resistance, IP throttling across networks, secure cookie round trips, SPA deep links and cold wake. Keep access restricted and providers off. No hosted changes during this task.

### B28 first Render startup investigation

The owner reported a successful build of `a24b4b2` followed by configuration failure before MongoDB connection. Six synthetic invalid settings reproduced the same unknown diagnostic. Local diagnostics now identify the rejected setting or category without values. Backend build and four targeted tests passed after correcting the Render test fixture. The deployed variable is still unknown. Next, compare Render environment entries against the deployment guide. No hosted changes or redeployment during diagnosis.

### B26 production readiness and B27 final testing — local work approved

The owner approved B26 and B27 after manually verifying new registration, login and website functionality without additional issues. Checkpoint `86ec581` was pushed and verified on main. The follow-up removed hardcoded database overrides in the server and CLI. Production requires `scamshield_production` and development retains `scamshield`. All 15 focused core and production tests passed with disposable MongoDB and the backend build passed. Next, reserve the protected Vercel hostname and obtain the Render service hostname and outbound ranges for manual B28 verification. No hosted checks have run.

See the [consolidated readiness report](B26_B27_READINESS.md) and [B28 deployment instructions](B24_DEPLOYMENT.md#b28-rollout-after-separate-approval). The production configuration now requires a verified proxy boundary, a single HTTPS browser origin and a separate protected ingress key. The application limits requests using authenticated forwarding information, persists Gemini budget reservations, allows additional cold-start time for session reads and supports a manual screenshot fallback on constrained hosting. The approved b25-v3 scoring and original design remain unchanged.

Backend tests passed 93/93 across 10 files. The frontend run passed 24/25 files. Vitest recorded one failure in the private deep link and confirmed logout test. The complete affected file (`src/routes/App.test.tsx`) passed 10/10 on immediate isolated rerun without changes. The original assertion output was unavailable, so the cause remains unconfirmed. All 25 files have passing results across the two runs. The expected 856 cases reflect the B25 baseline plus one new test. Backend typecheck and build, frontend TypeScript and live production build, lint and formatting in both packages and `git diff --check` passed.

The compiled startup check used loopback services and a disposable replica set. Direct and proxied health and readiness, secure cookie forwarding, CSRF, revocation, SPA fallback and graceful shutdown passed. Chrome verified the member and security workflows, real local OCR, language persistence and the learning exercises. Hosted TLS, ingress behavior, resource limits and Atlas privileges require a separately authorized trial. Keep Gemini, Resend and hosted extraction disabled for initial commissioning. Email recovery is unavailable without a verified sender. No Atlas changes, external delivery, live Gemini requests, deployment or Git checkpoint occurred. B28 hosted verification remains a manual step. B29 remains deferred.

### B25 complete and approved — 18 December 2026

The owner manually verified and approved the restored website UI/UX, Learning Centre, quiz, simulator and all four scanners (Message, Email, Screenshot and URL), including low-, moderate- and high-risk examples. B25 is complete. B26 was unstarted at that checkpoint. B29 portfolio preparation is deferred. This Git checkpoint includes the earlier authentication and recovery fixes, B24 deployment preparation, contextual detection and b25-v3 calibration, IPv4 startup repair and design restoration. Deployment remains separate and has not been initiated.

The [consolidated report](B25_RESTORATION.md) records the route comparison, remaining visual differences, [local screenshot gallery](../frontend/test-results/b25-restoration/index.html), checks and manual review steps. Shared learning and practice views now use server content, grading, awards and saved lessons in live mode. The restoration also covers scanners, history, alerts, community, settings, support and admin presentation. See the [live mapping](FIGMA_MAPPING.md) and [permanent design rule](PROJECT_OVERVIEW.md).

The comprehensive run passed 855 frontend and 85 backend tests. Focused checks and Chrome verified 0%, 40% and 100%, four persisted awards, independent sign counts, retry after blocked submissions and five viewport widths. An earlier transient quiz error could not be reproduced and its exact cause is unknown. All seven protected scores matched. Disposable startup and proxy checks passed. The approval covers the reviewed workflows. Exhaustive translation coverage and pixel-level parity across all states were not certified.

F00 — Development Environment Setup, F01 — Project Initialization and F02 — Project Documentation & GitHub are complete and approved. F03.1–F03.5 are complete and approved. Phase A is complete. F03.6 through F03.8 are complete and approved. Phase B is complete. F03.9 through F03.11 are complete and approved. Phase C is complete. F03.12 through F03.15 are complete and approved. Phase D is complete. F03.16–F03.18 received final approval. F03 is complete with 18/18 tasks (100%) and all six phases A–F approved. The [final audit](F03_FINAL_AUDIT.md) assigns open checks to production phases. F04, F05 and F06 are complete and approved. F07, F08 and F09 are implemented and visually approved. F10, F11 and F12 are implemented and visually approved. F13–F16 are complete and visually approved within the documented demo scope. F17 backend integration preparation received external architectural approval. The F00–F17 frontend roadmap and frontend demo are complete.

## Local startup repair before B25 review

All three Atlas nodes accepted TCP but returned ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR over IPv6 before authentication. IPv4 completed certificate-verified TLS 1.3 on all three. Local development now selects IPv4 for MongoDB SRV connections. Production connection behavior is unchanged. Startup logs report a stage and allowlisted cause without raw errors. Atlas authentication, existing index initialization, the launcher (reused backend), launcher --check and direct and live-proxied health and readiness passed. Four targeted startup and readiness tests, backend type checking and focused lint passed. The underlying IPv6 network policy remains unknown.

## B25 - Contextual detection and language controls, approved

**Calibration follow-up, b25-v3, approved.** The URL rule previously assigned 80 for a deceptive verification link. With 28 for pressure the cap left 72 visible. The [calibration comparison](B25_DETECTION.md#calibration-follow-up) records the revised URL reasons, reduced correlated pressure and unchanged thresholds. On 43 new cases, scores of 100 fell from 11 to 5 and scores of 0 stayed at 14. The 38 labeled cases retained 21 TP, 15 TN, 0 FP and 2 FN. All four scanners returned intermediate scores. Focused checks passed (43 backend, 19 frontend, separate OCR image benchmark excluded), along with both builds, type checking, lint and formatting on the reviewed scope. Disposable Chrome confirmed +9 and +68, the 77 High score and the URL explanation in frontend/test-results/b25/verification-threat.png. No live AI calls or Atlas user edits. B26 has not started.

[Detection methodology and measurements](B25_DETECTION.md) describe the shared b25-v2 engine, evidence offsets, URL checks, privacy limits, Gemini prioritization and the remaining misses. The synthetic internship email moved from 40 to 0. At High or above, 31/34 fraudulent cases and 33/33 benign cases were correctly classified. Six ambiguous cases were excluded. No live Gemini usage, Atlas writes, deployment or Figma edits.

Full runs passed 852/854 frontend and 79/81 backend. Both timed-out frontend files passed serially (13/13). Both backend failures depended on the same keyword-only Critical fixture. The revised explicit request preserved history, export and notification assertions. All seven member tests passed on retry. Both builds, type checks, lint and formatting passed. Normal-size local OCR matched English, Hindi and Bengali. The small low-contrast sample gave no text.

Disposable Chrome verified the four scanners, escaped evidence, checklist, history, community, learning, authentication, administrator permissions and preference persistence through reload and login. English, Hindi and Bengali names replace raw option codes. Targeted layout checks passed at 320, 390, 768, 1024 and 1440px. The authentication browser run passed after an initial signup timeout. Nine captures are in ignored frontend/test-results/b25. Compared settings with the original Figma language frame 160:19592 at laptop and desktop widths. The existing consolidated live layout differs from the reference. The subsequent restoration and owner approval are recorded above. B24 work remains separate.

## B24 - Deployment preparation in progress

[Deployment guide](B24_DEPLOYMENT.md) covers Render, Vercel, Atlas and rollback. Both local builds and focused production configuration checks passed. Public rollout awaits approval, a verified proxy target, authentication and abuse-control review, database authorization and hosted capacity checks. Gemini and Resend are disabled in the proposed settings. No hosted deployment or verification has occurred.

**Current member authentication policy — awaiting approval.** [Live signup and operator recovery](../README.md#live-member-access) supersede both earlier flows below. Ordinary members can sign in with their existing password regardless of verification. Registration validates confirmation and consent, hashes the password, starts a session and opens the dashboard. Unverified email remains an identifier only. Admin access requires verified email and MFA. Public recovery requires configured delivery. No development outbox is used. The local owner command was tested against isolated data only. It requires separate authorization and is excluded from the server build. See the [deployment guide](B24_DEPLOYMENT.md) for remaining address availability and public abuse risks.

Authentication and isolation passed 17/17 backend and 6/6 selected frontend checks. Both builds, TypeScript and focused lint passed. Disposable Chrome tests verified signup without mail, password toggles, confirmation errors, keyboard focus, session restoration, disabled recovery, wrong password, remembered and verified login, and logout. Signup and login fit 320, 390, 768, 1024 and 1440px. Hindi and Bengali signup, login and recovery rendered at 390px. Screenshots are in the ignored frontend/test-results/b24 folder. No external mail, Gemini, owner recovery or hosted deployment. B24 stays open.

**Earlier local authentication checks (superseded).** The previous verification guide and development-only English, Hindi and Bengali instructions clarify token replacement, original-password verification and reset eligibility. At that point login and recovery required prior verification. The recovery change below supersedes that restriction. Launcher readiness and development delivery passed. Isolated authentication tests passed 11/11 and frontend live services 4/4. Live build and focused lint and formatting passed. Headless Chrome with a disposable replica and private in-memory mailbox checked keyboard focus, registration, withheld recovery before verification, resend, verification, wrong and valid password paths, dashboard reload, logout, reset and login again. Translated copy was not visually audited. No external delivery or hosted verification. B24 remains open.

**Earlier unverified account recovery (superseded).** Earlier owner steps use the existing reset form. Fresh single-use 15-minute proofs replace earlier codes. Only email delivery can verify an unverified address through reset. Outbox recovery is limited to local development. Generic responses precede eligibility lookup. Delivery is best effort and requires another request if interrupted. Isolated backend authentication 14/14 and selected frontend session checks 2/2 passed. The live build, type checks and focused lint passed. Chrome exercised synthetic signup, keyboard focus, recovery before verification, rejection of the old password, new login, session restoration, local-only profile status and logout. The provider path used a fake mailer. No owner record changes, real email, Figma review or deployment. Translated copy awaits visual review. B24 remains in progress.

## B21–B23 — Local integration and verification complete, visually approved

[Implementation and evidence](B21_B23_IMPLEMENTATION.md) covers explicit live mode, retained mock mode, authorization, synthetic evaluation, browser workflows and local measurements. Backend tests passed 59/59 and frontend tests passed 853/853 before a final scanner export refinement. Affected tests then passed 16/16. Chrome verified local member, security, administration and outage recovery scenarios using disposable replicas. The approved deterministic scoring policy is unchanged. Review missed detections and remaining live UI differences before release. B24 was unstarted at this checkpoint.

The [visual review refinements](B21_B23_IMPLEMENTATION.md#integration-refinements-after-visual-review) restored the shared dashboard, risk and evidence components, safety checklist, administrator tables and compact navigation in live mode. Chrome verified the four target screens across five widths and replaced four review images. The consolidated backend suite passed 60/60. Frontend regression passed 853/854 with the known mock history deep-link timeout. The unchanged route file passed 10/10 in isolation. Builds, TypeScript, ESLint, formatting and scope checks passed. All four updated screenshots received external visual approval. The recurring mock deep-link timeout remains unresolved. The authorized combined B21–B23 checkpoint includes [one-click Windows startup](../README.md#start-scamshield-on-windows) with a bounded readiness check. Hosted deployment remains pending.

## Backend B10–B20 — Complete and externally approved

The [current implementation record](B10_B20_IMPLEMENTATION.md) covers local OCR, optional AI and URL reputation boundaries, analysis, history, reporting, learning, notifications, support, administration, governance and analytics. The owner confirmed Gemini Free Tier. Three synthetic requests to `gemini-3.1-flash-lite` passed priority and localized guidance checks in English, Hindi and Bengali. Local Gemini is enabled at 20 requests per day per process. The rotated Gemini key passed one additional synthetic request with unchanged scoring. Resend accepted one development email and the owner confirmed receipt. No further email was sent. Resend stays disabled pending a verified domain for general delivery. External reputation remains deferred. Seven focused provider tests passed. At the B20 checkpoint the frontend used demo services. The consolidated backend suite passed 55/55, including synthetic local OCR for English, Hindi and Bengali. Production build, TypeScript, lint, formatting and the compiled API smoke check passed. The final npm dependency audit reported zero known vulnerabilities. B21–B24 had not started at that checkpoint.

## Backend B00–B09 — Complete and externally approved

The [backend handoff](B00_B09_IMPLEMENTATION.md) covers the API, data model, authentication, authorization, preferences, dashboard and local rule engine. External review approved the implementation and targeted connectivity and security verification for one Git checkpoint. Backend tests passed 32/32. The unchanged frontend passed 849/850 in the consolidated run and the affected route file passed 10/10 in isolation. The earlier TLS alert 80 is resolved. Atlas authentication, ping and read-only access to `scamshield` passed. The local security key was rotated after dependency checks. The post-rotation smoke test and four targeted tests passed. At the B09 checkpoint, production email, live frontend integration, AI, OCR and deployment were unavailable and B10–B24 had not started.

## F01 — Project initialization

| Milestone | Status | Evidence |
| --- | --- | --- |
| Frontend foundation | Complete | The React, TypeScript and Vite starter builds and passes ESLint. |
| F01.5.3 — Tailwind configuration | Complete | Tailwind CSS and its Vite plugin are both at 4.3.5. |
| F01.5.4 — Tailwind verification | Complete | The project owner confirmed the test card in Chrome. The temporary card was then removed. |
| F01.6 — Folder organization | Complete | Added the approved source folders, root guides, ignore rules and four project documents. Preserved the starter site and frontend configuration. |

### F01.6 verification

On 2026-12-15, `npm ls --depth=0` listed all 26 direct dependencies. The full dependency check also passed. Both `npm run build` and `npm run lint` passed from `frontend/`.

### F01.7.2 — Prettier rules (complete)

Verified the exact Prettier 3.10.3 development dependency installed in F01.7.1. Added `frontend/.prettierrc.json` and `frontend/.prettierignore`. Prettier loaded all nine rules. In-memory TypeScript formatting, line wrapping and ignore checks passed. ESLint accepted the formatted sample and no obvious rule conflicts were found.

Both `npm run build` and `npm run lint` passed. Existing frontend files were left unformatted and package scripts were unchanged.

### F01.7.3 — Formatting scripts (complete)

Added two npm scripts in `frontend/package.json`. Run them from `frontend/`.

- `npm run format` runs `prettier --write .` to rewrite eligible files. Only the definition was verified. This command was not run.
- `npm run format:check` runs `prettier --check .` to report formatting differences without editing files.

The package JSON, script registration, Prettier 3.10.3 configuration and ignore checks passed. TypeScript compilation, the Vite production build and ESLint passed.

**Formatting check failed (exit code 1).** Eight files still differ from the configured style. Paths are relative to `frontend/`.

- `eslint.config.js`
- `README.md`
- `src/App.css`
- `src/App.tsx`
- `src/index.css`
- `src/main.tsx`
- `tsconfig.json`
- `vite.config.ts`

The differences were left unchanged as requested. No configuration or execution errors were found.

### F01.7.4 — ESLint and Prettier verification (complete)

The initial `npm run format:check` failed with exit code 1 on exactly the eight files recorded in F01.7.3. Prettier 3.10.3 formatted only these files under `frontend/`:

- `eslint.config.js`
- `README.md`
- `src/App.css`
- `src/App.tsx`
- `src/index.css`
- `src/main.tsx`
- `tsconfig.json`
- `vite.config.ts`

The final formatting check passed with zero differences. ESLint 10.17.0 reported zero errors or warnings. TypeScript compilation and the Vite production build passed without errors or warnings. All three final npm commands exited with code 0.

Review confirmed formatting-only changes. The eight production files had identical SHA-256 checksums before and after formatting. No browser test was performed. No outstanding issues were found.

**F01.7 is complete.** Prettier and ESLint pass together with the existing rules.

### F01.8.1–F01.8.3 — Git setup and ignore review

- **F01.8.1 complete (manual).** The project owner reported Git 2.48.1.windows.1 installed.
- **F01.8.2 complete (manual).** The project owner configured the Git username and email and selected `main` as the default branch.
- **F01.8.3 complete.** At the time of this review, no root or nested repository was found. Extended the root `.gitignore` for test reports, backend caches, credential files, local databases and sidecars, private uploads, backups, editor settings and Windows metadata. The frontend ignore files were preserved.

A local ignore matcher passed 82 path checks (45 excluded and 37 eligible), including the lockfile, source, documentation, design assets and placeholder environment examples. Example files must contain placeholders only. After initialization, native `git check-ignore` verification confirmed that dependencies, build output, environment files, logs and the designated private upload paths were excluded. Both npm manifests and placeholder environment examples remained eligible.

Filename checks and a pattern scan of 34 workspace text files found no suspected credentials. Third-party dependency contents and binary image contents were excluded. This scan cannot rule out every secret.

Prettier, ESLint, TypeScript and the production build passed without warnings or errors. No application changes or outstanding findings were identified.

### F01.8.4 — Local repository initialization (complete)

Git was initialized at the ScamShield project root on `main`. The frontend shares the root repository.

### F01.8.5 — Initial Git commit (complete)

- **Part 1 complete.** The pre-commit review identified 28 eligible files and no suspected credentials. The build, ESLint and Prettier checks passed.
- **Part 2 complete.** Prepared and staged the 28 approved files. Added ignore rules for `/frontend/uploads/` and `/frontend/public/uploads/`.
- **Part 3 complete.** Added root `.gitattributes` rules and verified them with `git check-attr`. Text files including SVG use LF by default. Windows batch scripts use CRLF on checkout. Listed binary assets are exempt from line-ending conversion.
- The project owner chose to retain the existing Git author identity.
- **Part 4 complete.** Created the initial local commit `b69017f4c293883bb71a15f38f48f3c9e8b455a3` with the message `chore: initialize ScamShield project foundation`. All 29 committed files matched the reviewed staging area. The working tree was clean after the frontend checks.

Never store private user uploads in `frontend/public/`. Git ignore rules do not prevent web access to public files.

### F01.8.6 — Final repository verification and documentation (complete)

Verified the local repository at `C:\Projects\ScamShield` on `main`. Before this documentation update, the initial commit was the only commit. All 29 files were tracked, with no staged, unstaged or untracked changes. The Git author identity was unchanged. No remote was configured and nothing was pushed to GitHub.

- **Ignore rules.** Git confirmed that dependencies, build output, local environment files, logs and private upload paths were excluded.
- **Line endings.** The index and working tree agreed. Of 29 files, 26 used LF, two single-line SVGs had no line breaks and one PNG was binary. Git confirmed CRLF checkout for Windows batch scripts and disabled text conversion for binary fonts.
- **Security review.** No suspected credentials or sensitive files were detected in the reviewed contents. Filename and pattern checks cannot guarantee that every secret was detected.
- **Frontend checks.** TypeScript compilation and the Vite production build passed. ESLint reported no errors or warnings. Prettier found no formatting differences.

**F01.8 is complete.** The repository remains local. The frontend still displays the React and Vite starter site.

### Planned work

The design reference and [page mapping](FIGMA_MAPPING.md) are available. Product screens, navigation, translations, scanner logic, backend services and database integration remain unimplemented.

## F02 — Project Documentation & GitHub

The F02.1.x identifiers cover design system documentation and verification. Design system implementation belongs to F03. The F02.5 entry records the transition from local history to private GitHub hosting.

### F02.1 — Extract Figma Design Tokens (complete and approved)

- F02.1.1 — Design System Structural Audit — Complete.
- F02.1.2 — Extract Colour Variables — Complete.
- F02.1.3 — Extract Typography Styles — Complete.
- F02.1.4 — Extract Spacing and Layout Variables — Complete.
- F02.1.5 — Extract Borders, Effects and Component Dimensions — Complete.
- F02.1.6 — Structured Design Token Documentation — Complete.
- F02.1.7 — Final Figma Token Verification — Complete and approved.

### F02.1.6.1 — Create Documentation Foundation (complete)

Created the [design system documentation](design-system/README.md) and updated the folder guide. All eight files are present. The JSON parser confirmed 11 empty categories, and all internal Markdown links resolved. The frontend build, ESLint and Prettier checks passed.

The project brief reports initial inspection and extraction complete for F02.1.1 through F02.1.5. Final verification of design tokens was pending at this stage. No design values or frontend implementation were added.

### F02.1.6.2 — Populate Extracted Design Specifications (complete for the supplied extraction records)

**Batch A complete — Colours and Typography.** The [colour guide](design-system/COLORS.md) records 32 primitives and 55 semantic references. The [typography guide](design-system/TYPOGRAPHY.md) records 21 styles across three families. The [verification log](design-system/VERIFICATION.md) tracks open checks, including high-risk variants and dashboard metric sizing. Final design verification was pending at this stage.

**Batch B complete — Spacing, Layout, Borders and Effects.** The [spacing and layout guide](design-system/SPACING_AND_LAYOUT.md) records 39 dimension variables and 22 layout variables. The [borders and effects guide](design-system/BORDERS_AND_EFFECTS.md) reuses the extracted scales and records the scope of the effects audit. All 169 supplied specification records are documented across Batches A and B (148 variable references and 21 typography styles). Direct verification of the 11 reported layout aliases, frame-specific measurements and final token approval were pending at this stage.

**Batch C complete — Component Dimensions and Verification.** The [component guide](design-system/COMPONENT_DIMENSIONS.md) documents 146 linked component and asset samples, including 141 measured rows and five focus nodes without extracted bounds. These observations are separate from the 169 specifications. The [verification log](design-system/VERIFICATION.md) recorded the form count question later resolved in F02.1.7.

The supplied node IDs and link formats were checked locally. The production build, ESLint and Prettier passed. Direct Figma verification, variant review and browser checks were pending at this stage.

### F02.1.6.3 — Create Machine-Readable JSON Tokens (complete)

Populated the [JSON reference](design-system/DESIGN_TOKENS.json) with 148 variable references and 21 typography styles. The 146 linked component and asset records are counted separately. Local checks passed for syntax, unique keys, source consistency, reported aliases and derived calculations. The [verification log](design-system/VERIFICATION.md) records the remaining design questions.

The frontend build, ESLint and Prettier passed. No frontend implementation was added. Direct Figma review, browser checks and final implementation approval were pending at this stage.

### F02.1.6.4 — Documentation Validation (complete)

All eight design system files passed local validation. The 169 specifications and 146 linked component and asset records matched the supplied documentation. JSON structure, alias consistency, internal links and tables passed. The production build, ESLint and Prettier also passed. See the existing verification log for open design questions.

**F02.1.6 — Structured Design Token Documentation is complete** for the supplied records. Implementation approval remains pending.

### F02.1.7 — Final Figma Token Verification and Documentation Reconciliation (complete)

The supplied ChatGPT inspection confirmed 148 variables and 21 styles. Local reconciliation restored 22 exact semantic names and 52 direct targets. All 66 aliases resolve. The 146 measured references include five newly populated focus examples. Forms contain 18 families across 17 sets and one standalone component. The queued progress indicator is hidden.

Strict UTF-8 JSON, unique keys and IDs, recursive aliases, Markdown consistency, 74 links and 53 tables passed local validation. The TypeScript and production build, ESLint and Prettier checks passed. The reconciled JSON is 162,170 bytes with SHA-256 `87b9db88df1f4ccf35e1e4f4f97915d201c92c6e73ea08d5d5c08d890149d672`.

**F02.1 — Extract Figma Design Tokens is complete.** The verification log separates these results from 20 pending visual checks, page-specific design decisions and browser testing. F02 remains in progress with documentation and GitHub publishing outstanding. F03 has not started. Implementation requires separate approval.

### F02.2 — Final Project Documentation and Roadmap Consistency (complete)

Reconciled project guides, development instructions and frontend setup with the approved roadmap, supplied Figma page inventory and actual workspace. The design system remains read-only. Implementation approval and all 20 visual checks remain pending.

Verified all 18 stages, historical task identifiers, 15 page mappings, 30 empty source directories, 27 installed direct packages and six npm scripts. UTF-8 decoding, 91 internal links and 53 tables passed across 14 Markdown files. TypeScript, the Vite build, ESLint, Prettier and Git whitespace checks passed.

Of 37 project files, only the seven authorized guides changed. All eight design system hashes matched the baseline, including the F02.1.7 JSON checksum above. No new Figma inspection, browser test, security review or publishing was performed in F02.2.

### F02.3 — Pre-commit Review and Security Checks (complete and approved by ChatGPT)

Reviewed the full tracked diff and eight untracked design system files on local `main` at `918a6cc`. Both commits contained the expected 29 files. The second changed only this log. All seven modified guides and eight new design references are suitable for a separately approved local commit. No staged files, remotes or local commit blockers were found.

- **Local inspection.** Checked current project files, both committed trees, hidden project configuration, starter assets and ignored build output. Pattern checks and contextual review found no suspected secrets or private uploads. Dependency code was outside the project secret scan. These checks cannot rule out every secret.
- **Git handling.** Native checks excluded 40 test paths and kept 41 eligible. No tracked file matched ignore rules. All 22 attribute cases and tracked line endings matched policy. All eight protected file hashes matched F02.2.
- **Dependencies.** Verified 27 direct packages, lockfile sources and installed tree. Initial sandbox registry requests failed. Both full and production-only npm audits succeeded on retry against the official registry with exit code 0 and zero known vulnerabilities at every severity.
- **Validation.** TypeScript, Vite production build, ESLint, Prettier, UTF-8, JSON and TypeScript configuration parsing, 91 internal links, 53 tables and Git whitespace checks passed.
- **Publication.** Both commits retain the previously accepted personal email metadata. Future identity changes would leave existing history intact. Decide GitHub visibility and confirm Figma sharing and asset redistribution or attribution requirements before public release. Publishing the link exposes the file identifier without changing Figma permissions.

### F02.4 — Commit Verified Design System Documentation (complete and approved)

The project owner authorized one local commit with the message `docs: finalize verified ScamShield project documentation`. The checkpoint covers the seven modified guides and eight new design system files reviewed in F02.3. Only this progress record changed during preparation.

All 37 project files matched the reviewed baseline before preparation. The eight protected files retained their checksums. TypeScript, the Vite build, ESLint and Prettier passed. All 91 internal links and 53 tables passed validation, as did UTF-8 decoding, design token JSON syntax and duplicate-key checks.

Commit `f9a19d484102e9a605ee9e033ae79d8cd65aafb6` contained exactly those 15 files. GitHub visibility was undecided at this local checkpoint. Publishing was authorized separately in F02.5.

### F02.5 — GitHub Repository Setup and Publishing (complete and approved)

The project owner selected private visibility for [ScamShield on GitHub](https://github.com/arinmoykar007/ScamShield). All three commits through F02.4 synchronized successfully. Local `main` tracks `origin/main`. The owner reconfirmed private visibility during F02.6 because GitHub CLI was unavailable. The older root README describes the state before publishing.

### F02.6 — Final F02 Verification and Approval

Local HEAD, the upstream branch and live GitHub main matched the F02.4 hash before this update. Git integrity and whitespace checks passed. All 37 file hashes matched F02.5, including the eight protected design files. The roadmap, 15 Figma page mappings and historical task identifiers remain intact.

The installed tree and 27 direct packages matched the manifests and lockfile. TypeScript, Vite, ESLint and Prettier passed without warnings. UTF-8 decoding, JSON and TypeScript configuration parsing, duplicate-key checks, 91 internal links and 53 Markdown tables passed. The frontend remains the starter application.

The F02.3 secret scan and registry audits were point-in-time checks with the limitations recorded above. No new dependencies or application changes were introduced. Before public release, confirm Figma sharing, review third-party starter asset licensing and attribution, and account for the accepted personal email exposure in Git history. Changing repository visibility requires explicit owner approval.

F03 requires separate authorization and a readiness review for each component. The verified JSON retains `approvedForImplementation: false`. All 20 visual checks remain pending, including accessibility, keyboard interaction, multilingual rendering and browser comparisons with original Figma frames.

The closing documentation commit `b14f4bf3b8a793e49fa5bd39ff48032319ddbf7f` successfully synchronized with GitHub. ChatGPT approved F02, including F02.6. All four commits were verified at the start of F03.1.

## F03 — Design System Implementation

### F03.1 — Implementation Planning & Readiness

The owner authorized one closing commit for the four reviewed documentation files and a push of `main` to the existing private repository. Testing infrastructure and F03.2 require separate approval.

The owner approved the 18-subtask roadmap. The [implementation plan](F03_IMPLEMENTATION_PLAN.md) records sequencing, evidence requirements, proposed token mappings and component contracts. The folder guide separates existing scaffolding from future paths. The authorized README correction now reflects private GitHub hosting and branch tracking.

The 27 direct packages matched the lockfile. TypeScript, Vite, ESLint, Prettier and dependency tree checks passed. UTF-8, Markdown links and tables, JSON syntax and duplicate-key checks passed. All eight protected files retained their hashes. The naming check found 253 distinct proposed properties. In-memory class merging exposed custom utility conflicts documented in the plan.

Vitest, Testing Library, jsdom, Playwright and optional Jest DOM and axe integration await separate installation approval and runtime testing. No implementation, asset acquisition, new Figma inspection or browser verification occurred. All 20 visual checks remain pending.

F03.1 closed with synchronized commit `2826c847b4a53000bba44ff441c4f312f5d959bc`. The owner approved the F03.2 sequence and authorized its testing setup.

### F03.2 — Brand Colours & Semantic Tokens (complete and approved)

**F03.2.1 — Testing Infrastructure Setup** was reviewed and approved by ChatGPT. No colours were implemented during that setup batch.

- Installed Vitest 5.1.2, jsdom 31.3.0 and Testing Library packages `@testing-library/react` 16.3.3, DOM 10.4.2, User Event 14.6.15 and Jest DOM 8.0.0 as exact development dependencies. The installed tree passed with 33 direct packages. Existing versions and runtime declarations were preserved.
- Added `frontend/vitest.config.ts`, shared setup and three test files in `frontend/src/test/`. The Node TypeScript project includes the config. Use `npm test` or `npm run test:watch`. Repeated runs passed all 14 tests with no failures or skips. A temporary incorrect expectation returned exit 1 and was removed.
- Tests cover spy restoration, React state, typing, disabled clicks, DOM cleanup and Tailwind Merge behaviour. Keep the documented custom utility conflicts open for real theme regression checks. Runtime assembly of utility samples restored byte-identical production output.
- Build, lint and formatting passed. Both full and production npm audits reported zero known vulnerabilities at check time. These results cannot guarantee future security. jsdom cannot verify browser rendering or accessibility compliance. Playwright, axe and browser binaries remain deferred. All 20 visual checks remain pending.

**F03.2.2 — Primitive Colour Implementation** is complete and approved.

- Added 32 unique literal properties in [colors.css](../frontend/src/styles/tokens/colors.css). Names and uppercase HEX values match the supplied inventory, protected JSON and colour guide. A rule-level Prettier directive preserves source casing. No semantic aliases or global imports were added.
- The [Node tests](../frontend/src/styles/tokens/colors.test.ts) derive the palette from the JSON and reject malformed, duplicate, missing and extra declarations. All 14 baseline tests passed before implementation. The expanded suite passed 26 tests across four files.
- The first build required a Node type reference in the new test. With the existing types, TypeScript, Vite, ESLint and Prettier passed. All eight production output files matched the baseline byte for byte. No fresh Figma or browser inspection occurred. All 20 visual checks remain pending.

**F03.2.3 — Semantic Colours** and **F03.2.4 — Final Colour Verification** are complete and approved. All 32 primitives remain intact. The 55 aliases include two navigation paths through semantic roles. Tests compare all 87 names and resolved values, check direct and terminal targets and reject invalid references. Global integration remains scheduled for F03.5.

#### Contrast review

These are candidate opaque sRGB pairs from the documented roles. Ratios use WCAG relative luminance, with decisions made before rounding. Normal text needs 4.5:1, large text (18pt regular or 14pt bold and above) needs 3:1, and necessary visual cues for active controls and meaningful graphics need 3:1 against adjacent colours. Inactive controls are exempt. Decorative separators need separate contextual judgment.

| Foreground and background | Contrast ratios in listed order | Review |
| --- | --- | --- |
| Primary, secondary, muted on default | 17.85, 7.58, 4.76 | All meet normal text. |
| Primary, secondary, muted on subtle | 17.06, 7.24, 4.55 | All meet normal text. |
| Primary, secondary, muted on workspace | 16.30, 6.92, 4.34 | Muted misses normal text. |
| Sidebar heading on sidebar and hover | 6.96, 4.04 | Hover pairing misses normal text if used. |
| Inverse on primary default, hover, pressed | 5.17, 6.70, 8.72 | All meet normal text. |
| Inverse on destructive default, hover, pressed | 4.83, 6.47, 8.31 | All meet normal text. |
| Primary text and brand primary on selected | 14.63, 4.24 | Brand primary misses normal text. |
| Disabled text on default and disabled action text on disabled background | 2.56, 3.21 | Exemption applies only when inactive. |
| Low, moderate, high red, critical and high orange text on respective backgrounds | 6.81, 6.84, 5.91, 6.80, 6.88 | All meet normal text. Confirm red versus orange per frame. |
| Low, moderate, high red and critical bases on respective backgrounds | 3.15, 3.07, 4.41, 6.80 | Meet 3:1. First three miss normal text. |
| Information text and base on information background | 8.01, 4.75 | Both meet normal text. |
| Default, strong, outline and focus borders on white | 1.23, 1.48, 4.76, 5.17 | First two fail as sole required boundaries. |
| Dark focus on sidebar and hover | 7.02, 4.07 | Both meet 3:1. |
| Selected fill on white and sidebar hover on sidebar | 1.22, 1.72 | Insufficient alone if a 3:1 state cue is required. |
| Chart cyan, green and amber on white | 3.68, 3.30, 3.19 | Meet 3:1 for graphics but miss normal text. |

Leave all source colours unchanged. Confirm actual backgrounds, opacity, text sizes, focus geometry and independent state cues in the browser. These calculations establish no accessibility approval. All 20 visual checks remain pending.

### F03.3 and F03.4 — Complete and approved

- **Typography and multilingual fonts.** All 21 styles map to 105 properties. Sizes and line heights use px, weights are unitless and percentage tracking is divided by 100 for em. Data/Metric stays 32px with 40px leading. The separate 40px dashboard preference awaits component review. Hindi and Bengali body styles retain 16px/28px.
- [Local font sources, attribution and licences](../frontend/src/assets/fonts/README.md) cover three Google Fonts WOFF2 subsets under SIL OFL 1.1. FontTools verified upright Inter Latin (variable, exposed at 400–700), Devanagari and Bengali Regular 400 and sample character coverage. Tests check the local URLs and file digests. Browser loading, mixed-script fallback, shaping, wrapping and translated heading weights remain open. Select one type recipe per element during F03.5 because Tailwind Merge can retain competing recipes.
- **Dimensions and layout.** All 39 measurements use px, including zero and the 1px standard and 2px focus widths. All 22 layout definitions match, with 11 direct references to literal spacing values. Only column count is unitless. At the 1440 × 1024 reference, the 12-column grid spans 1128px and public content spans 1312px. Adapt to available desktop space. Collapsed padding and reflow, admin geometry, 20px table/chart padding, header constraints and component radii still need frame checks.
- **Verification.** All 41 tests passed in seven files (33 previous and eight new). ESLint and Prettier passed. TypeScript and Vite passed after retrying with build-cache write access. All eight production files matched their previous SHA-256 hashes. No new stylesheet is imported. The protected token checksum is unchanged, implementation approval remains false and all 20 visual checks are pending. This was the pre-integration baseline.

### F03.5 — Global CSS and Tailwind theme

Complete and approved. The temporary design-system preview replaces the starter interface. Technical verification covered six desktop viewports, and ChatGPT reviewed all 12 screenshots. Phase A implements 169 original specifications through 253 CSS properties, with 44 automated tests passing. Five contrast concerns and 20 visual checks remain pending. Approval covers the foundation only. Full Figma parity and accessibility compliance remain unverified.

- The layered CSS entry loads the four token files, Preflight, local fonts, base rules, theme bridge and utilities. The production bundle contains 253 unique properties covering 169 specifications. All 55 semantic colours have inline theme mappings. The preview uses 21 separate type recipes and variable-backed dimensions. Tailwind scans application TypeScript and excludes tests and setup. No test-only utility was found in the bundle.
- All 44 tests passed (41 previous and three integration tests). TypeScript, Vite, ESLint and Prettier passed. Palette grouping uses ES2023-compatible code. Chrome caught a Preflight font conflict and a missing favicon request, both resolved. Final preview checks showed no console or network errors.
- In headless Chrome on Windows at 1×, the body used Inter 16/24 with zero margin and border-box sizing. The metric stayed 32/40 at 700. Local Noto Sans Devanagari and Bengali rendered the samples at 16/28 over two lines. The merged copy action kept Inter 600 at 14/20, inverse text, 8px/16px padding, 8px radius, a 1px coloured border, distinct hover and pressed colours and a visible 2px keyboard outline. Keep one recipe per element and hint border lengths.
- Checked all collections and both sidebar states at 1024, 1280, 1366, 1440, 1600 and 1920px by 1024px. No page overflow, clipping, overlap or uneven outer margins observed. At 1440px available width, the specimen measured 248px sidebar, 1192px workspace and 1128px content with 12 × 72px columns and 24px gutters. A 15px scrollbar reduced workspace and content to 1177px and 1113px. Screenshots are local under `frontend/test-results/f03-5/`.
- The contrast review above still applies. This fixture uses primary or secondary text and distinct selection and focus cues. Mixed-script fallback, translated heading weights, frame comparisons and visual approval remain open. The eight protected documents, false implementation flag and 20 pending visual checks are unchanged. No Figma extraction or production shell work occurred.

### F03.6 — Logos, icons and illustrations (complete and approved)

The owner approved the technical implementation and visual review of all eight screenshots across six verified desktop widths.

F03.6.1 supplied [88 SVGs](ASSET_MANIFEST.json). All paths, byte counts, SHA-256 digests, XML safety checks and exported dimensions passed. The five unrelated ZIPs were moved to the owner-designated backup directory with matching hashes. The unchanged manifest records the original handoff status. See the [implementation plan](F03_IMPLEMENTATION_PLAN.md#f036-asset-mapping) for mappings and rights.

- The Assets collection displays seven logo variants, the separate symbol, 68 icons and 12 illustrations. The header uses the dark-background logo. The symbol supplies the compact mark and favicon. Its exact master-node identity remains unconfirmed.
- All 50 tests passed in nine files (44 existing and six new). TypeScript, Vite, ESLint and Prettier passed. No dependency or token changes. The 169 specifications, 253 CSS properties, five contrast concerns and 20 open visual checks are unchanged.
- Installed Chrome at 1x and 1024px height displayed all 88 assets at widths 1024, 1280, 1366, 1440, 1600 and 1920px. Reducing the collection gap to the existing 16px token kept the preview label on one line. After rebuilding, all widths passed overflow, containment, overlap and proportion checks. No console or network errors were observed. Local screenshots are in frontend/test-results/f03-6/assets-{width}.png.
- Keyboard activation and visible focus worked at all four icon sizes. Existing English, Hindi and Bengali typography samples fit. Gallery captions are English. Inspected Figma boards 3:8, 7:70 and 11:128 and compared the logo backgrounds and artwork with the preview. The gallery uses its own responsive arrangement. Full Figma parity and accessibility compliance remain unverified.

### F03.7 — Buttons and button variants (complete and approved)

The owner approved F03.7 after technical review and visual review of all four screenshots. Verification covered 252/252 button variants across six desktop widths, with 307 passing tests across the full run and focused rerun. The review accepted the subpixel width differences and stable border geometry described below.

The [button components](../frontend/src/components/ui/buttons/) use the existing typography, colour and dimension tokens and icon registry. The temporary Buttons collection separates interactive examples from inert state matrices. No product actions are connected.

- Inspected Figma board 14:556 and both component sets. Matched all 144 Standard and 108 IconOnly node tuples to the supplied specifications. Loading instances 15:710 and 15:2840 reference LoaderCircle 13:8711, matching the manifest.
- Chrome checked the 252 specimens at 1024, 1280, 1366, 1440, 1600 and 1920px. After adjusting the 1024px gallery columns, no focus overlap, clipping, horizontal overflow or uneven outer margins were detected. Native hover and press matched all 42 size and appearance combinations. Keyboard focus, Enter, Space, loading prevention, reduced motion, icon tint and English, Hindi and Bengali labels were exercised. Four local PNGs and per-width measurements are in frontend/test-results/f03-7/.
- Chrome measured Continue widths about 0.34 to 0.80px below the rounded Figma references for Primary and Outline. Widths follow content. To avoid movement, Secondary paints its pressed border inside the button instead of growing 2px. Disabled outlined buttons retain 2px of transparent border space. The 2px focus outline sits 2px outside the rounded button. Loading may expand a text-only button to fit its indicator.
- The full run passed all 50 prior tests and 255 new tests. Two focus assertions initially selected label spans. After targeting the native button, all 257 button tests passed in a focused rerun. Build, ESLint and formatting passed.
- Disabled text retains the supplied low-contrast pairing (3.21:1) only for inactive controls. Local Hindi and Bengali faces provide regular weight only. Screen-reader behavior and broader visual parity remain unverified. The five contrast concerns, 20 pending visual checks and unresolved master-symbol identity remain open.

### F03.8 — Input fields and form components (complete and approved)

Final approval covers all 18 families, 144 configurations and three targeted corrections. Earlier browser verification covered six desktop widths. Both corrected 1440px screenshots received visual approval. The combined inventory of 462 tests comprises 307 previously passing tests and 155 form tests that passed after corrections. No fresh full-suite run was performed for this checkpoint.

The [form controls](../frontend/src/components/ui/forms/) cover all 18 families. Grouped read-only inspection of [board 17:2727](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=17-2727) confirmed 144 configurations. The [inventory](../frontend/src/pages/design-system/formInventory.ts) preserves their node IDs and axes. The temporary Forms collection separates inert specimens from seven interactive demos for authentication, message and URL checks, screenshot selection, reporting, history filters and profile preferences.

- The initial run covered 307 existing tests and 154 new tests (461 passed). The new tests include one case per configuration and checks for unique IDs, feedback, refs, React Hook Form submission, keyboard behavior, validation and file handling. After moving the shared hook for Fast Refresh and refining date and select behavior, the 154 form tests, affected lint and formatting checks and production build passed.
- Installed Chrome rendered all 144 specimens at 1024, 1280, 1366, 1440, 1600 and 1920px desktop widths. Sample bounds, principal fills and strokes, visible icon counts, wrapping and page overflow were checked against the inspected variants. Both focused switches intentionally stay 40px high instead of 44px. The other 142 specimen boxes matched the reference sizes. Focus did not move the tested control rows.
- Chrome checks included password visibility, OTP editing with a leading zero, URL rejection, search clearing, radio and switch changes, local drag/drop validation, long filenames and removal. Keyboard selection and Escape worked. The Bengali menu opened above the trigger near the bottom of the viewport. English used Inter and the Hindi and Bengali runs used their local Noto faces. Eight screenshots and per-width reports are local under frontend/test-results/f03-8/.
- Reference widths apply only to specimens. Native date formatting follows the browser, and the helper now directs users to the displayed format. The impossible 31 Feb 2026 error sample uses an empty invalid field with guidance. The browser supplies the textarea resize handle and dashed upload border spacing. Counters reflect actual text length. No full visual parity or accessibility compliance is claimed.
- Targeted visual correction at 1440px. Figma 18:6894 styles the placeholder as selected. The showcase intentionally selects Phishing instead. The controlled select test verifies that both the trigger and form value follow the parent. Figma 18:7626 shows an empty disabled radio. Mixed-state styling is now limited to checkboxes because Chrome also matches unselected radio groups with :indeterminate. All 155 form tests, build, lint and formatting passed. Only selection-1440.png and verification-and-language-1440.png were regenerated.
- Upload checks are local convenience checks only. No file is uploaded or stored publicly. URL input never opens links. The OTP, password strength examples and status messages provide no authentication, security assessment or backend results. The five contrast concerns, 20 pending visual checks, regular-only multilingual fonts and unconfirmed master-symbol provenance remain open.

## F03.9 — Cards & Content Components · Complete and approved

Read-only inspection of [00.9 — Cards & Risk Indicators](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=33-13591) confirmed **18 families and 66 cards**. The requested family counts also sum to 66. The owner confirmed the revised total of **114** across both tasks. No 67th card was identified. The [gallery inventory](../frontend/src/pages/design-system/cardInventory.ts) records each source node.

The [cards](../frontend/src/components/ui/cards/) reuse indicators, buttons, form controls, icons and illustrations. Selection, disclosure and checklist changes are local. Other actions give simulated feedback. Evidence renders as text. The six static skeletons are available for F03.15. The original Base illustration and ScanResult gauge are optional and hidden by default. Focus and selected borders use an inset stroke to keep geometry stable. Disabled and loading actions use disabled controls. Natural widths and line breaks vary with content. Repeated source copy was adapted for severity, availability, translations and long examples. No known reputation warning does not establish safety.

## F03.10 — Risk Indicators & Status Components · Complete and approved

The [six families](../frontend/src/components/shared/risk/) cover **48 configurations** and were implemented first for reuse by F03.9. Whole scores from 0 through 100 use Low 0–29, Moderate 30–59, High 60–79 and Critical 80–100 for presentation only. Missing, nonnumeric, fractional, nonfinite and out-of-range values give Unknown and N/A without a coloured score fill. High uses the board’s orange. Both original red and orange token families remain intact. Standalone source badges repeat “Low risk” across severities. Labels now match severity and grow to fit. Gauge arcs use radius 76 and rounded 10px strokes. The unavailable track uses a 4px dash and gap.

### Shared verification for F03.9 and F03.10

- The full suite passed all 601 tests before refinement, including the previous 462 and 139 new tests. Build, lint and formatting passed.
- Installed Chrome at 1024, 1280, 1366, 1440, 1600 and 1920px rendered 114 specimens at each width. No observed specimen overlap, horizontal overflow, missing artwork or console/network errors. Keyboard checks covered selection, disclosure, action feedback, language selection, task completion and reset.
- Targeted review at 1440px replaced repeated status labels with Scheduled, In progress, On time, Due soon and Overdue. Evidence highlights now use Delivery update, Reply today, Pay to unlock, Send your PIN and Parcel reference. All ten source badges use Clock, so the examples describe timing. All five ScanResult variants preserve the intentional 40px score-to-track gap (12px card spacing, 20px reserved label row and 8px progress spacing). Only `risk-indicators-1440.png` was refreshed. The 139 affected tests, build, lint and formatting passed. Final screenshot approval covers all 24 families and 114 configurations, including the refined examples.
- Nine review screenshots and measurements are local under `frontend/test-results/f03-9-10/`. Comparison used original nested properties and representative Figma screenshots. Full visual parity and accessibility compliance remain unverified.
- Five contrast concerns, 20 pending visual checks, regular-only Hindi and Bengali fonts and unconfirmed master-symbol provenance remain open. Approved progress at the F03.10 checkpoint was 10/18 (55.6%).

## F03.11 — Navigation Components · Complete and approved

From clean main at `758694a`, the [navigation components](../frontend/src/components/ui/navigation/) cover 20 reusable families and 102 configurations from [board 00.8](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=17-6583). The [gallery inventory](../frontend/src/pages/design-system/navigationInventory.ts) includes four additional User/Admin × Expanded/Collapsed AppShell references for a total of 21 families and 106 specimens. These are temporary compositions only. The production shell, routing, authentication and authorization remain out of scope.

- Read-only comparison covered nested geometry, visible layers, icon swaps, text and reference styling. The approved 24px overrides apply to composed Dashboard and Admin Overview (standalone 20px), AccountMenu Profile (20px) and the first inbox Flag (16px). Typed sizes use the existing Icon component. The profile-image specimen reproduces the source Image glyph. A local image can be supplied with initials fallback.
- The PublicHeader specimen retains 1296px at reference size. The separate public content maximum remains 1312px. The dashboard topbar is 72px high and the public header is 80px. Narrow windows reduce public padding and allow wrapping. Focus strokes use outlines to preserve geometry. Long account names retain their full accessible names.
- Controlled selection and collapse, named icon controls, tooltips, breadcrumb disclosure and local notification updates use native buttons. Anchored disclosures use Tab, Escape, outside dismissal and focus return. The existing LanguageSelect supplies its own listbox. Open topbar samples show inert placement references until interaction switches to live controls. All demo data is local.
- Chrome at 1024, 1280, 1366, 1440, 1600 and 1920px showed all 106 specimens without detected overlap, page overflow or missing artwork. Checked icon centring, 12px row gaps, panel bounds and keyboard dismissal. At 1024px additional checks covered short sidebar scrolling, mixed scripts, long names, read updates, language selection and stable focus bounds across 47 controls. Screenshots and measurements are ignored under `frontend/test-results/f03-11/`.
- The initial full run passed 718 of 719 tests. The expected family-count array omitted the shell group. All 601 existing tests passed in that run. The corrected navigation suite passed all 118 tests in a separate run, bringing the combined passing inventory to 719. Build, lint and formatting passed after corrections. No second full-suite run.
- Final visual approval covers all 106 configurations across 21 families (20 reusable navigation families and one temporary AppShell reference family), with six desktop widths verified. Phase C is complete. Approved progress at the F03.11 checkpoint was 11/18 (61.1%). Five contrast concerns, 20 visual checks, regular-only multilingual fonts and uncertain master-symbol provenance remain open. No claim of complete Figma parity or WCAG compliance.

## F03.12 — Tables, Filters & Pagination · Complete and approved

The [table components](../frontend/src/components/ui/tables/) cover nine families and 19 configurations on [board 00.10](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=43-17967). Read-only comparison included nested form controls, records, badges and row states. The Data collection preserves the five source scans and both report and rule pairs. Another 123 deterministic fictional records exercise all 26 pages. Search descriptions and categories are illustrative. Actions give local feedback only.

- Shared semantic columns keep headers aligned with 48px composed rows despite differing source widths. The standalone header and rows retain 28px height. Focus outlines preserve geometry. Tables fit their containers and have a keyboard-focusable horizontal scroll region for narrow widths. Working pagination uses 40px controls instead of the static text line. The toolbar reuses SearchField, Select and Button. Compact risk and status badges use the approved components.
- Sort direction is exposed on column headers. Missing scores stay unavailable and sort last. Applying a new filter resets the page. Empty data and no filter matches have distinct messages.

## F03.13 — Charts & Data Visualization · Complete and approved

The [charts](../frontend/src/components/ui/charts/) and [shared data states](../frontend/src/components/shared/data/) cover eight families and 13 configurations. The [inventory](../frontend/src/pages/design-system/dataInventory.ts) records all 32 original nodes across the two tasks. The Data collection loads Recharts on demand. Its daily counts, distribution and paginated records are independent illustrative examples. The 30-day and 90-day datasets are local examples.

- The reference week uses 24, 40, 32, 58, 46, 70 and 62 scans. The 560×220 plot uses linear segments, a 3px stroke, five gridlines, a light blue area and 36px bars at reference size. All bars use the source blue, including tied maxima. Tick labels follow the rendered points or bar centres and thin out for longer ranges. Daily values are available through arrow-key tooltips, screen-reader text and an expandable list.
- The visible distribution and hidden legacy layer disagree. The seven-day example consistently derives segments and summaries from Message 64 (50%), URL 40 (31.25%) and Screenshot 24 (18.75%), totalling 128. URL uses the approved cyan chart and legend token in place of the separate teal vector fill. The ring shrinks at narrower widths. Zero counts never generate a fabricated slice. No Figma changes were made.

### Shared F03.12 and F03.13 verification

- All 741 tests passed in the combined run. Build and formatting passed. After lint identified a mixed component and helper export, column helpers moved to `recordColumns.tsx`. All 22 affected tests and the affected lint, build and formatting checks passed.
- Installed Chrome at 1024, 1280, 1366, 1440, 1600 and 1920px showed aligned columns and no detected page overflow. Checked sorting, page boundaries, combined filters, no results, range changes and keyboard tooltips. Narrow-container checks included mixed Bengali and Hindi text and local table scrolling. All five screenshots received final visual approval with no blocking issues. They remain excluded from Git under `frontend/test-results/f03-12-13/`.
- Final technical and visual approval covers all 17 families and 32 configurations. F03 is 13/18 complete (72.2%). Phase D remains in progress. Five contrast concerns, 20 pending visual checks, regular-only multilingual fonts and uncertain master-symbol provenance remain open. Full visual parity and accessibility compliance remain unverified.

## F03.14 — Modals, Dropdowns & Notifications · Complete and approved

Read-only inspection of [00.11](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=52-18061) covered seven families and 22 configurations. The [Feedback collection](../frontend/src/pages/design-system/FeedbackGallery.tsx) pairs inert references with a simulated playground. Existing Select, AccountControl and NotificationControl provide the dropdowns, including the original menus and navigation items. A separate dismissible presentation preserves the board's larger read and unread notices.

The native dialog opens on the safe action, contains focus, locks background scrolling and restores the opener. Escape, close and backdrop cancel. Delete and Discard use destructive buttons. Cancel scan and Sign out retain primary buttons. Only explicit confirmation invokes the callback. The owner closes on success, pending actions lock and rejection permits retry. Toasts queue until dismissed. Warning and error announcements use alert, other messages use status.

## F03.15 — Shared States & Skeletons · Complete and approved

[00.12](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=55-18188) supplied four families and 13 configurations. The [inventory](../frontend/src/pages/design-system/feedbackInventory.ts) maps all 35 nodes. SharedState reuses the data surface and extracted two-line skeleton. The earlier illustrated cards and card skeletons have different geometry and remain unchanged. Nine actions call local handlers. No saved items and Settings success omit actions. Processing has no numeric value. The reference half-track moves only in the live example when motion is allowed.

### Combined verification and differences

- Started from clean main at `40ce62b`. The combined run passed all 741 previous tests and 32 of 33 new tests. After correcting the unread accessible name, all 33 feedback tests passed separately. Build, lint and formatting passed, including checks after corrections.
- Installed Chrome at 1024, 1280, 1366, 1440, 1600 and 1920px showed no specimen overlap or page overflow. The toolbar uses tighter gaps and hides counts at narrower widths. The dialog now reserves a gutter only when a scrollbar was present. Affected widths showed zero horizontal shift on recheck. Exercised keyboard containment, Escape, focus return, confirmation, dropdowns, dismissal, retry, reduced motion and Hindi and Bengali dialogs. No console or network errors observed.
- All 35 English specimens matched reference outer dimensions at 1440px. Narrower panels allow wrapping and natural height. Existing semantic text and border tokens approximate unbound board neutrals. IconButton uses the approved X in place of the text glyph. The backdrop is an implementation treatment. Live-region semantics were tested without a screen reader.
- Local evidence in `frontend/test-results/f03-14-15/` includes `modals-1440.png`, `notifications-1440.png`, `shared-states-1440.png`, `shared-states-1024.png` and `live-modal-1024.png`. Final technical and visual approval covers 11 families, 35 configurations, five reviewed screenshots and six desktop widths. The 774 passing tests span two runs (741 existing and 33 new). Phase D is complete with 15/18 F03 tasks approved (83.3%). Five contrast concerns, 20 pending checks, regular-only multilingual fonts and uncertain master-symbol provenance remain open. Full parity and accessibility compliance remain unverified.

## F03.16 and F03.17 — Layout and showcase · Complete and approved

The [layout primitives](../frontend/src/components/ui/layout/) support public, authentication, dashboard and admin compositions. The Layout collection adds [interactive examples](../frontend/src/pages/design-system/LayoutGallery.tsx) using the existing temporary workspace, controls and local fixtures. Run `npm run dev` in `frontend/` and choose Layout. Production displays a minimal ScamShield heading until application work is authorized.

## F03.18 — Final audit · Complete and approved

See the [coverage matrix, verification results and discrepancy register](F03_FINAL_AUDIT.md). Final review approved all three screenshots under `frontend/test-results/f03-final/`. Evidence covers nine new layout primitives, 11 showcase collections, six verified desktop widths and 778 passing tests across runs. The 20 protected checks, five contrast concerns and previously documented limitations remain open. F04 has not started.

## F04–F06 — Complete and approved

- F04 adds routing, shared public and authentication layouts, user and administrator workspaces, role guards, page titles, scroll handling and navigation. The showcase remains development-only.
- F05 implements all eight public pages, the 12 feature examples, FAQ search and topics, quiz feedback, policy navigation and simulated contact submission.
- F06 adds a single fictional login flow, mandatory demo admin verification, user registration, onboarding, recovery preview, expiry and confirmed logout. No backend, delivery, persistence or real authorization.
- The full suite passed 788/788 tests including 10 new cases. Build passed. React lint findings in the session timer and submission handler and a locale formatting issue were corrected. After corrections, 10/10 affected tests passed along with lint, formatting, build and session checks. Chrome verification covered six desktop widths. All six screenshots passed final visual review without blocking issues.
- See the [implementation notes](F04_F06_IMPLEMENTATION.md) for route behaviour, comparison results, the six local review screenshots, adaptations and remaining limitations. Existing F03 exceptions remain open. At the F06 checkpoint, F07–F13 destinations were placeholders.

## F07–F09 — Implemented and visually approved

- F07 adds the dashboard, notifications and four scanners. F08 adds illustrative analysis, localized explanations, actions and feedback. F09 adds session history, comparison, management and privacy-reviewed export.
- All 799 tests passed in the full run, including 11 new cases. Build, lint and formatting passed. After fixture, comparison and draft-reset adjustments, 21 affected tests passed along with TypeScript, targeted lint and formatting.
- Chrome checks covered 1024, 1280, 1366, 1440, 1600 and 1920px. All nine screenshots passed visual review, including the updated inline evidence highlights and comparison indicators. The images remain in the ignored `frontend/test-results/f07-09/` directory. See [coverage, adaptations and limitations](F07_F09_IMPLEMENTATION.md). All earlier exceptions remain open.

## F10–F12 — Implemented and visually approved

- Reporting & Community adds private draft, consent, tracking, fictional feed and insights. Learning Centre adds lessons, quizzes, practice, saved resources and session progress. Profile & Settings adds local editing, preferences, help and simulated security and account actions.
- The full suite passed 819/819 before the final visual refinements. After timing corrections, 19/19 affected tests, build, lint and formatting passed. Chrome sampled six widths and all three languages.
- See the [42 reference mappings](FIGMA_MAPPING.md#f10f12-workspace-routes) and [combined implementation record](F10_F12_IMPLEMENTATION.md) for shared integrations, verification, 15 review images and open limitations. The owner approved all 15 sampled screens, including both final refinements. Community Overview now uses workspace scrolling to prevent clipping, an approved deviation from the nested Figma viewport. The Account Security back link fits one line at 1024px. Chrome checks at 1024 and 1440px, 10/10 targeted tests, build, lint and formatting passed. The other 13 approved screenshots were preserved. F13 was unstarted at that checkpoint.

## F13–F16 — Complete and visually approved

- F13 Administrator Panel and F14 Shared States & Modals are approved. All 22 admin references and 36 shared boards are mapped. Decisions, consent, role checks, settings and audit history are local simulations.
- F15 Multilingual & Accessibility is approved with documented coverage limits. The 969 paired Hindi and Bengali entries extend existing resources. English fallbacks remain. Keyboard, contrast, font and reflow checks are sampled.
- F16 Frontend Testing & Design Comparison recorded six desktop widths, narrow reflow, retained F08–F12 decisions and [25 review images](F13_F16_IMPLEMENTATION.md#screenshot-index). The initial full run passed 829/830. The timed-out deep-link case passed in a 10/10 route rerun. Follow-up checks passed 58/58 and 35/35. Build including TypeScript, lint and formatting passed. The initial main bundle triggered a size warning.
- Targeted refinement kept rule actions on one line at 1024px and reflowed them at 320px. Improved validation focus, associated errors, translations and announcements. Chrome checked all three languages and an offline production switch. Updated four review PNGs, added Bengali rule validation and preserved the other 20. The two-worker full run passed 832/832, including the deep link. Build with TypeScript, lint and formatting passed. The separate localization chunk brought main JS from 612.64 to 283.66 kB. Preloaded JS plus main now totals 647.90 kB before route chunks. The original warning threshold is unchanged and no chunk exceeded it.
- [Combined record](F13_F16_IMPLEMENTATION.md) includes scope, comparisons and retained limitations. All five updated screenshots passed external review. The owner approved F13–F16 for one combined Git checkpoint. F17 was unstarted at that checkpoint.

## F17 — Backend Integration Preparation · Complete and externally approved

- [Implementation and backend handoff](F17_IMPLEMENTATION.md) records the approved F16 baseline, mock selection, proposed service contracts, disconnected HTTP client, backend responsibilities and limitations. All workflows remain local simulations.
- Service tests passed 18/18 and the full suite passed 850/850. Build, TypeScript, lint, formatting and focused Chrome checks passed. Main JavaScript grew by 0.41 kB (0.24 kB gzip). The owner authorized the final frontend checkpoint after external architectural review.
- At the F17 checkpoint, backend development, real AI and OCR integration, and production deployment had not started. Full-stack completion and production readiness remain open.

## Approved high-level frontend roadmap

This list preserves the original phase order. Completion is recorded in the individual task entries above.

- F00 — Development Environment Setup.
- F01 — Project Initialization.
- F02 — Project Documentation & GitHub.
- F03 — Design System Implementation.
- F04 — Global Layout & Navigation. Complete and approved.
- F05 — Public Website. Complete and approved.
- F06 — Authentication. Complete and approved.
- F07 — User Dashboard & Scanners.
- F08 — Scam Analysis Results.
- F09 — Scan History.
- F10 — Reporting & Community. Implemented and visually approved.
- F11 — Learning Centre. Implemented and visually approved.
- F12 — Profile & Settings. Implemented and visually approved.
- F13 — Administrator Panel.
- F14 — Shared States & Modals.
- F15 — Multilingual & Accessibility.
- F16 — Frontend Testing & Design Comparison.
- F17 — Backend Integration Preparation.
