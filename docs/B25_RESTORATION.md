# B25 live design restoration and verification

**B25 complete and approved on 18 December 2026.** The owner manually verified the restored UI, learning workflows and all four scanners. B26 has not started. The [original file](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=0-1) was inspected read-only. See the [frame map](FIGMA_MAPPING.md) and [permanent design rule](PROJECT_OVERVIEW.md).

## What changed

The integrated app at `c0d460c` selected separate live pages through the mode switch in `App.tsx`. The approved F10–F12 screens still existed in the demo. The live member page had its own lesson, questionnaire and result markup. It put multiple questions in a single form, bypassing the approved selection cards, navigation, progress and feedback hierarchy. Other live routes had lost summary cards, tables or section navigation. The server already graded attempts correctly.

The two modes now share learning views. The live adapter loads published content and submits selected identifiers and choices to the existing endpoints. Demo answer keys stay in the demo adapter. Session controls, private history, consent, server validation and the original authentication and recovery protections remain in force.

## Route comparisons

Direct means a Figma frame or thumbnail was inspected against the corresponding rendered page. Thumbnails support a layout comparison only. The original mapping contains the node IDs. These are structural visual checks, without a pixel-difference certification. The browser evidence includes synthetic records and empty states where the test account had no records.

| Reference and live location | Evidence and outcome |
| --- | --- |
| 00, 10, 11 | Design system, prototype and handoff inventories inspected via metadata. Used approved tokens and component specifications. No separate live pages or exhaustive interaction comparison. |
| 01 — /, /features, /how-it-works, /scam-awareness, /about, /contact, /faq, /privacy | Direct overview thumbnails and browser captures. Shared public layout, hero, navigation and content retained. Below-fold and every accordion state were not compared individually. |
| 02 — /login, /signup, /forgot-password, /reset-password, /session-expired | Direct authentication references, browser login, registration, recovery and session workflows. Retained simplified forms, explicit verification and recovery protections. Some token-dependent states have workflow evidence only. |
| 03.1 and 03.1A — /dashboard | Direct empty and populated comparisons. Shared activity chart, risk distribution, quick actions and recent scans retained. Collapsed, loading and error references were not separately matched. |
| 03.2–03.6 — /scan | Direct choice and four editor comparisons. Restored scanner-specific icon, header tint, card actions and instructions. OCR upload, transcript review, consent and analysis remain in the live workflow. 03.7–03.9 are integrated steps with functional coverage. |
| 03.10 — /notifications | Direct main reference. Restored heading, bulk action, separate notice cards, time and read state. Empty state checked in Chrome. |
| 04.1–04.5 — /results | Direct overview and scanner result comparisons. Type-specific headers, real meter, risk, evidence, original or reviewed input and next steps. 04.6–04.12 are integrated actions and states. Retained records omit original content. No separate visual sign-off for each risk, failure and dialog variant. |
| 05.1 and 05.1A — /history | Direct populated and empty references. Restored totals and a shared data table, real bookmarks, selection, comparison and export. Filtered results and printing tested. Empty view retains search and a new-scan action. 05.2–05.9 are not separate live screens. |
| 06.1–06.6 — /community and /report | Direct overview, report form and feed references. Restored activity cards, navigation and tracking table. Type, form, retained evidence consent and submission are combined. Private text never becomes public feed detail. |
| 06.6 and 06.8–06.11 — /community/feed, /community/trends, /community/mine, /community/guidelines | Direct feed, advanced filters, trends, tracking, empty state and guideline frames. Category and platform filters use supported server queries. Restored 7/30-day category bars, privacy guidance and empty actions. No invented platform trends, free-text search, reactions or detailed private report route. 06.7 and individual 06.12 variants remain unverified. |
| 07.1, 07.1A, 07.2–07.4 — /learning, /learning/topics, /learning/module/0, /learning/lesson/0-0 | Direct references and Chrome captures. First visit, returning overview, recommendations, topic cards, module list, lesson navigation, examples, bookmark and progress use shared views. |
| 07.5–07.9 — /learning/quiz/0 and /learning/simulator | Direct reference and Chrome evidence for introductions, one question or scenario at a time, full answer cards, decisions, warning signs, explanation cards, score summaries and retry. The live simulator includes an instruction step. |
| 07.10–07.13 — /learning/progress, /learning/saved, /learning/recent, /learning/topics | All 14 Learning frames inspected directly including interaction states. Achievements, weekly chart, saved lessons, recent session visits and advanced filters restored. Error and focus states sampled. The full state matrix was not visually verified. |
| 08.1–08.5 — /settings, /profile, /settings/edit, /settings/security, /settings/two, /settings/sessions | Direct overview, setup, profile, security, authenticator and session frames. Restored profile meter, verification status and eight section cards. Profile editing and security use supported live fields. No simulated profile picture, setup wizard or QR in evidence. |
| 08.6–08.13 — /settings/privacy, /settings/notifications, /settings/language, /settings/appearance, /settings/scans, /settings/help, /settings/support, /settings/account | Direct reference inspection. Scoped preferences patch only the visible group. The full form remains available on /settings. Shared help topics and FAQ lead to real tickets. Unsupported delivery, themes, deactivation and regional options are not simulated. 08.14 variants sampled only. |
| 09.1, 09.2, 09.4 — /admin, /admin/users, /admin/reports | Direct frames and browser captures. Restored overview aggregates, shared charts when records exist, report summary table and headings. Kept the approved directory, moderation controls and required proof. |
| 09.7, 09.9, 09.11, 09.12, 09.15 — /admin/analysis, /admin/rules, /admin/feedback, /admin/learning, /admin/support | Direct thumbnails and browser captures. Per-scanner counts, queue tables and learning module cards use server data. Lesson editing, rule governance and replies were exercised. No invented private scan monitoring. |
| 09.17–09.21 — /admin/analytics, /admin/health, /admin/audit, /admin/roles, /admin/settings | Direct thumbnails and browser evidence. Aggregate charts depend on available records. Empty scan data was visible in the admin fixture. Health uses real service status. Roles require server provisioning. /admin/profile reuses protected profile controls. Remaining detail, permission and error frames lack independent visual approval. |

