# Security and privacy boundaries

## v1.3.0 production boundaries

Only the authorized Groq pilot remains enabled. Preserve allowlists, administrator and operator-pilot MFA, separate per-scan consent, input minimization, evidence checks and atomic quotas. Ordinary-user AI enrollment remains deferred pending trustworthy age and location evidence. Google linking is hidden and live verification is incomplete. Leave both Google client IDs unset in production. Linking alone cannot grant access or change email verification. Basic OAuth testing status cannot isolate a single tester.

Gemini remains disabled under audience and unpaid data restrictions. Cloudflare stays synthetic-only pending written clarification of property-wide card-processing restrictions and any necessary health-data permissions. OpenRouter remains disabled after upstream capacity limits, pending eligibility and free-route verification. No paid fallback.

Keep the repository private. The owner declined rotation of the exposed development OAuth client secret and Resend key. Neither is used for this release. Revoke or replace exposed credentials, confirm the earlier Gemini revocation and complete the publication review below before any public release. Email delivery remains unconfigured.

## v1.2.0 release-delta review

Local regression and code review covered production proxy authentication, member ownership filters, CSRF, MFA, admin denial, input limits, throttles, OCR worker bounds and provider fallback. Consent to upload a screenshot or review a transcript grants no external processing permission. The server checks authorization independently of per-scan consent. Neither minimization nor consent overrides provider terms.

Treat submitted clauses as untrusted data. Reject unsupported claims and unsafe risk reductions. The restricted Groq pilot requires an approved account ID, independently established ownership and adult eligibility, a revocable operator grant for the unverified member and fresh MFA. The grant leaves email verification unchanged. Administrator MFA remains mandatory.

**Open credential risk.** The owner declined rotation of an exposed Resend key. Delivery remains disabled. Disabling delivery does not revoke the credential or prevent independent use. Revoke it before enabling email and assess provider activity. Keep the repository private pending the existing publication checks below. Do not replace the production encryption key with a development value.

This focused review does not establish complete assurance or constitute independent penetration testing.

[Architecture](ARCHITECTURE.md) · [Data model](DATABASE.md) · [Verification scope](TESTING_AND_EVALUATION.md)

Use fictional content when demonstrating the app. Do not submit passwords, codes, real financial details or third-party personal information. A user can type confidential material even into a field labeled “description”.

## Access controls

| Boundary            | Implemented control                                                                                                                                                                                                                 | What it does not establish                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Password            | [Argon2id](../backend/src/auth/security.ts) hashes passwords. Password changes invalidate existing sessions.                                                                                                                        | Knowing an email address is insufficient for recovery. Hosted email recovery is unavailable.                    |
| Session             | An opaque cookie is HTTP-only, SameSite Strict and Secure in production. The database stores a digest. The API checks expiration, account epoch and suspension.                                                                     | A valid cookie alone does not authorize every action.                                                           |
| Login               | Default active sessions last 15 minutes or one hour with the longer option. An enrolled factor creates a five-minute challenge before session rotation.                                                                             | A pending challenge cannot access member data.                                                                  |
| MFA                 | The TOTP secret is encrypted with AES-256-GCM. The accepted time step is advanced atomically. Eight recovery codes are stored as digests and consumed individually where permitted.                                                 | A recovery code is not a universal substitute for fresh administrator proof.                                    |
| Authorization       | Member queries scope records by owner. The server checks [administrator grants](../backend/src/auth/admin.ts) and proof for sensitive changes. Public sign-up has no role or operator identity input.                               | Hidden navigation is not a security boundary.                                                                   |
| First administrator | [Terminal-only bootstrap](../backend/src/auth/bootstrap.ts) requires authorized database access, an unused identifier, exact production confirmation and verified TOTP. Account, singleton guard and audit changes commit together. | Operator-established identity does not prove mailbox ownership. Ordinary promotion still requires verification. |

Production login checks require an eligible, unsuspended administrator with TOTP and either verified email or the immutable operator-established status. The dedicated identity remains subject to the same challenge and role checks. No enrollment material belongs in a demo or issue.

## Transport, abuse and secrets

- [Configuration](../backend/src/config.ts) separates development and production database names, requires a production Atlas SRV address, rejects unsafe TLS options and requires a canonical HTTPS origin. Keep certificate validation enabled.
- The [Vercel function](../frontend/api/proxy.ts) supplies server-side origin proof. The [API boundary](../backend/src/core.ts) checks origin, session and CSRF requirements. Do not expose private server settings through frontend build variables.
- Strict schemas, size limits, upload checks, rate limits and OCR concurrency limits constrain requests. Ordinary throttles use process memory and reset on restart. External AI usage reservations are persisted separately.
- Use separate database access for each environment. Keep server encryption material separate from proxy credentials. Losing encryption material can make existing MFA enrollment unusable. Avoid dumping environments, requests or screenshots into diagnostics.

## What leaves the browser

1. Live analysis sends submitted content through the proxy to the backend. Server-side OCR requires explicit upload consent. Uploaded bytes and extracted text are processed transiently. Manual entry avoids sending an image but still submits the transcript.
2. Immediate results include matched text. [History](../backend/src/scans/history.ts) retains selected summary fields under the user's retention policy. Original text and screenshots are excluded. Summary labels can still disclose sensitive context. Handle downloads and printed results as private.
3. Reports and support tickets are independent stored submissions. Publication choice and moderation gate the limited community projection. Do not assume that disabling history removes these records.
4. The opted-in Groq pilot can send minimized text or URL structure for scoring. Do not submit private, sensitive or confidential information. Screenshots are never AI inputs. Gemini and OpenRouter remain disabled.
5. Separate reputation consent permits a four-byte hash prefix for eligible domain roots. A prefix can reveal a guessable domain. The backend checks full hashes locally and never opens the submitted URL. A no-match cannot establish safety.

## Before making the repository public

Email verification and email-based recovery remain restricted while delivery is disabled. Revoke and replace the exposed Resend key before reuse.

Visibility remains blocked pending owner confirmation that the previously exposed Gemini key has been revoked. A disabled integration does not invalidate a leaked credential. Confirm acceptance of historical Git author metadata, public infrastructure references, Figma link access and redistribution rights for exported graphics and branding. Font and Lucide notices are present. There is no repository-wide license. Do not infer permission to redistribute from file availability.

The focused local review of tracked files and reachable Git history found no confirmed embedded credential. Pattern scans cannot prove absence from history, external copies or provider logs. If a historical secret is confirmed, revoke it first and review cleanup separately before publication. Do not rewrite releases or tags without approval.

## Assurance limits

This document describes implementation and earlier tests. It is not an independent penetration test, compliance assessment or guarantee of security. Free hosting can experience cold starts, memory pressure and service interruption. TTL removal is asynchronous. Provider logs, backups and actual production permissions were not inspected during B29. Use the [operator guide](B24_DEPLOYMENT.md) for deployment boundaries.
