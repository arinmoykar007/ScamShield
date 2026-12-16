# F07–F09 frontend demo

F07, F08 and F09 are implemented and visually approved. All 37 original frames in ScamShield file `QtA9ItN5LsvAzb3telRszF` were inspected read-only for structure, text and dimensions. The five guarded user routes reuse the F04 workspace. Intermediate steps stay inside the route. No scan data goes into navigation state or URLs.

## Reference coverage

| Frames | Route and implementation |
| --- | --- |
| 03.1, 03.1A–C | `/dashboard` shows quick actions, totals, seven-day activity, distribution, recent results and a safety tip. Registration starts empty. The existing sidebar collapses and the loading state precedes the data. |
| 03.2–03.6 | `/scan` offers selection and validated message, email, screenshot and URL forms. |
| 03.7–03.9 | Editable manual or sample text, private content review, language choice, confirmation, timed processing and cancellation. |
| 03.10, 03.10A, 03.12 | `/notifications` shares read status with the topbar. Dismissing all shows the empty state. Offline collection loading, invalid input, rejected images and failed analysis have recovery actions. |
| 04.1–04.5 | `/results` combines overview and type-specific details, original text, risk, evidence, sender and link limitations. |
| 04.6–04.9 | Detailed points, recommendations and session checklist, English/Hindi/Bengali explanation selector, save, export and copyable sanitized summary. |
| 04.10–04.12 | Five severity presentations, partial link checks, insufficient evidence, optional simulated failure at confirmation, retry and session-only feedback. |
| 05.1, 05.1A, 05.2–05.4 | `/history` shows totals, empty actions, search, type, risk, inclusive local dates, sorting, seven-row pagination and bookmarks. View opens the shared result with re-scan. |
| 05.5–05.9 | Exactly two records enable comparison. Bulk actions, filtered or selected export, confirmed deletion and clearing, loading, empty search, unavailable result and bookmark feedback share existing controls. |

## Demo decisions

- The demo login seeds seven fictional records with relative dates. Charts and totals use saved rows instead of the conflicting 128 dashboard scans and 24 pagination records. Unknown contributes to the total and has its own legend entry. Scores follow the same rules as new scans. Small counts use proportional bars and a ring with the existing chart legend. The workspace retains 248/72px sidebar widths, 72px topbar, 32px padding and 1128px content at 1440px. Quick actions and metrics use the tighter reference spacing. Narrow screens stack the recent table and safety tip.
- Session data resets at authentication boundaries and reload. Extending the same session keeps it. Registration creates an empty workspace. Use fictional text only. Scans accept up to 5,000 characters. Screenshot input accepts one PNG/JPEG up to 5 MiB, checks extension, MIME type and browser preview, and releases preview URLs. Only reviewed text reaches the result. No uploads, OCR, URL requests, AI, live reputation, backend or real authentication.
- The first matching phrase in each category counts once in order. Urgency adds 28, sensitive information 34, identity claims 10, payment 32, prizes 18 and web addresses 12. Each addition is limited to the remaining points out of 100. Low spans 0–29, moderate 30–59, high 60–79 and critical 80–100. Failed and insufficient inputs show unknown and N/A. URL results are partial at best. These illustrative substring rules can miss or misinterpret language. Neither scores nor absent matches establish safety or fraud probability.
- Save explicitly to revisit a result. Filters define export scope or select individual rows. CSV quotes cells and neutralizes formula prefixes. Print uses a separate text-only document and the browser’s PDF option where available. Both omit originals unless confirmed after privacy review. Images never export. Clipboard sharing omits identifiers, dates, evidence excerpts and original content.

## Evidence and open work

Full run 799/799, build, lint and formatting passed. After adjustments, 21/21 affected tests, TypeScript, targeted lint and formatting passed. Installed Chrome covered representative views across 1024, 1280, 1366, 1440, 1600 and 1920px, including keyboard selection and multilingual wrapping. Interaction checks included all four scanner types, cancellation, failure and retry, save, pagination, comparison, notifications and clearing. The local CSV download and isolated print payload were checked. The native print dialog and PDF output remain unverified.

The targeted review added underlined inline evidence for every occurrence of detected rules, merging overlaps while preserving literal text. Comparison cells use warning triangles for detected indicators and neutral search icons for absent matches. Unknown remains separate. Scoring and shared logic are unchanged. All 12 affected tests, build, lint and formatting passed. Only `analysis-result-1440.png` and `comparison-1024.png` were recaptured and checked in Chrome. Both refinements passed final visual review.

Nine images are stored under ignored `frontend/test-results/f07-09/`. At 1440px see dashboard, scanner-selection, message-scanner, analysis-result, safety-plan and history. At 1024px see dashboard, screenshot-review and comparison. Filenames end with the width and `.png`.

No known blocking implementation issue. Keep the [F03 audit](F03_FINAL_AUDIT.md) and [F04–F06 limitations](F04_F06_IMPLEMENTATION.md) open, including five contrast concerns, 20 pending visual checks, master-symbol provenance, regular-only multilingual fonts, partial translation, assistive technology testing and unconfirmed full Figma parity. No WCAG claim. Real access control, private storage, server validation, calibrated detection, OCR, reputation and feedback delivery require future work. F10 is untouched.