## Calculation and protected behavior

Quiz percentage is the rounded count of correct answers divided by the question count times 100. Simulator accuracy uses the same calculation on decisions. Valid warning signs selected within each scenario are counted independently. Extra incorrect signs earn no points and do not reduce decision accuracy. Duplicate indices are rejected. The server keeps the highest score on subsequent attempts.

The API withholds answer indices and the complete warning-sign key. Live feedback shows the selected answer, correctness, server explanation and identified count. It cannot display a complete answer key or a verified false-alarm breakdown. The weekly chart counts completed activities because reliable learning minutes are unavailable. Bookmarks persist per lesson. Recent visits are session-local.

| Existing fixture | Scanner | Expected and observed |
| --- | --- | --- |
| Stand-up moved to noon today | Message | 0 |
| Team lunch payment | Screenshot transcript | 12 |
| Members profile verification | Message | 32 |
| Deceptive bank login verification | URL | 68 |
| Final warning with verification link | Message | 77 |
| Forward OTP for refund | Screenshot transcript | 93 |
| Immediate password request with deceptive link | Email | 100 |

The seven existing inputs were evaluated with the protected deterministic engine. No new calibration, weights, thresholds, provider calls, Atlas user changes, deployment or authentication redesign were part of this restoration.

## Verification and exceptions

| Check | Result |
| --- | --- |
| Automated suites | 855 frontend tests in 25 files and 85 backend tests in 9 files passed in the comprehensive pass. After the remaining shared-view changes, 22 focused frontend member tests passed. Eight focused backend member tests covered server grading and ownership. No second full-suite pass. |
| Build and static checks | Demo and live frontend builds with TypeScript passed, as did backend build and typecheck. Both lint and formatting checks passed after correcting two frontend Fast Refresh exports. Focused checks applied to subsequent UI edits. The first extraction syntax error was fixed before the passing runs. |
| Chrome and real API | Disposable loopback MongoDB with synthetic identities. Registration, login, recovery, TOTP, profile, preferences, all four editors, real OCR, evidence, feedback, bookmarks, history, comparison, print projection, reporting, community, notices and support exercised. Admin authentication, directory, changes, moderation, rules, content and support verified. Browser tests used no configured external AI or mail delivery. |
| Restoration | 4/10 quiz and 2/5 simulator both rendered 40%. The simulator showed 7 hits independently. Both attempt types also rendered 0% and 100%. Incomplete submission returned to the first unanswered question. Labels, keyboard Space, focus, flags, back navigation, retained responses, independent scenario checks, reset and resume were exercised. Four awards persisted after a lesson and perfect attempts. A later login retained the lesson, bookmark and score. |
| Earlier Chrome error | An earlier partial quiz showed a retry message. The last recorded response was 200, which alone cannot identify the failing operation. The same 40% flow subsequently passed in separate Chrome sessions. Intentionally blocking both submission endpoints preserved the selections and retry returned the correct grade. No reproducible submission defect remains in these checks. The original transient cause is unconfirmed. No automatic replay of submissions was added. |
| Failure cases | Tested API and database outages, recovery, session expiration, pagination and rate limits. Private content stayed out of the public community projection. One browser launch approval timed out and the retry ran successfully. |
| Startup | Initially there were no listeners on the development ports. The first test harness used an unresolved relative batch path and a synchronous child process that blocked Vite. The async harness ran the compiled API and live Vite against temporary MongoDB. `Start-ScamShield.bat --check` passed. Both `/api/v1/health` and `/api/v1/ready` returned 200 on port 4000 and through port 5173. The interactive launcher windows and a fresh Atlas startup were outside this disposable pass. Temporary servers were stopped. |

