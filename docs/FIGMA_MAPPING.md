# Figma to React mapping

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
| 13 — Shared States & Modals | [2:5](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=2-5) | F14 | `components/shared/` |
| 14 — Design Review | [2:6](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=2-6) | F16 review | `docs/` and future tests |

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
