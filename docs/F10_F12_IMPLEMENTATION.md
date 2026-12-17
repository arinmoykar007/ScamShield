# F10–F12 frontend demo

F10, F11 and F12 are implemented and visually approved. All 42 original references are mapped. F13 remains unstarted. See the [42-frame route map](FIGMA_MAPPING.md#f10f12-workspace-routes). Read-only design context was retrieved for the 13 community, 14 learning and 15 settings frames in the original file. No page discovery or Figma edits. Interaction boards supply inline states.

## Integration

The checkout already contained uncommitted work in the three features, member pages, routing, workspace, authentication and scan integration. It was preserved and continued on main at f4f2b8da0c77ca094ba65f7700da7dcf99c3b289 (16 commits, same as local origin/main). The supplied hash transposes the c and f after 7d. No checkout or history changes.

- App, manifest and Credentials resolve nested user destinations under existing workspace guards. Workspace connects sidebar Help, account identity, compact navigation and accessibility preferences. Public FAQ and admin paths remain separate. Locales add selected Hindi and Bengali headings and navigation.
- The existing session repository owns the typed member state, reset on sign-out, expiry, reload or a new demo login. Login seeds fictional examples. Registration starts with empty personal activity. No persistence, uploads or backend. Scanner, Result and ExportPanel consume opt-in defaults without changes to scoring, evidence or validation.
- MemberPages selects screens, offline retry and loading. Shared composes scan panels, workspace rows, buttons, form fields, file upload, local previews and shared feedback. Pages reuse radios, switches, password and OTP fields, avatars, brand artwork, dialogs, toasts, tables and pagination. Member CSS scopes desktop adaptations to the new content and opt-in workspace preferences.

## Behaviour and boundaries

**F10** — Select one of ten types or use a saved scan category. Enter the incident, return to edit, resume or discard the draft, review private and public previews and explicitly consent. One PNG, JPEG or PDF up to 10 MiB stays local. PDFs show metadata only. Type, size, decoding or header checks and text warnings cannot guarantee safety or anonymity. Title matching warns of duplicates. Simulated submission assigns a session ID. Tracking supports viewing, withdrawing and editing returned reports. Only the 18 fictional feed entries drive search, sorting, reactions, details and filtered trend counts. Private records never populate the feed. Official reporting guidance was checked against the [Ministry of Home Affairs](https://www.mha.gov.in/MHA1/Par2017/pdfs/par2026-pdfs/RS11022026/1338.pdf#page=3).

**F11** — Ten modules contain 40 short lessons. Topic controls, recent history, bookmarks, lesson completion, daily guidance and recommendations use session activity. Quiz attempts support jumping, flags, previous, exit confirmation, retry and explanations. Each quiz has ten questions with shared general safety content. Five inert practice scenarios score classifications separately from the seven actual warning signs. The best score per activity counts once, while practice time accumulates. The rolling seven-day chart includes estimated lesson minutes. Achievements derive from activity. Offline errors allow retry while the current attempt remains open. Leaving through workspace navigation or browser history can end an attempt without the explicit Exit dialog. No certification or device sync.

**F12** — Profile setup, photo preview and removal, validation, local email verification, unsaved edits, password checks, mock 2FA, session revocation and destructive confirmations use fictional inputs. The demo never provisions authenticators, sends email or changes real credentials. Recovery examples are placeholders. Account actions clear only this in-memory session after confirmation. Export contains scan IDs, scores and statuses, report IDs and statuses, and learning activity. No originals, profile fields, credentials or files. FAQ, support request validation and local tracking are available through Help.

Web choices affect new saved-scan, report and lesson notices. Scheduling, external delivery and longer retention are illustrative. Masking and analytics have no backend. Supported controls include global language, date and time zone previews and new support dates, explanation language, scanner, detail level, automatic session saves and export emphasis. Light is the active theme. Dark and System are previews. Large text and stronger contrast affect workspace paragraphs only. Reduced motion, stronger focus and compact navigation apply to the workspace.

## Visual review

The existing workspace logo, extra destinations, language menu and account controls take precedence over the simplified frame chrome. Content adapts to narrower widths. Shared controls, borders, colours, upload areas and additional simulation notices differ from the drawings. Totals follow available records instead of the large Figma feed numbers or 24-lesson denominator. Charts use actual local data. The captured progress view includes one newly completed lesson. Frame parity, exact asset geometry, exhaustive keyboard and assistive technology review and all 20 protected visual checks remain open. Preserve earlier contrast, translation, regular-weight script fonts, logo provenance and native PDF limitations. No WCAG or production security claim.

Chrome checked 15 representative views at 1024, 1280, 1366, 1440, 1600 and 1920px. No measured horizontal overflow or missing images in these views. Exercised report submission and tracking, feed controls, trend range, lesson completion, quiz selection and exit dialog, simulator choices, profile discard, compact sidebar, Help via keyboard, local support tracking and the scanner default. Language changes using keyboard selection showed translated headings on community, learning, settings and language pages at 1024px. Translation remains partial. Selected visual comparisons included the overview, quiz, chart and settings layouts. This is sampled evidence only.

Review images are under ignored `frontend/test-results/f10-12/`. Each name ends in the indicated width and .png.

| Width | Names |
| --- | --- |
| 1440 | community-overview, report-form, community-feed, community-insights |
| 1440 | learning-overview, lesson-reader, simulator, learning-progress |
| 1440 | settings-overview, edit-profile, privacy-settings, appearance-settings |
| 1024 | report-review, quiz-question, account-security |

## Automated checks

Before the final visual refinements, the consolidated run passed 819/819 tests across 20 files. The sandbox initially blocked TypeScript cache writes. The build passed with cache access. ESLint flagged three clock reads in learning. Lesson activity now uses the opening date and quiz submission captures one timestamp in its click handler. After the correction, 19/19 affected tests, build and full lint passed. Prettier flagged one changed line and the full format check passed after formatting. Browser captures preceded the timestamp-only correction. The design-system references, package manifests and lockfile are unchanged.

## Targeted visual refinements

The owner approved all 15 sampled screens, including both final refinements. The previous 13 approved screenshots were preserved. Only the two captures below changed.

- **06.1** — The original 490px scroll viewport cut through the second of three recent reports by 86px at 1440px. Community.tsx and member.css now let the workspace scroll all three cards together. The owner visually approved this deviation from the nested Figma scrolling design. The redundant scroll area tab stop was removed. Chrome measured 20px between the final card and the privacy notice. See [Community Overview](../frontend/test-results/f10-12/community-overview-1440.png).
- **08.3** — The narrow layout assigned a 132px flex basis to the back link. Settings.tsx uses the existing spread row only on Account Security. The link now takes its natural width of about 202px and fits one line at 1024px. Wrapping remains available. See [Account Security](../frontend/test-results/f10-12/account-security-1024.png).

Both screens passed Chrome checks at 1024 and 1440px with no page overflow. Enter opened the third report and returned from security to settings. The final refinement checks passed 10/10 targeted tests. Production build, ESLint and Prettier passed. No full suite rerun for these local layout changes. Hashes matched for the other 13 images, F11 source, protected design records and dependency manifests. Earlier limitations remain open. The verified Git checkpoint above is unchanged.
