# ScamShield overview

**Permanent design rule.** Backend integration must not unnecessarily change the approved frontend design. Data sources may differ, but presentation components should remain consistent.

Use shared presentation with separate data adapters where practical. Verify the live route against its mapped frame and document security or API constraints before approving a visual difference.


ScamShield aims to help people recognize potential scams, understand why something looks suspicious and choose safer next steps.

## Available today

The React and Vite frontend defaults to the approved session-only demo. Explicit live mode connects the member and administrator workspaces to the Express API through a same-origin proxy. The design system is available at `/design-system` in development. [B21–B23](B21_B23_IMPLEMENTATION.md) covers startup, verification, functional differences and outstanding review. No production deployment has started.

## Planned user experience

| Area | What people will be able to do |
| --- | --- |
| Scan | Analyze messages and emails, check suspicious URLs against reputation sources or upload a screenshot. Optical character recognition (OCR) will extract text from images. |
| Understand | Review an explainable risk score, see highlighted urgency, impersonation, payment and credential requests and get personalized safety recommendations. |
| Revisit | Find previous checks in scan history. |
| Participate | Report suspected scams and learn from anonymized community awareness posts. |
| Learn | Explore the learning centre, take quizzes and practice with a scam simulator. |
| Manage an account | Sign in, use a dashboard, update a profile and adjust settings. |
| Administer | Use a dedicated admin panel for administrative work. |
| Choose a language | Use the interface in English, Hindi or Bengali. |

During early interface development, sample results must be clearly labeled as simulated. Genuine detection and persistent history require future implementation.

## Interpreting results

Scores indicate risk and have no established statistical interpretation as fraud probabilities. Low risk cannot guarantee safety. Show unknown or unavailable analysis separately. Explain the evidence and limitations of automated guidance so readers understand that conclusions can be wrong. Scoring weights and thresholds require validation before adoption.

## Architecture and delivery

The frontend comes first. The [frontend guide](../frontend/README.md) documents installed tooling. F17 prepares service contracts and integration boundaries. Backend implementation falls outside F00–F17.

- Node.js and Express use MongoDB with Mongoose. HttpOnly session cookies, origin validation, CSRF, ownership and server permissions protect private records. Scan history is opt-in and excludes originals. OCR uploads are transient.
- Rules remain available to ordinary users. Server-side Tesseract OCR feeds a reviewed transcript into the scanner. Eligible pilot members can opt into validated enhanced scoring. Optional domain reputation checks have separate consent. See [provider boundaries](ARCHITECTURE.md#v120-scoring-pipeline).
- Vitest and headless Chrome exercise the local app with isolated MongoDB replicas. Prior Atlas verification was limited to authorized connectivity and reads. The live development server uses the operator's configured database.

## Planned authentication and privacy

Users and administrators share a login. The backend verifies roles and directs regular users to their dashboard. Administrators must complete two-factor authentication before accessing admin functions. Provision the initial administrator through an authorized backend process. Public administrator registration is prohibited. Every admin API must enforce server-side authorization and reject unauthorized access. Client route guards and visibly simulated authentication provide no production authorization.

Possible production choices include opaque sessions, secure cookies with appropriate HttpOnly and SameSite settings, and TOTP for administrators. Prefer same-origin API access. Cross-origin deployments require explicit credential handling, restricted CORS and appropriate CSRF protection.

Treat messages, URLs and screenshots as untrusted data. Never follow instructions embedded in scanned content. Avoid executing or automatically opening suspicious links. Future server-side URL analysis must guard against SSRF and unsafe redirects. Validate upload types and sizes on the server and enforce limits. Store uploads privately outside publicly served folders.

Keep credentials and private keys out of code, frontend environment variables and bundles. Authorize access to each private history record. Minimize retention, keep sensitive content and credentials out of logs and share only anonymized community information. Private scans must stay out of public reports.

## Desktop design and quality

Use the original logo, navy sidebar, light workspace and blue primary actions. Reuse controls and keep typography, borders, spacing and alignment consistent. Adapt to laptop and desktop widths around the 1440 × 1024 reference. Proposed test widths are 1024, 1280, 1366, 1440, 1600 and 1920px. These are test cases only. Mobile layouts are outside current scope.

Apply the following preferences only to the intended components.

- Keep the extracted 32px metric. Use 40px Bold for important dashboard statistics where approved.
- Give designated category cards full-width blue actions. Align horizontal information labels left and actions right.
- On designated bar charts, use readable labels, horizontal gridlines, slender blue bars and a green highlight for the highest bar.

All 20 [visual checks](design-system/VERIFICATION.md) remain open. Compare actual interactions and original frames, including sidebar changes, missing elements, overlap, gaps, padding, alignment, clipping, overflow, duplicate UI, table and chart sizing, focus movement and overlay positioning.

## Languages and accessibility

Organize translations by language and support switching between English, Hindi and Bengali. Follow the [typography specifications](design-system/TYPOGRAPHY.md) for Inter, Noto Sans Devanagari and Noto Sans Bengali respectively. Check script fallback, wrapping and content-driven heights to avoid clipping.

Target WCAG 2.2 AA where applicable. Use semantic HTML, accessible form labels, meaningful button and icon names, keyboard navigation and visible focus. Make status and risk information available to screen readers and pair colour with text or other cues. Test contrast and interactions before claiming compliance.

See [development progress](DEVELOPMENT_PROGRESS.md) for verified milestones and [Figma mapping](FIGMA_MAPPING.md) for planned screen locations.
