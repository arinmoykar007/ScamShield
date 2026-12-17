# F13–F16 frontend implementation

[Screenshot index](#screenshot-index) · [Verification](#verification-and-limits)

## Checkpoint 0 · Baseline

Clean main and live origin/main matched da362c657b42749540ef0cc6f1db27ad5da39ff2 at 17 commits. Earlier limitations in [F03](F03_FINAL_AUDIT.md), [F04–F06](F04_F06_IMPLEMENTATION.md), [F07–F09](F07_F09_IMPLEMENTATION.md) and [F10–F12](F10_F12_IMPLEMENTATION.md) carry forward unless explicitly resolved. F17 is excluded. The latest checkpoint below gives current status.

The existing React router, session, repository, workspace, local assets, CSS tokens, i18next, Vitest and Chrome harness are retained. Direct read-only context and screenshots for 09.1–09.22 inform F13. No duplicate prototype copies needed. Next work covers the admin routes, followed by shared feedback, languages and accessibility, then consolidated verification.

## Checkpoint 1 · F13 Administrator Panel

Implemented the 22 references in frontend/src/pages/admin with App, Workspace, SessionProvider and the existing scan repository. AdminPages dispatches the guarded manifest paths. Details, Editor and Operations share Controls, DataTable, Panel, Stats, form inputs and Dialog. The admin model is seeded only for simulated admin sessions. The route and mutation checks deny members and expired sessions. Reasoned changes replace stable records and append to an in-memory audit trail. Exports contain only selected demo summaries. No member data, scoring, external messaging or real role changes.

| Reference | Node | Path under /admin or state |
| --- | --- | --- |
| 09.1 | 173:18216 | Overview |
| 09.2 | 173:18256 | users |
| 09.3 | 173:18296 | users/:id |
| 09.4 | 173:18336 | reports |
| 09.5 | 173:18376 | reports/:id · consent and redaction |
| 09.6 | 173:18416 | reports/published · flags, archive, remove, restore |
| 09.7 | 173:18456 | analysis |
| 09.8 | 173:18496 | analysis/:id · masked retry, resolution |
| 09.9 | 173:18536 | rules |
| 09.10 | 173:18576 | rules/new or rules/:id · literal tests, approval |
| 09.11 | 173:18616 | feedback and feedback/:id |
| 09.12 | 173:18656 | learning |
| 09.13 | 173:18696 | learning/new or learning/:id |
| 09.14 | 173:18736 | learning/practice, learning/quiz and learning/scenario |
| 09.15 | 173:18776 | support |
| 09.16 | 173:18816 | support/:id |
| 09.17 | 173:18856 | analytics · 7 and 30 days |
| 09.18 | 173:18896 | health · sample incident |
| 09.19 | 173:18936 | audit · filtered summary |
| 09.20 | 173:18976 | roles · locked owner, simulated matrix |
| 09.21 | 173:19016 | settings and profile · policy preview |
| 09.22 | 173:19056 | Inline access, validation, empty, retry, confirmation and editor cancellation |

Initial admin and route tests passed 16/16. Type checking and 6/6 focused admin tests passed after correcting metric typing. Platform aggregates are illustrative and distinct from list counts. Staff permissions are editable examples, not separate logins. Plain text lessons, single-question quiz records, fixed public redaction summaries and audit history replace rich media editing, free-form public publishing and rollback. No service calls or immutable records. Next work covers shared states, localization and browser comparison.

## Checkpoint 2 · F14 Shared States & Modals

36 original boards inspected. No production gallery routes. The following matrix records the component and integration, decision or gap and verification method. Review means source review only. Suite names identify related test files, not exhaustive interaction coverage. Existing inline steps replace redundant overlays. Unsupported service-only events include upload percentages, background queues, retry-after timing and actual delivery. The feedback, scan and member run passed 67/67 including modal suspension, flagging, export cancellation and retained ticket edits. Next work covers F15 languages and access.

| Frame | Node | Reuse and integration | Decision or gap | Method |
| --- | --- | --- | --- | --- |
| 13.1 | 207:18216 | Feedback inventory / all routes | Reuse 00.11 and 00.12 | Inventory |
| 13.2 | 207:18227 | Dialog / confirmations | Suspend earlier dialog, restore focus | Feedback |
| 13.3 | 207:18406 | ToastViewport / history, lessons | Move live workspace toast into flow | Feedback |
| 13.4 | 207:18536 | Note, Notification / workspace | Add connection status | Browser |
| 13.5 | 207:18665 | Button / auth, Dialog | Keep duplicate lock and disabled states | Feedback |
| 13.6 | 207:18737 | SkeletonLines / route fallback | Use SharedState during lazy imports | Feedback |
| 13.7 | 207:18883 | SharedState, Meter / scanner, lessons | Indeterminate scan, actual learning percentages | Scans |
| 13.8 | 207:18995 | Dialog pending / scanner | Lock pending actions. No background service or invented timer | Feedback |
| 13.9 | 207:19101 | DataState / table and charts | Reuse empty views | Tables |
| 13.10 | 207:19231 | SharedState / signup, dashboard, learning | Keep first steps | Routes |
| 13.11 | 207:19341 | Search / catalogue, history, admin | Add admin reset | Admin |
| 13.12 | 207:19434 | Panel / bookmarks, inbox, tickets | Reuse existing empty states | Member |
| 13.13 | 207:19550 | SharedState / all routes | Add render recovery boundary | Review |
| 13.14 | 207:19659 | ConnectionNotice / workspace | Preserve active form on disconnect | Member |
| 13.15 | 207:19773 | Fallback / forbidden, missing | Reuse guards. 429 unavailable without service | Routes |
| 13.16 | 207:19908 | Field, FileUpload / evidence | Reuse type, size and decode feedback | Member |
| 13.17 | 207:19997 | Dialog / scanner, editors | Confirm abandonment of populated input | Review |
| 13.18 | 207:20247 | Dialog / history | Keep exact-two compare and deletion confirmations | Scans |
| 13.19 | 207:20479 | Security / account | Keep acknowledgement and local reset | Member |
| 13.20 | 207:20690 | Dialog / administration | Reasoned decisions, locked role, fictional recheck | Admin |
| 13.21 | 207:21020 | SessionProvider / expiry | Suspend active dialog and resume on extension | Feedback |
| 13.22 | 207:21252 | Security / password and OTP | Existing validation and revocation confirmation | Member |
| 13.23 | 207:21492 | Reporting, ExportPanel / privacy | Add personal export scope confirmation | Member |
| 13.24 | 207:21704 | Fallback / restricted controls | Keep route checks and locked settings | Routes |
| 13.25 | 207:21916 | Scanner / switching | Add discard confirmation | Review |
| 13.26 | 207:22128 | Scanner / simulated extraction | Retain editable text review. No OCR | Scans |
| 13.27 | 207:22337 | Result / partial and failed | Keep separate states and retry | Scans |
| 13.28 | 207:22578 | Result / safety plan | Keep inline explanations and checklist | Scans |
| 13.29 | 207:22798 | ExportPanel / saved results | Keep explicit privacy review. Native PDF unverified | Scans |
| 13.30 | 207:23068 | Card / community | Add local flag reason and cancellation | Member |
| 13.31 | 207:23337 | Practice / quiz and simulator | Keep explicit exit confirmation and resume | Member |
| 13.32 | 207:23606 | Help / support | Confirm request and retain edits on cancel | Member |
| 13.33 | 207:23843 | Result / feedback | Confirm replacement and disable identical submission | Review |
| 13.34 | 207:24054 | Popover / navigation | Retain keyboard dismissal | Navigation |
| 13.35 | 207:24176 | Dialog and controls / focus | Extend trap to form controls | Feedback |
| 13.36 | 207:24202 | Component inventory / all flows | Compare variants and document gaps | Review |

## Checkpoint 3 · F15 Multilingual & Accessibility

Implemented with open coverage. One source inventory found 1,841 candidate strings including data, examples and interface copy. Extended the existing i18next resources, language switch, shared fields, choices, actions, tables, navigation, feedback and pages. Added paired Hindi and Bengali copy including the ten standard quiz questions, choices and feedback. English remains the fallback for missing prose, some composed labels, validation, simulator and lesson text, operational details and announcements. No live translation. Original evidence, typed data and identifiers stay separate. Dashboard weekdays and counts follow locale. Selection lasts for the page session. This is partial localization.

Added document language and title updates, skip links, primary headings, focus handling, reduced motion, contrast corrections and narrow workspace reflow. Preferences still affect specific elements only. Targeted type check and 22/22 language, layout, route and admin tests passed before follow-up copy and contrast edits. Chrome confirmed custom Noto Sans Devanagari and Bengali glyphs on the dashboard, plus fallback glyphs, keyboard language switching and zero transition duration with reduced motion. At 320 CSS px the results table scrolls locally. AA is a target. No screen reader sign-off. Next action is consolidated verification, including checking the footer contrast correction.

### Supporting references

Read-only original handoff context and screenshots for 11.5–7, 9–10, 16, 20, 24–27 and 29 cover identity, fonts, grids, reuse, routes, role boundaries, multilingual safety and acceptance. Review boards 14.2–10, 19–25 and 27 inform the checks below. Prototype references 10.6, 24, 25 and 26 map to demo login, admin navigation, action confirmations and recovery respectively. No duplicate prototype retrieval or Figma edits.

## Checkpoint 4 · F16 Frontend Testing & Design Comparison

F13–F16 are complete and visually approved for the combined Git checkpoint. All five updated screenshots passed external review. Editorial translation, comprehensive accessibility verification and the documented visual differences remain open limitations.

### Functional coverage

| Area | Evidence and results |
| --- | --- |
| Public, onboarding and session | Landing and login in Chrome, Bengali navigation to login, demo user and admin access, simulated code, access denied. Route tests cover deep links, sign-out and session handling. Reused F04–F06 onboarding evidence. |
| Dashboard, notifications, inputs, processing | Chrome dashboard, inbox, scanner selection, message input, processing and result. Scan tests cover email fields, URL restrictions, screenshots, cancellation and failures. Reused F07–F09 browser evidence for email, URL, screenshot review, retries and clearing. No external analysis. |
| Results and history | Chrome found four underlined matches after language switching, preserved literal evidence and 12 comparison icons without table overflow at 1024. Hindi safety checklist, Bengali result and explicit English explanation override exercised. Tests cover saving, filters, bookmarks, comparison, deletion, private export and account resets. Prior print and clipboard limitations apply. |
| Community, learning and settings | Member tests cover report consent, tracking, lesson progress, offline retry, simulator decisions, profile, preference and security controls. Chrome covered report entry, feed preview, quiz answer and exit cancellation, simulator choices, profile and security. Reused F10–F12 approval for unchanged flows. |
| Admin and recovery | Chrome exercised suspension and cancellation, search reset, publication with review, feedback resolution, draft save, ticket assignment, permission verification, rule validation and a literal 25-point match. Audit showed 6 rows after 5 changes including one seed. Offline settings confirmation produced an error and retained the reason after cancellation. Tests deny non-admin and expired sessions, block missing consent and redaction, check locked owner, invalid answers, blank reply and unavailable record. |
| Corrections | Removed duplicate All option by distinguishing All scanners from the filter reset. Gave chart labels a full column and wrapped long labels. Pagination identifies records or reports. Separated hook and validation exports for Fast Refresh. Corrected footer contrast and the implicit explanation language being persisted as an override. Follow-up Chrome runs passed. |

### Targeted final refinement · visually approved

- **F13** The inherited narrow member row gave each action a 132px flex basis. Only the rule editor now uses the wrapping spread row. At 1024 CSS px, Submit for approval measured 165 × 40px on one line in both populated and validation states. All actions retained their order, typography, variants and 40px height. English checks at 640 and 320px showed no document overflow. Buttons move onto additional rows at 320px. Tested literal matching, draft, disable and submission dialogs, cancellation and retained edits with fictional data.
- **F14** Kept the existing dialog stack, cancellation, session, offline, privacy and admin action guards. Shared edits cover localized labels, file guidance and announcements. No new routes or service behavior.
- **F15** Expanded messages.ts from 764 to 969 paired entries for active controls, errors, statuses, countdowns, confirmations, export privacy, history, quizzes and simulator feedback. Reused i18next for interpolation and singular removal copy. Stored values, IDs, raw messages, filenames, reasons and the explicit explanation setting are preserved. Unknown copy falls back to English. Long articles, lesson prose, some composed operational labels and fixtures remain partly English.
- **Accessibility** The editor focuses the first invalid field and uses the shared field error association. Required admin reasons and scanner validation reference their feedback. Localized sort, breadcrumb, notification, file and history names. Chrome checked Hindi sort names and modal focus, Tab cycling, Escape and return to the trigger. Bengali validation used the local script font and the first field's linked error. The sampled solid text contrast scan flagged disabled Previous and the disabled verification reminder only. This is a sample, with the existing screen-reader, zoom and AA limitations still open.
- **F16** The single full run `node node_modules/vitest/vitest.mjs run --maxWorkers=2` passed **832/832** across 22 files in 49.46 s, including the private deep link and new editor and plural tests. No timeout changes or skips. The targeted locale, admin and table run passed 18/18.
- **Focused Chrome regression** After allowing a wider account name at narrow widths, the 320px Bengali editor had no measured internal overflow. Its 288px confirmation fit the viewport. Hindi scanner errors, discard cancellation, export opt-in cancellation, Bengali quiz selection, simulator choices, four literal highlights and default versus explicit explanation languages passed. Production preview loaded the lazy admin editor and switched back to Bengali offline with the typed rule name intact. This is an already loaded session, with no offline installation claim.
- **Production** `npm.cmd run build` including `tsc -b`, `npm.cmd run lint` and `npm.cmd run format:check` passed. Existing lazy routes remain. Static i18next and the paired dictionary now have a separate cacheable Vite chunk. The previous 612.64 kB main file (181.69 kB gzip) became 283.66 kB (90.29 kB gzip). Localization is 200.07 kB (51.10 kB gzip). Including preloaded Layout and session, the entry graph totals about 647.90 kB (192.40 kB gzip) before route chunks. No chunk exceeded the unchanged 500 kB threshold. The larger dictionary increases first-load bytes. Cache reuse is the intended benefit, with no measured speed claim.
- **Evidence** Replaced only index items 8, 18, 21 and 22. Added 25 for Bengali validation. The other 20 PNGs retain their previous SHA-256 hashes. Existing visual differences in the comparison table and editorial and accessibility limits remain. No new Figma inspection.
- **Git** Local main and origin/main tracking ref at da362c657b42749540ef0cc6f1db27ad5da39ff2, 17 commits. This pass touched 27 files including tests, Vite configuration and two records. The combined working tree has 69 changed or untracked files. No staged changes. Protected files, packages and dependencies remain unchanged.

### Verification and limits

The following initial run predates the targeted refinement above.

- From frontend, `npm.cmd test` ran 830 tests in 22 files. 829 passed. The private deep-link case timed out waiting for Scan history during concurrent checks. Unchanged `node node_modules/vitest/vitest.mjs run src/routes/App.test.tsx` passed 10/10 in isolation. No timeout or assertion changed. No second full run. Subsequent targeted Vitest runs with two workers passed 58/58 for routes, locales, scans and feedback, then 35/35 for scans, member flows and locales. Counts overlap.
- `npm.cmd run build` passed including `tsc -b`. Vite reported 1.36 s for bundling. Main JS 612.64 kB, 181.69 kB gzip, above the 500 kB warning threshold. Paired resources load with the application. Admin pages remain lazy. No Lighthouse measurement. `npm.cmd run lint` and `npm.cmd run format:check` passed, followed by ESLint and Prettier checks on later changed files.
- Local Vite and installed headless Chrome via DevTools pipe. Sampled 1024, 1280, 1366, 1440, 1600 and 1920 CSS px on landing, login, dashboard, community, quiz, profile, security, scanner, results, history and the 14 admin views indexed below. Final samples showed no document overflow or missing images. No uncaught exceptions or external HTTP submissions observed in checked flows. Narrow dashboard at 512 CSS px with 2× device scale and 320 CSS px at 1× tested reflow. The full-height image expands the available sidebar height. Physical browser zoom, all narrow layouts and mobile usability remain unverified.
- The initial 764 paired entries in messages.ts supplement the existing locale resources. Tests exercise script presence, key parity and missing-copy fallback. Chrome confirmed Bengali login, dashboard and result, Hindi dashboard, quiz, plan, admin table and modal. Default explanation follows the site while explicit selections persist locally. Remaining English includes long public articles, lesson and simulator content, some admin details, composed status and validation messages, accessible names and some fixture dates. No native-language editorial sign-off.
- Automated browser sampling included visible dialog focus, six Tabs in one modal, Escape and focus restoration, language keys, document language, actual custom fonts, live status text, transition duration and approximate computed solid foreground/background contrast. Landing footer corrected. No sub-4.5 pairs flagged on the rechecked landing or sampled login and dashboard. Disabled Previous measured 2.56 on white. Sample field border #64748B on white is about 4.76:1. This does not cover every background, indicator or interaction. No screen reader session, full keyboard, target-size or focus-obscuration audit. Earlier five contrast concerns and 20 visual checks are not globally closed. No WCAG compliance claim.

### Original visual comparisons

Manual screen-family comparisons use original screenshots and local PNGs. Matching here means comparable hierarchy, grouping, brand treatment and reading order at desktop size. No pixel threshold or exhaustive parity claim. Older filenames refer to frontend/test-results under the respective batch.

| Original | Browser evidence | Assessment |
| --- | --- | --- |
| Landing 61:18216 and login 99:18216 | f04-06 landing-1440 and login-1440, current layout measurements | Compared with approved adaptations. Hero, analysis card and split auth composition persist. Demo controls and guidance add height. Landing image covers the opening viewport. |
| Dashboard 120:18216 | f07-09 dashboard-1440 plus 19–20 below | Compared with approved adaptations. Quick actions, summary, charts and table retain grouping. Local data and translated labels vary. |
| Scanner, results 04 and history 05 | f07-09 scanner-selection, analysis-result and comparison plus current DOM checks | Reused original mapping and approved rendered evidence. No fresh direct visual verification against each original. F08 inline evidence and F09 distinct indicators preserved. |
| 06.1, 07.1, 08.1, 08.3 | 23 below, f10-12 learning-overview, settings-overview and account-security | Compared with approved adaptations. Workspace scrolling replaces nested Figma scrolling. Three complete cards with no internal clipping and a 20px gap before privacy. Security link measured one text line at 1024. Learning and settings retain approved card layouts. |
| 09.1–3, 5, 10, 17 | 1–3, 5, 8, 12 | Compared with unresolved differences. The shared shell uses the final logo, language selector, existing sidebar and roomier panels. Demo reasons, applicable actions and chart controls alter density. Analytics adds a fourth metric and places date controls at the top. Rule preview follows testing. |
| 09.4, 6–9, 11–16, 18–22 | Remaining admin samples, audit and policy navigation | Lists, facts, charts and editors covered by equivalent shared variants. No separate visual sign-off for individual states, permission matrix or policy controls. |
| 13.20 · 207:20690 and shared feedback | 15–18, 22 and existing feedback tests | Compared with differences. Shared dialog uses neutral title, cancellation, confirm and inline reason in place of the board's individual icon and title treatments. Other variants covered by component equivalence or source review per matrix. Loading and every failure variant were not individually visually verified. |

### Screenshot index

Local review only. The 25 PNGs under frontend/test-results/f13-16 are ignored. Links require the local workspace. Widths are CSS pixels.

1. [admin-dashboard-1440](../frontend/test-results/f13-16/admin-dashboard-1440.png)
2. [users-1440](../frontend/test-results/f13-16/users-1440.png)
3. [user-detail-1024](../frontend/test-results/f13-16/user-detail-1024.png)
4. [moderation-1440](../frontend/test-results/f13-16/moderation-1440.png)
5. [review-1024](../frontend/test-results/f13-16/review-1024.png)
6. [analysis-1440](../frontend/test-results/f13-16/analysis-1440.png)
7. [rules-1440](../frontend/test-results/f13-16/rules-1440.png)
8. [rule-editor-1024](../frontend/test-results/f13-16/rule-editor-1024.png)
9. [feedback-1440](../frontend/test-results/f13-16/feedback-1440.png)
10. [learning-1440](../frontend/test-results/f13-16/learning-1440.png)
11. [ticket-1024](../frontend/test-results/f13-16/ticket-1024.png)
12. [analytics-1440](../frontend/test-results/f13-16/analytics-1440.png)
13. [health-1440](../frontend/test-results/f13-16/health-1440.png)
14. [roles-1024](../frontend/test-results/f13-16/roles-1024.png)
15. [admin-confirm-1024](../frontend/test-results/f13-16/admin-confirm-1024.png)
16. [restricted-1024](../frontend/test-results/f13-16/restricted-1024.png)
17. [empty-users-1440](../frontend/test-results/f13-16/empty-users-1440.png)
18. [validation-rule-1024](../frontend/test-results/f13-16/validation-rule-1024.png)
19. [dashboard-hi-1440](../frontend/test-results/f13-16/dashboard-hi-1440.png)
20. [dashboard-bn-1440](../frontend/test-results/f13-16/dashboard-bn-1440.png)
21. [hindi-users-1440](../frontend/test-results/f13-16/hindi-users-1440.png)
22. [hindi-keyboard-1440](../frontend/test-results/f13-16/hindi-keyboard-1440.png)
23. [community-1440](../frontend/test-results/f13-16/community-1440.png)
24. [dashboard-zoom-512](../frontend/test-results/f13-16/dashboard-zoom-512.png)
25. [bengali-rule-validation-1024](../frontend/test-results/f13-16/bengali-rule-validation-1024.png)

### Scope and next action

69 files including this record, FIGMA_MAPPING and DEVELOPMENT_PROGRESS. Frontend scope is App, SessionProvider, layouts, shared UI, locales, scan presentation and repository, pages/admin and targeted public, auth, member, reporting, community, learning and settings integrations and tests. No package, asset, token, Figma, scoring, backend or deployment changes. Git whitespace and index checked. No staging, commit or push.

Approval covers the current demo with the limitations and visual differences above. Retain logo provenance, regular script weights, theme preview, session-only simulation, no live AI, OCR, reputation, publishing, identity or service controls, and unverified native print/PDF limitations. F17 remains unstarted.
