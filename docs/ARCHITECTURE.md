# ScamShield architecture

## v1.3.0 scoring pipeline

The API validates the scanner-specific input and calls the shared deterministic rules (`v1.2.0-rules.4`). Evidence offsets refer to the original input. The server processes screenshot pixels with Sharp and Tesseract, including optional whitespace splits for tall images. A user reviews the transcript before scoring. The same text engine handles multilingual messages, emails and reviewed screenshots.

The backend combines three sources of evidence.

- Rules establish an independent baseline. The text engine connects requests across nearby clauses, distinguishes solicitation from warnings and avoids counting repeated signals twice.
- After separate consent and server-side eligibility checks, the [provider pool](../backend/src/scans/pool.ts) tries providers in configured order. The deployed default is Groq → Gemini → Cloudflare → OpenRouter → deterministic rules. Web scans always skip Cloudflare. Only the [four fixed synthetic examples](../backend/src/scans/cloudflare.ts) can exercise its isolated adapter. The first valid assessment wins. The [validator](../backend/src/scans/scoring.ts) checks source references, evidence categories, point totals and unsafe downgrades. Rejected responses, timeouts and exhausted quotas allow the next eligible provider or the baseline.
- Opted-in eligible URL roots use a fixed Google v5 endpoint. Four SHA-256 bytes select candidates. The full 32 bytes must match locally for a listed verdict. An enforceable match sets a floor of 80. Other outcomes preserve the original score.

Daily reservations are atomic in MongoDB. Rolling limits, cooldowns, concurrency gates and recent health observations are per process. New scans reconsider the highest eligible provider after recovery without background generations. Admin health separates transport outcomes from assessment acceptance and fallback. Only Groq is active for the restricted pilot. Four-provider failover and priority restoration were verified in simulations. The pool clips attempts to the remaining 13-second AI deadline and skips attempts with insufficient time before reserving quota. [Verification scope](TESTING_AND_EVALUATION.md#production-smoke-tests).

[Start locally](../README.md#start-scamshield-on-windows) · [API](API_REFERENCE.md) · [Storage](DATABASE.md) · [Controls](SECURITY_AND_PRIVACY.md)

## A live request

```mermaid
flowchart LR
  B["Browser · React workspace"] -->|HTTPS| V["Vercel · static frontend"]
  B -->|Same origin /api/v1| P["Vercel · Node proxy"]
  P -->|Verified origin header| E["Render · Express"]
  E --> S["Sessions and route guards"]
  S --> R["Scan routes"]
  S --> M["Member and administrator routes"]
  R --> D["Shared detection rules"]
  R --> O["Local OCR child process"]
  M --> A[("Atlas · MongoDB")]
  R -->|Optional summary| A
  S --> A
```

The browser receives static assets from Vercel. [Routing](../frontend/vercel.json) sends API calls through a [function](../frontend/api/proxy.ts) before SPA fallback. It pins the upstream, replaces inbound proxy credentials and forwarding headers, forwards cookies and CSRF data, and preserves separate cookie responses. The API checks the shared origin proof and visitor address. Only liveness and readiness are public directly on Render.

Locally, live Vite proxies requests to Express. Default development mode can instead use simulated services. Use the live build for deployments. Render builds from the repository root because the backend imports shared TypeScript from the frontend, including scan rules and learning content.

## Identity and authorization

[Session routes](../backend/src/auth/sessions.ts) rotate opaque browser sessions after login and again after any required challenge. The server checks the session digest, expiry, account epoch and eligibility. Active sessions unlock member routes. Administrator routes additionally check role permissions, and sensitive operations require fresh proof. The dedicated first administrator uses a terminal-only flow, a permanent database guard and a transaction. See [security boundaries](SECURITY_AND_PRIVACY.md).

## From input to evidence

```mermaid
flowchart TD
  I["Choose message, email, URL or screenshot"] --> Q{"Screenshot?"}
  Q -->|Yes| T["Extract with consent or type manually"]
  T --> U["Review and correct transcript"]
  U --> V["Validate input and language"]
  Q -->|No| V
  V --> N["Normalize text and map original offsets"]
  N --> C["Context rules and link structure"]
  C --> W["Strongest finding per family and capped total"]
  W --> A["Apply eligible reputation and validated AI or keep rules"]
  A --> H["Evidence spans, risk band and safety plan"]
  H --> X["Live results"]
  H -->|Retention enabled| Y["Owner-scoped summary"]
```

1. [Live editors](../frontend/src/live/Scans.tsx) submit typed inputs through the [service adapter](../frontend/src/services/analysis.ts). The [API](../backend/src/scans/engine.ts) validates again. Email includes the sender, subject and body for display. Sender-domain claims receive a separate check.
2. [Shared analysis](../frontend/src/features/scans/analysis.ts) normalizes selected full-width characters and whitespace while mapping evidence to the original UTF-16 positions. URL spans are masked during text matching so a path word does not count as a separate instruction.
3. Signals cover pressure, credentials, identity, payment, prizes, links and earnings. Context distinguishes requests from warnings and searches nearby text for related threats or inducements. Repeating a word cannot stack points within its family. A strong link can reduce the contribution of correlated pressure.
4. Contributions stop at 100. Low is 0–29, Moderate 30–59, High 60–79 and Critical 80–100. Insufficient input can return a null score and Unknown. Reputation covers only eligible domain roots. No destination is opened.
5. [Scan routes](../backend/src/scans/routes.ts) attach any published supplemental literal matches at zero additional points. A release suffix identifies that policy. The adapter validates the returned spans against the original, then displays the server score. A saved summary cannot reconstruct the original highlights.

## Screenshot branch

[Upload handling](../backend/src/scans/ocr.ts) checks consent, authentication, capacity, byte signature, MIME type and image dimensions. One OCR job runs at a time per process. The [worker](../backend/src/scans/ocr-worker.cjs) uses Sharp to prepare pixels and Tesseract.js with bundled English, Hindi and Bengali models, selected language first. A recognition timeout limits resource use.

The client distinguishes unavailable extraction from empty or uncertain text. A successful response carries the editable transcript and a ten-minute signature bound to the user and text. Corrections or expiry cause the editor to omit the attachment reference. The user can still submit reviewed text. The score reflects the submitted text, so recognition errors can change the result.

### v1.1.0 candidate changes

The server still owns the score. A separate browser experiment did not establish compatibility with the deployed script policy, which does not permit WebAssembly compilation. Browser workers and models are not packaged in the frontend. The candidate keeps authenticated upload, existing progress and cancellation, a single killable OCR child and a 20-second recognition budget. No external OCR service receives the image.

After rotation, images taller than 1,800 pixels with a height-to-width ratio above 1.8 fit inside 1,200 × 2,700. Other images retain the 1,800 × 1,800 bounds. A small Hindi- or Bengali-selected image can be enlarged by up to 25% with rounding. The grayscale stage inverts predominantly dark images. Tall images split only at a clear horizontal gap near the middle. At most two non-overlapping bands run sequentially in one worker. This avoids duplicate overlap lines and preserves intentional repetitions. The reported confidence is the lower of the nonempty bands. No suitable gap means a single pass.

Screenshot upload, transcript confirmation and optional external analysis are independent choices.

## Provider boundaries

[Assistance](../backend/src/scans/assist.ts) uses minimized clauses or URL structure. Raw images stay out of AI requests. The Groq pilot grant does not qualify a member for other providers. See [security boundaries](SECURITY_AND_PRIVACY.md) and [deployment settings](B24_DEPLOYMENT.md).
