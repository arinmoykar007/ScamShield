# F17 — Backend Integration Preparation

F17 passed external architectural review and completes the F00–F17 frontend demo roadmap. Implementation began on `main` at `8c56dfbb8316f7c2afe5bf4e004df840173537d8` (18 commits, clean start). The [F13–F16 record](F13_F16_IMPLEMENTATION.md) and previous demo, visual, editorial and accessibility limitations still apply. Backend integration preparation is complete. Backend development, real AI and OCR integration, and production deployment have not started. This milestone covers the frontend demo only. The full product is not production-ready.

## Runtime boundary

[SessionProvider](../frontend/src/context/SessionProvider.tsx) creates one set of [local services](../frontend/src/services/local.ts) per mounted session provider. The existing [AuthService](../frontend/src/services/demo.ts) still simulates authentication, including fictional identities and a fixed challenge. Session state, notices, history, member data and fictional administrator data stay in memory. Existing session resets still clear or seed the repository. No credential, token or new browser storage is used.

The [repository](../frontend/src/features/scans/repository.ts) receives the existing fixture factories, scorer and administrator action function. Scanner and useAdmin obtain these operations through the existing context. Client-side role checks only control the demo. Existing local reducers, forms, static content, export handling and language resources remain in place.

Leave both Vite variables unset for the default demo. The only explicit mode is `VITE_SERVICE_MODE=mock`. Any other value or any definition of the reserved `VITE_API_BASE_URL` causes a configuration error at service creation. Vite settings are public. Never place secrets in them. No server URL is assumed.

## Proposed service inventory

[contracts.ts](../frontend/src/services/contracts.ts) defines the proposed `BackendServices` application boundary. Each operation accepts a typed request and optional AbortSignal and returns a promise. Page queries carry page and pageSize, with items and total in the result. No endpoint paths, wire formats, server handlers or live adapters are implemented. The current synchronous simulations do not implement these asynchronous interfaces.

| Proposed service | Working local source | Proposed request and result mapping |
| --- | --- | --- |
| IdentityService | demo.ts and session context | Login, registration and current or extended session use Session. Verification, recovery, second factor, logout, device listing and revocation require server challenges and session ownership. |
| DashboardService | Repository rows, dashboard summaries and notices | Overview returns risk totals, daily activity and recent ScanSummary rows. Page through Notice data without icon props and change unread state for selected IDs or all. |
| AnalysisService | Scanner, local preview and [analysis.ts](../frontend/src/features/scans/analysis.ts) | ScanRequest carries message or literal URL text, email sender, subject and body, or reviewed screenshot text. Optional consented upload returns Attachment metadata. Extraction returns text with completion status or failure. AnalysisResult retains Scan score, severity, status and evidence, with language, explanations, recommendations and UTF-16 highlight ranges into the original reviewed source. Plans and feedback use the result ID. |
| HistoryService | Repository and existing filter, comparison and export helpers | Search, date, type, risk, sort and bookmark filters return paged summaries. Detail and two-ID comparison use Scan. Save, bookmark and delete use explicit scopes. Export returns rows for the existing renderers. Originals require explicit confirmation. |
| CommunityService | Member drafts, private reports and separate community feed | Evidence upload returns metadata. Submission requires processing consent and keeps publication choice separate. PrivateReport tracks status and revisions. PublicReport uses only feed fields. Reactions, flags and aggregate insights stay separate from private submissions. |
| LearningService | Learning modules, activities and local quiz and simulator scoring | Module and lesson reads, saved IDs, completion and Activity records feed progress and awards. Assessment choices or decisions yield scores and explanatory feedback. |
| AccountService | Member profile, preferences and support tickets | Profile and preference patches cover scanner, privacy, notification, language and accessibility choices. Security, email, password, second factor and account actions require future identity checks. Files use attachment IDs in ticket and profile data. |
| AdminService | Administrator model, sample entries, useAdmin and local logs | Section queries return paged Entry records and details. Reasoned actions cover users, report moderation, analysis investigations, rules, feedback, learning and tickets. Separate operations cover overview, analytics, health, Log pages, roles, permissions and settings. |

## Transport and migration

[http.ts](../frontend/src/services/http.ts) is disconnected from the application. A future adapter must inject an approved base URL and transport, choose a fixed relative path and validate unknown responses with a decoder. The client accepts HTTPS or loopback HTTP for development, encoded query parameters, JSON or multipart bodies and GET, POST, PUT, PATCH and DELETE. It requests same-origin credentials, no caching and no redirects. A 204 supplies undefined to the decoder. Keep sensitive data out of paths and queries. Submitted URLs are payload data only.

- ApiError distinguishes configuration, offline, network, cancellation, timeout (15 seconds by default) and invalid responses. Cancellation also covers response reading. A timeout cannot confirm whether a write took effect.
- HTTP 400 and 422 accept field code arrays under `errors`. Map only recognized fields and codes to localized UI messages. Never display raw server errors. Treat 401 as requiring authentication and 403 as denied access. A 429 may supply Retry-After in seconds. Server errors and other HTTP failures remain distinct. There are no automatic retries or mock fallbacks.
- Before enabling a domain, agree on versioned endpoints, payload schemas, identifiers, timestamps, filter values, permission matrix, pagination, error codes and write reconciliation. Implement response decoders and adapters, then connect the relevant hooks with loading, cancellation and error states. Test against agreed fixtures and a controlled server before enabling a separate live mode. Framework, database and providers remain undecided.

## Future server responsibilities

These are requirements for later work. No server protections have been implemented.

- Verify identity, challenges and recovery on the server. Enforce session expiry, rotation, revocation, secure cookie and CSRF policy. Check roles, object ownership and allowed transitions on every request, including exports, evidence access and administrative actions. Never accept a client role as proof.
- Validate inputs independently, including scanner limits, file content, size and type. Isolate uploads, restrict access and expire orphaned files. Rate-limit sensitive operations. Keep credentials, originals and private evidence out of logs. Audit privileged changes with actor, reason, time and outcome.
- Define consent, minimization, encryption, retention and deletion rules for originals, derived data, backups and exports. Separate private tracking from public projections. Require review and anonymization before publication. Verify redactions independently of client flags.
- Treat submitted URLs as untrusted strings. Any future URL inspection requires isolated egress, SSRF controls for DNS, resolved addresses and redirects, and blocking internal, metadata and private targets. No submitted address is visited in the demo.
- Establish consent, redaction, isolation, retention and provider review before AI or OCR processing. Treat extracted text and generated output as untrusted. Preserve manual review, explicit uncertainty and failure states. The existing illustrative scorer and simulated transcription remain unchanged.

## Verification

- Focused service tests passed 18/18 with fake transports. One full Vitest run passed 850/850 across 24 files, including the previous 832 tests. Production build with TypeScript, ESLint and Prettier checks passed.
- Local Chrome production smoke passed member login, all four scanners through results, message highlights, save and history retrieval, member denial at the admin route, administrator challenge and user listing. The harness blocked and counted fetch and XHR attempts, with zero observed. No new screenshots or Figma review.
- Main JavaScript grew from 283.66 to 284.07 kB (90.29 to 90.53 kB gzip). With unchanged localization, Layout and session preloads, initial JavaScript rose from about 647.90 to 648.31 kB (192.40 to 192.64 kB gzip) before lazy route chunks. No loading-speed claim.