### Responsive and accessibility evidence

The Chrome sweep used widths 320, 390, 768, 1024 and 1440 CSS pixels. Main public pages and the checked workspace routes passed horizontal overflow checks. Workspace tests also checked toolbar visibility and compact shell transitions. The later community, settings, lesson editor, quiz, simulator and populated feed checks covered the same widths. English received the broadest route coverage. Hindi and Bengali quiz layouts passed at all five widths. Registration, login and recovery were sampled at 390 in both languages. Website and analysis preferences survived refresh and login.

Selected quiz and simulator text passed the measured 4.5 to 1 contrast check, and all answer controls in those checked states had labels. Keyboard focus, Escape, selection, disabled actions and mobile drawer behavior were sampled. This is not a screen reader certification, a contrast audit of every state, or full three-language verification of every route. Some server-provided lesson and exercise content remains English. Browser geometry checks do not establish pixel parity with independently designed mobile frames.

### Evidence and manual review

Open [the local gallery](../frontend/test-results/b25-restoration/index.html) for 13 before-and-after pairs and additional states. The ignored local directory `frontend/test-results/b25-restoration/` contains 111 PNGs. Compare `before-quiz.png` and `after-quiz.png`, then the corresponding `quiz-results`, `simulator` and `simulator-results` pairs. Additional files include `after-quiz-validation.png`, `after-quiz-retry.png`, `after-simulator-retry.png`, `after-achievements.png`, `after-populated-trends.png` and `after-admin-editor.png`. The gallery uses relative file links and loads locally. Browser verification logs include `restoration.log`, `updates.log`, `evidence.log`, `admin-layout.log` and `failure.log`.

1. Start the normal local app and sign in with a test account. Open Learning, explore topics, bookmark a lesson and mark it complete.
2. Open the phishing quiz. Use Tab and Space, click a card edge, flag an answer and move back. Skip a question and try submitting from the end. Confirm the missing question gets focus. Complete the attempt and review the feedback.
3. In the simulator, choose a classification and check signs. Move forward and back. Verify the signs are separate from decision accuracy. Retry, then refresh progress and sign in again to inspect awards and saved lessons.
4. Compare scanner, history, community and settings screens with the gallery. Check narrow widths and switch website language independently of analysis language. Use fictional examples and leave AI assistance off.

### Files in this restoration

Paths below are relative to the repository. Earlier B25 changes to scoring, startup, deployment and authentication remain in the working tree.

- `frontend/src/features/scans/` — `Common.tsx`, `scanOptions.ts`, `scans.css`
- `frontend/src/live/` — `Admin.tsx`, `Learning.tsx`, `Member.tsx`, `Scans.tsx`, `Settings.tsx`
- `frontend/src/pages/learning/` — `Learning.tsx`, `LearningView.tsx`, `Practice.tsx`, `PracticeView.tsx`, `learning.css`
- `frontend/src/pages/community/` — `Community.tsx`, `Guidelines.tsx`, `CategoryBars.tsx`
- `frontend/src/pages/settings/` — `Settings.tsx`, `Sections.tsx`, `settingsSections.ts`, `Help.tsx`, `HelpTopics.tsx`
- `frontend/src/pages/member/` — `Shared.tsx`, `member.css`, `member.test.tsx`
- `frontend/src/locales/messages.ts`, `backend/test/member.test.ts`, `backend/verification/browser.cjs`
- `docs/B25_RESTORATION.md`, `docs/FIGMA_MAPPING.md`, `docs/PROJECT_OVERVIEW.md`, `docs/DEVELOPMENT_PROGRESS.md`

The owner approved the B25 Git checkpoint. Deployment remains separate. B29 portfolio preparation is deferred.
