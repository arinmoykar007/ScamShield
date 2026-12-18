# Figma to React mapping

## B25 live implementation overlay

The [restoration report](B25_RESTORATION.md) records direct frame comparisons, browser evidence, consolidated routes and unverified states. The original demo route inventory below remains the reference for approved designs. It does not guarantee separate live URLs for every interaction.

| Frames | Live source and presentation |
| --- | --- |
| 01–02 | Shared public routes and protected live authentication flows |
| 03–05 | `live/Scans.tsx` with shared scanner options, dashboard, risk indicators, metrics and tables |
| 06 | `live/Member.tsx` with shared `pages/community/Guidelines.tsx` and `CategoryBars.tsx`. Feed, trends and personal reports use the community subroutes. Report entry and consent share one form. |
| 07.1–07.13 | `live/Learning.tsx` supplies the server catalog, progress, bookmarks and grading to `pages/learning/LearningView.tsx` and `PracticeView.tsx`. The demo uses the same views. Quiz and simulator results are attempt states. |
| 08 | `live/Settings.tsx` shares section cards and help topics. Security includes account, two-factor and session actions. The dedicated subroutes open the corresponding panels. |
| 09 | `live/Admin.tsx` uses real operations, directory, editorial and moderation APIs with shared charts and tables. The provisioning policy limits available actions. |

## Original mapping

The [original design](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=0-1) and the owner’s supplied inventory identify 15 pages. F02.2 checked the mapping locally. Page IDs establish references only. The F04–F06 route map below records the approved implementation paths. Future feature mappings remain provisional.

Destinations are relative to `frontend/src/` except for root `docs/`. Supporting pages 10, 11, 12 and 14 inform the work without creating website routes.

| Figma page | Page ID | Stage or use | Planned destination |
| --- | --- | --- | --- |
| 00 — Design System | [0:1](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=0-1) | F03 | `components/ui/` and `styles/` |
| 01 — Public Website | [1:2](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=1-2) | F05 | `pages/public/` |
| 02 — Authentication | [1:3](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=1-3) | F06 | `pages/auth/` |
| 03 — User Dashboard | [1:4](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=1-4) | F07 | `pages/dashboard/` |
| 04 — Scam Analysis | [1:5](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=1-5) | F08 | `pages/analysis/` |
| 05 — Scan History | [1:6](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=1-6) | F09 | `pages/history/` |
| 06 — Reporting & Community | [1:7](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=1-7) | F10 | `pages/community/` |
| 07 — Learning Centre | [1:8](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=1-8) | F11 | `pages/learning/` |
| 08 — Profile & Settings | [1:9](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=1-9) | F12 | `pages/settings/` |
| 09 — Admin Panel | [1:10](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=1-10) | F13 | `pages/admin/` |
| 10 — Interactive Prototype | [2:2](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=2-2) | Interaction reference | `routes/` and component interactions |
| 11 — Developer Handoff | [2:3](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=2-3) | F17 handoff | `docs/` |
| 12 — UX Research | [2:4](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=2-4) | Research reference | `docs/` |
| 13 — Shared States & Modals | [2:5](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=2-5) | F14 | `components/ui/`, `components/shared/` and feature flows |
| 14 — Design Review | [2:6](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=2-6) | F16 review | `docs/`, frontend tests and local browser evidence |

F04 draws on shared layout and navigation references across pages. F14 also uses shared components from page 00. F15 covers languages and accessibility across applicable pages. F16 compares the browser with original frames. F17 prepares service contracts and integration boundaries using the handoff material.

## F04–F06 route map

The [manifest](../frontend/src/routes/manifest.ts) lists destinations. See the [implementation notes](F04_F06_IMPLEMENTATION.md) for limitations. Public components come from board `61:18217`.

| Frame | Path or integration |
| --- | --- |
| Landing 61:18216 | `/` |
| Features 74:18472 | `/features` |
| How It Works 79:18513 | `/how-it-works` |
| Awareness 81:18578 | `/scam-awareness` |
| About 84:18619 | `/about` |
| Contact 85:18660 | `/contact` |
| FAQ 87:18693 | `/faq` |
| Policy and terms 89:18726 | `/privacy` with article anchors |
| Login 99:18216 and registration 101:18276 | `/login`, `/signup` |
| Recovery 103:18371, 105:18402 and 109:18490 | `/forgot-password`, `/reset-confirmation`, `/reset-email` |
| New password 107:18422 and success 111:18501 | `/reset-password`, `/reset-success` |
| Onboarding 113:18521 | `/welcome` |
| Validation 114:18541 | Inline validation and mock feedback across forms |
| Session 116:18541 | Warning and confirmation dialogs, `/session-expired`, `/signed-out` |
| Admin verification | `/verify-admin` uses the F03 OTP control by architectural requirement |
| Workspace 120:18216 and 121:18381 | `/dashboard` and user destinations, expanded and collapsed |
| Admin 173:18216 | `/admin` and administrator destinations |
| Shared fallback | `/access-denied` and unmatched URLs |
| Development only | `/design-system` |

## Translating frames into components

Group frames by user task. Use a page for a distinct destination and reuse shared layouts and controls. For example, a scanner could display loading, empty, error and result states within one page. A dialog used in several flows can live in `components/shared/` and receive its content through props. A separate page or component for every frame is unnecessary.

