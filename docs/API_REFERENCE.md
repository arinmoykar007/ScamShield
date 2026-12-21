# HTTP API reference · v1.0.0

## U33 Groq pilot exception

The [owner-only CLI grant](B24_DEPLOYMENT.md#u33-owner-only-groq-grant) provides a separate Groq-only eligibility path for the explicitly approved unverified member with MFA. The server also checks current security epoch, role, Groq allowlist and admin policy. It accepts only multi-provider scoring consent for this grant. There is no public grant API and no change to the email verification flag.

## U32 multi-provider scoring · disabled by default

Use the authenticated eligibility check below and explicit per-scan `scoringConsent: "multi-score-v1"` for automatic provider selection. Each provider requires its own verified account allowlist. Older consent remains Gemini-only. No client provider selection is accepted. Only reduced clauses or URL structure codes are eligible. Accepted assessments use `ai.status=scored`, `method=ai-scored` or `ai+reputation` and suffix `+ai.1`. Uncertain or unsupported results cannot replace the rules. A generic `scoring_fallback` discloses local scoring without provider details.

Admin health includes `providers` with daily reservations, rolling minute counters, cooldown seconds, last validated success, last recovery (epoch milliseconds), latency and sanitized failures. These are application observations. They do not measure the provider's total remaining allowance.

## U31 extension · disabled by default

Authenticated `GET /api/v1/scans/ai-eligibility` returns an `eligible` boolean for displaying consent. The server checks the verified account, server allowlist and admin policy again on submission. Eligibility does not guarantee a provider result. `POST /api/v1/scans` accepts optional `scoringConsent: "gemini-score-v1"` for this submission only. This path takes precedence over older AI fields and cannot retry through them. Reputation consent remains independent.

Gemini receives reduced clauses for messages, email subject/body or reviewed OCR text. URL requests supply structural codes only. The response uses `ai.status=scored`, `ai.classification`, `ai.modelScore` and `method=gemini` or `gemini+reputation`. The final score can exceed the model score when a separately authorized Google listing imposes its floor. `scoring_fallback` identifies local assessment after ineligibility, unavailability or a rejected model result. No consent means no scoring call. Historical summaries keep the rule version suffix `+gemini.1` only for accepted predictions.

## v1.2.0 local candidate delta

The API prefix remains `/api/v1`. Existing authenticated `POST /scans` inputs work without external consent. Use the existing session and CSRF protections. Optional fields are top-level and omitted by default.

| Field | Meaning |
| --- | --- |
| `aiConsent: true` | Legacy indicator ordering only, subject to configuration and policy |
| `contextConsent: "minimized-text-v1"` | Separate contextual contract for text, currently unavailable through application routes |
| `reputationConsent: "public-domain-prefix-v1"` | Permits an eligible URL root prefix lookup, never the full URL |

The analysis includes `reputation`. A locally confirmed `listed` result imposes an 80 floor. `no_match` means no exact threat match. `unknown` includes skipped or non-enforceable results. `unavailable` covers failed or unconfigured lookups. The last three leave structural points intact. Invalid JSON or unsupported media cannot yield a clean verdict. Older clients should tolerate additional fields.

`POST /scans/ocr` takes a consented PNG or JPEG, up to 4 MiB, 8 megapixels and 5,000 pixels per side. Review extracted text before analysis. `GET /admin/health` requires an administrator and reports recent provider state and latency. A configured but untested service is `configured_unprobed`. No new public test route was added.

Use `/api/v1` on the website origin. Local live Vite serves `http://localhost:5173/api/v1` and the local API listens on port 4000 by default. In production the browser uses [the Vercel origin](https://scamshield-tau-rust.vercel.app). Only the health probes are intended for direct Render access.

The tables use paths relative to that base. Replace `{id}` with the identifier returned by the relevant list. [Route registration](../backend/src/app.ts) and the [OpenAPI generator](../backend/src/core.ts) are authoritative for request schemas. With the local API running, inspect them in PowerShell.

```powershell
$spec = Invoke-RestMethod http://localhost:4000/api/v1/openapi.json
$spec.paths.PSObject.Properties.Name
$spec.paths.'/scans'.post.requestBody | ConvertTo-Json -Depth 24
```

## Conventions

- Use JSON except for OCR uploads. Ordinary JSON bodies are limited to 32 KB. Follow strict field names, types and enum values. Unknown properties can fail validation.
- Writes require an allowed Origin. Browsers manage the session cookie. For a pending or active session include the current CSRF proof in `X-CSRF-Token` on mutations. Replace it after rotation. Never log session responses.
- Member routes require an active session. A challenge alone cannot open them. Admin routes also require the operation's permission. Guest-accessible routes are identified below.
- Successful reads typically return JSON. A 204 response has no body. Paged results commonly contain `page`, `pageSize`, `total` and `items`.
- Application errors include `code`, `requestId` and sometimes `errors` with field code arrays. Example subset: `{"code":"validation","requestId":"synthetic-request"}`. A proxy may fail before an application response exists.

| Status             | Client handling                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------------- |
| 400, 413, 415, 422 | Check syntax, size, media type and field constraints.                                                     |
| 401, 403           | Refresh identity, check required authentication, origin, CSRF or permission.                              |
| 404, 409           | Check ownership, expiry or stale state. Refresh before acting.                                            |
| 429                | Back off. OCR may already be busy.                                                                        |
| 501, 503, 504      | A capability, dependency or upstream may be unavailable. Retain user input and avoid blind write retries. |

## Probes and identity

| Method and route                                                                      | Contract                                                                                                                              |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| GET `/health` · GET `/ready`                                                          | Public. Liveness returns `{"live":true}`. Readiness returns `ready` with 200 or 503.                                                  |
| GET `/auth/current` · GET `/auth/delivery`                                            | Public. Guest identity is `{"stage":"guest"}`. Delivery availability is separate from login.                                          |
| POST `/auth/register`                                                                 | Guest. Submit name, email, password, confirmPassword and acceptedTerms set to true. Starts a member session.                          |
| POST `/auth/login`                                                                    | Guest. Email, password and optional remember choice. Response stage is active or challenge.                                           |
| POST `/auth/challenge`                                                                | Pending session. Submit the second-factor code to rotate into an active session.                                                      |
| POST `/auth/logout` · POST `/auth/extend`                                             | End the current session or extend an eligible session. Logout can be called as a guest.                                               |
| GET `/auth/sessions` · DELETE `/auth/sessions/{id}`                                   | List browser sessions or revoke an owned session.                                                                                     |
| POST `/auth/recover` · POST `/auth/resend` · POST `/auth/verify` · POST `/auth/reset` | Guest-accessible email flows. Unavailable in this deployment.                                                                         |
| POST `/auth/password`                                                                 | Current and new password plus applicable proof. Invalidates sessions.                                                                 |
| POST `/auth/totp/setup` · POST `/auth/totp/enable` · POST `/auth/totp/disable`        | Protected enrollment, verification or eligible member removal. Administrator MFA is mandatory. Keep all enrollment responses private. |

## Scanners

**POST `/scans`** accepts `language` (en, hi or bn), `input` and optional `aiConsent` set to true only on explicit opt-in. Omit consent otherwise. Text must contain non-whitespace and be at most 5,000 characters.

```json
{
  "language": "en",
  "input": { "kind": "Message", "text": "Send your OTP immediately" }
}
```

Illustrative response subset with zero-based UTF-16 offsets and exclusive end positions:

```json
{
  "kind": "Message",
  "status": "Completed",
  "score": 93,
  "severity": "Critical",
  "ruleVersion": "b28.9-v2",
  "evidence": [
    { "label": "Urgent language", "match": "immediately", "points": 28 },
    { "label": "Sensitive information", "match": "OTP", "points": 65 }
  ],
  "highlights": [
    { "start": 14, "end": 25, "evidenceIndex": 0 },
    { "start": 10, "end": 13, "evidenceIndex": 1 }
  ]
}
```

Full results also include an ID, date, reasons, explanation, safety plan, AI status, structural findings and persistence state. A null score means Unknown. URL results are partial. The [frontend adapter](../frontend/src/services/analysis.ts) checks that every span matches the submitted content.

| Input kind | Additional requirements                                                                                                     |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| Message    | Plain text                                                                                                                  |
| Email      | Valid sender up to 254 characters and nonblank subject up to 200. Offsets include the formatted From and Subject lines.     |
| URL        | Complete HTTP or HTTPS URL without embedded credentials, spaces or backslashes                                              |
| Screenshot | Reviewed transcript with `reviewed` true. Include the returned attachment reference only for unchanged, unexpired OCR text. |

**POST `/scans/ocr`** uses multipart fields `file`, `language` and `consent` (string true). Submit one single-page PNG or JPEG up to 4 MiB, 5,000 pixels per dimension and 8 million pixels total. A complete or partial result includes text, confidence and a short-lived attachment reference. An unavailable result may report disabled, empty or low_confidence. Allow manual correction before POST `/scans`.

### Pending v1.1.0 clarification

The live client omits `aiConsent`. Existing requests and success shapes remain compatible. The candidate uses rule version `v1.1.0-rules.1` before any policy suffix. The response subset above describes v1.0.0.

For `POST /scans/ocr` the candidate distinguishes 413 (byte limit), 415 (unsupported format), 422 with `image_too_large` (decoded limits), 429 (busy or throttled), 503 with `ocr_failed_resource` (resource failure or suspected termination) and 504 (recognition timeout). Other failures may still use 503 with `ocr_failed`. Clients should also handle the existing unavailable response and network timeouts. A failed extraction never supplies a risk score.

## History and dashboard

| Method and route                                  | Request or result                                                                     |
| ------------------------------------------------- | ------------------------------------------------------------------------------------- |
| GET `/dashboard`                                  | Counts, activity, risk breakdown and recent summaries                                 |
| GET `/history`                                    | Paged summaries. Filters include query, type, risk, stars, from, to and sort.         |
| GET `/scans/{id}`                                 | Owned retained summary, signals and plan                                              |
| POST `/scans/{id}/feedback`                       | `choice` of helpful, inaccurate or unclear. Success returns 204.                      |
| POST `/history/bookmark` · POST `/history/delete` | Unique `ids` (1–100). Bookmark also requires `bookmarked`.                            |
| POST `/history/compare`                           | Exactly two distinct IDs. Returns their comparison data.                              |
| POST `/history/export`                            | Choose ids or filters, format csv or json, details boolean and includeOriginal false. |

## Reporting, learning and member services

| Method and route                                                  | Request or result                                                                                                                                                 |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST `/reports`                                                   | Title (3–120), description (10–2,000), category, platform, processingConsent true, publish boolean and optional owned evidenceId. Returns 201 with id and status. |
| GET `/reports` · GET `/reports/{id}`                              | Own report list or detail                                                                                                                                         |
| GET `/community` · GET `/community/insights`                      | Moderated projections or aggregates. Publication requires review.                                                                                                 |
| GET `/learning/modules` · GET `/learning/lessons/{id}`            | Module list or lesson reading                                                                                                                                     |
| GET `/learning/bookmarks` · POST `/learning/bookmarks`            | Read saved item keys or update id and saved boolean                                                                                                               |
| POST `/learning/lessons/{id}/complete` · GET `/learning/progress` | Record completion or read activity and achievements                                                                                                               |
| GET `/learning/quiz/{id}` · POST `/learning/quiz`                 | Fetch prompts and choices. Submit moduleId and a complete answers array of id and numeric choice for grading.                                                     |
| GET `/learning/simulation` · POST `/learning/simulation`          | Fetch scenarios. Submit decisions with id, choice and indicator indices for grading.                                                                              |
| GET `/account/profile` · PATCH `/account/profile`                 | Read profile or update supported name, first, last and phone fields                                                                                               |
| GET `/account/preferences` · PATCH `/account/preferences`         | Read or update preferences. Reducing history retention can remove stored summaries.                                                                               |
| POST `/account/export` · DELETE `/account`                        | Sensitive account operations require proof. Deletion also requires explicit confirmation.                                                                         |
| GET `/notifications` · PATCH `/notifications`                     | List notices or update ids and unread boolean                                                                                                                     |
| GET `/support` · POST `/support`                                  | List tickets or submit subject, description, category and emailConsent                                                                                            |
| GET `/support/{id}` · POST `/support/{id}/reply`                  | Read a ticket or append text                                                                                                                                      |

## Administrator services

[Admin routes](../backend/src/admin/) return restricted projections. Sensitive writes use password and second-factor proof with a reason and a route-specific change. User status uses an action instead. There is no public bootstrap endpoint.

| Method and route                                                               | Purpose                                                   |
| ------------------------------------------------------------------------------ | --------------------------------------------------------- |
| GET `/admin/overview` · GET `/admin/analytics` · GET `/admin/health`           | Operational summaries, aggregate trends and System Health |
| GET `/admin/users` · GET `/admin/users/{id}` · POST `/admin/users/{id}/status` | Inspect accounts or suspend/restore with a reason         |
| GET `/admin/audit`                                                             | Paged audit events                                        |
| GET `/admin/reports` · GET `/admin/reports/{id}` · POST `/admin/reports/{id}`  | Review, publish eligible projections, reject or remove    |
| GET `/admin/lessons` · POST `/admin/lessons`                                   | Inspect or edit lesson publication and content            |
| GET `/admin/support` · GET `/admin/support/{id}` · POST `/admin/support/{id}`  | Triage support and respond                                |
| GET `/admin/rules` · POST `/admin/rules` · POST `/admin/rules/{id}`            | List, draft and govern supplemental literal rules         |
| GET `/admin/feedback` · POST `/admin/feedback/{id}`                            | Review retained scan feedback                             |
| GET `/admin/settings` · POST `/admin/settings`                                 | Inspect or update application policy                      |
