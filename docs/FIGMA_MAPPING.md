# Figma to React mapping

Use the [approved ScamShield design](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield) as the visual reference. This plan follows the project owner's page list. Individual frames were not inspected during F01.6.

Frontend paths are relative to `frontend/src/`. The `docs/` directory is at the project root. These destinations describe future work.

| Figma page | Planned destination |
| --- | --- |
| 00 — Design System | `components/ui/` and `styles/` |
| 01 — Public Website | `pages/public/` |
| 02 — Authentication | `pages/auth/` |
| 03 — User Dashboard | `pages/dashboard/` |
| 04 — Scam Analysis | `pages/analysis/` |
| 05 — Scan History | `pages/history/` |
| 06 — Reporting & Community | `pages/community/` |
| 07 — Learning Centre | `pages/learning/` |
| 08 — Profile & Settings | `pages/settings/` |
| 09 — Admin Panel | `pages/admin/` |
| 10 — Interactive Prototype | `routes/` and component interactions |
| 11 — Developer Handoff | `docs/` |
| 12 — UX Research | `docs/` |
| 13 — Shared States & Modals | `components/shared/` |
| 14 — Design Review | `docs/` and future tests |

## Translating frames into components

Group frames by user task. Use a page for a distinct destination and reuse shared layouts and controls. For example, a scanner could display loading, empty, error and result states within one page. A dialog used in several flows can live in `components/shared/` and receive its content through props. A separate page or component for every frame is unnecessary.