## F10–F12 workspace routes

All 42 source frames below were inspected read-only. See [implementation and verification](F10_F12_IMPLEMENTATION.md) for evidence and limitations. Each interaction board maps to states in its feature.

| Frame | Node | Design | Application route or state |
| --- | --- | --- | --- |
| 06.1 | 148:18216 | Reporting & Community Overview | /community |
| 06.2 | 148:18468 | Report Type Selection | /report and /report/scan |
| 06.3 | 148:18701 | Scam Report Form & Evidence Upload | /report/form |
| 06.4 | 148:18938 | Report Review & Privacy Confirmation | /report/review |
| 06.5 | 148:19157 | Report Submission Success | /report/success |
| 06.6 | 148:19364 | Community Scam Feed | /community/feed |
| 06.7 | 148:19633 | Community Scam Report Details | /community/details/:id |
| 06.8 | 148:19856 | Trending Scams & Community Insights | /community/trends |
| 06.9 | 148:20080 | My Reports & Report Tracking | /community/mine |
| 06.9A | 148:20327 | Empty My Reports | /community/mine when empty |
| 06.10 | 148:20529 | Community Search, Filter & Sort | /community/feed advanced controls |
| 06.11 | 148:20768 | Community Guidelines & Reporting Safety | /community/guidelines |
| 06.12 | 148:20979 | Reporting & Community Error States | Inline recovery in Community, Reporting and MemberPages |
| 07.1 | 155:18216 | Learning Centre Overview | /learning |
| 07.1A | 155:18391 | First-Time Learning Centre | /learning before activity |
| 07.2 | 155:18540 | Explore Learning Topics | /learning/topics |
| 07.3 | 155:18735 | Learning Module Details | /learning/module/:id |
| 07.4 | 155:18906 | Interactive Lesson & Article Reader | /learning/lesson/:id |
| 07.5 | 155:19068 | Scam Awareness Quiz Introduction | /learning/quiz/:id introduction |
| 07.6 | 155:19208 | Interactive Quiz / Question Screen | /learning/quiz/:id attempt |
| 07.7 | 155:19381 | Quiz Results & Answer Explanations | /learning/quiz/:id results |
| 07.8 | 155:19539 | Real-World Scam Identification Simulator | /learning/simulator |
| 07.9 | 155:19695 | Simulation Results & Detailed Feedback | /learning/simulator feedback |
| 07.10 | 155:19853 | My Learning Progress & Achievements | /learning/progress |
| 07.11 | 155:20045 | Saved Learning Resources | /learning/saved and /learning/recent |
| 07.12 | 155:20211 | Learning Search, Filter & Sort | /learning/topics advanced controls |
| 07.13 | 155:20397 | Learning Centre Error & Interaction States | Inline recovery in Learning, Practice and MemberPages |
| 08.1 | 160:18216 | Profile & Settings Overview | /settings and /profile |
| 08.1A | 160:18403 | New User / Profile Setup | /settings during setup |
| 08.2 | 160:18558 | Personal Information & Edit Profile | /settings/edit |
| 08.3 | 160:18733 | Account Security & Password Management | /settings/security |
| 08.4 | 160:18897 | Two-Factor Authentication Setup | /settings/two |
| 08.5 | 160:19056 | Active Sessions & Login Activity | /settings/sessions |
| 08.6 | 160:19218 | Privacy & Data Management | /settings/privacy |
| 08.7 | 160:19403 | Notification Preferences | /settings/notifications |
| 08.8 | 160:19592 | Language & Regional Preferences | /settings/language |
| 08.9 | 160:19754 | Appearance & Accessibility Settings | /settings/appearance |
| 08.10 | 160:19965 | Scan & Analysis Preferences | /settings/scans |
| 08.11 | 160:20154 | Help Centre & Support | /settings/help |
| 08.12 | 160:20333 | Contact Support & Report an Issue | /settings/support |
| 08.13 | 160:20506 | Account Deactivation & Deletion | /settings/account |
| 08.14 | 160:20655 | Profile & Settings Error and Interaction States | Inline feedback in Settings, Preferences, Security and MemberPages |

## F13–F16 reference coverage

Original screenshots and design context were read without modifying Figma. The [combined record](F13_F16_IMPLEMENTATION.md) is the detailed node, route and verification index.

| Source | Application mapping |
| --- | --- |
| 09.1–09.22 · 1:10 | [22 admin references](F13_F16_IMPLEMENTATION.md#checkpoint-1--f13-administrator-panel) under /admin including inline interaction states |
| 13.1–13.36 · 2:5 | [36 shared references](F13_F16_IMPLEMENTATION.md#checkpoint-2--f14-shared-states--modals) mapped to reusable components and feature interactions |
| 10.6, 10.24–26 · 2:2 | Interaction cross-references for login, management, actions and recovery. Duplicate copies excluded |
| 11.5–7, 9–10, 16, 20, 24–27, 29 · 2:3 | [Handoff specifications](F13_F16_IMPLEMENTATION.md#supporting-references) for frontend scope only |
| 14.2–10, 19–25, 27 · 2:6 | [Design comparison](F13_F16_IMPLEMENTATION.md#original-visual-comparisons), access and readiness checks. External visual approval received for F13–F16 |
