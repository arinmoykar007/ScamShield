# Security and privacy boundaries

## v1.2.0 release-delta review

Local regression and code review covered production proxy authentication, member ownership filters, CSRF, MFA, admin denial, input limits, throttles, OCR worker bounds and provider fallback. Consent to upload a screenshot or review a transcript grants no external processing permission. The live client omits AI consent. The contextual provider remains disconnected for real content. Neither redaction nor consent overrides provider terms. A future change requires eligibility review and separate localized disclosure.

In synthetic contextual tests the prompt treats clauses as data. Server checks reject unsupported evidence and model-selected scores. These controls reduce injection risk without proving immunity. English, Hindi and Bengali domain-consent copy explains that prefixes may identify public domains. Only eligible roots are hashed. The request forbids redirects and uses a fixed HTTPS destination. The submitted URL is never fetched. Negative results preserve structural evidence.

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
- Strict schemas, size limits, upload checks, rate limits and OCR concurrency limits constrain requests. Ordinary throttles use process memory and reset on restart. Optional Gemini usage reservations are persisted separately.
- Use separate database access for each environment. Keep server encryption material separate from proxy credentials. Losing encryption material can make existing MFA enrollment unusable. Avoid dumping environments, requests or screenshots into diagnostics.

## What leaves the browser

1. Live analysis sends submitted content through the proxy to the backend. Server-side OCR requires explicit upload consent. Uploaded bytes and extracted text are processed transiently. Manual entry avoids sending an image but still submits the transcript.
2. Immediate results include matched text. [History](../backend/src/scans/history.ts) retains selected summary fields under the user's retention policy. Original text and screenshots are excluded. Summary labels can still disclose sensitive context. Handle downloads and printed results as private.
3. Reports and support tickets are independent stored submissions. Publication choice and moderation gate the limited community projection. Do not assume that disabling history removes these records.
4. Gemini is disabled. The optional consent path sends indicator metadata, not raw messages or screenshots, and cannot change the score. Email delivery and external reputation are unavailable. URL structure checks do not fetch the submitted site.

## Before making the repository public

The v1.1.0 candidate removes the unavailable AI checkbox. Local transcript confirmation grants no external consent. The OCR path still sends the image to the application's backend only after explicit upload consent.

Visibility remains blocked pending owner confirmation that the previously exposed Gemini key has been revoked. A disabled integration does not invalidate a leaked credential. Confirm acceptance of historical Git author metadata, public infrastructure references, Figma link access and redistribution rights for exported graphics and branding. Font and Lucide notices are present. There is no repository-wide license. Do not infer permission to redistribute from file availability.

The focused local review of tracked files and reachable Git history found no confirmed embedded credential. Pattern scans cannot prove absence from history, external copies or provider logs. If a historical secret is confirmed, revoke it first and review cleanup separately before publication. Do not rewrite releases or tags without approval.

## Assurance limits

This document describes implementation and earlier tests. It is not an independent penetration test, compliance assessment or guarantee of security. Free hosting can experience cold starts, memory pressure and service interruption. TTL removal is asynchronous. Provider logs, backups and actual production permissions were not inspected during B29. Use the [operator guide](B24_DEPLOYMENT.md) for deployment boundaries.
