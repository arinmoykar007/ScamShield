# Folder structure

The project root contains the frontend and backend, these guides in `docs/`, the startup guide in `README.md`, project rules in `AGENTS.md` and shared exclusions in `.gitignore`. Root `.gitattributes` defines line endings and binary handling. The backend is separate from the public frontend. Private data and service credentials stay outside frontend source and assets.

[Final F03 audit](F03_FINAL_AUDIT.md) records implementation coverage, differences and open review items.

## Backend

See the [B00–B09 handoff](B00_B09_IMPLEMENTATION.md) for setup and [B10–B20 services](B10_B20_IMPLEMENTATION.md) for current API, privacy and provider details. `backend/src/` contains the Express entry points, configuration, request handling, database models and operator CLI. `auth/` covers authentication, security and administrative policy, `member/` covers profile, preferences, reporting, learning, notifications and support. `scans/` handles scoring, optional AI, the isolated local OCR worker, history and dashboard queries. `admin/` holds administrative workflows, governance, analytics and operational settings. `frontend.d.ts` resolves transitive frontend asset types during compilation. Integration, evaluation and unit tests live in `backend/test/`. `backend/verification/browser.cjs` runs isolated browser scenarios. Keep `backend/.env`, `backend/secrets/`, generated output and dependencies out of Git.

## Design system documentation

The [design system index](design-system/README.md) links the guides in `docs/design-system/`. The directory separates source measurements from approved implementation requirements.

| File | Responsibility |
| --- | --- |
| [README.md](design-system/README.md) | Explain the source, naming principles and review workflow. |
| [COLORS.md](design-system/COLORS.md) | Trace colour roles, aliases, states and modes. |
| [TYPOGRAPHY.md](design-system/TYPOGRAPHY.md) | Map text styles and script-specific behaviour. |
| [SPACING_AND_LAYOUT.md](design-system/SPACING_AND_LAYOUT.md) | Record spacing, grids and desktop layout behaviour. |
| [BORDERS_AND_EFFECTS.md](design-system/BORDERS_AND_EFFECTS.md) | Review borders, radii, focus and elevation. |
| [COMPONENT_DIMENSIONS.md](design-system/COMPONENT_DIMENSIONS.md) | Separate component measurements from sizing constraints. |
| [DESIGN_TOKENS.json](design-system/DESIGN_TOKENS.json) | Organize machine-readable specifications by category. |
| [VERIFICATION.md](design-system/VERIFICATION.md) | Track evidence, discrepancies and approval checks. |

## Frontend

- `public/` holds files served directly, including the Lucide licence notices and unused starter SVGs. The active favicon comes from `src/assets/logos/symbol.svg`. Never put private uploads here.
- `src/` contains application code. `main.tsx` starts React and loads `index.css`. `App.tsx` mounts the router, manages titles and scroll position, and loads `/design-system` in development only. The original `App.css` is unused.
- `package.json` lists dependencies and scripts. `package-lock.json` records resolved versions.
- Vite, TypeScript, Prettier and ESLint configuration files live alongside `index.html` in `frontend/`.

## Current and planned source files

All paths below are relative to `frontend/src/`. The existing `assets/` folder contains `hero.png`, `react.svg` and `vite.svg`. The [asset manifest](ASSET_MANIFEST.json) inventories the 88 original SVGs under logos, icons and illustrations. The styles folder now contains token files. Git does not track empty directories, so a fresh checkout may lack them. The responsibilities describe future files.

| Folder | Responsibility |
| --- | --- |
| `assets/` | Keep existing starter assets in place. Put future brand marks in `logos/`, photos in `images/`, artwork in `illustrations/` and licensed WOFF2 files with notices in [fonts/](../frontend/src/assets/fonts/README.md). |
| `components/ui/` | The [buttons folder](../frontend/src/components/ui/buttons/) exports Button and IconButton through index.ts. Button.tsx shares the native control, types.ts defines props, buttons.css handles states and Button.test.tsx checks variants and interactions. |
| [components/ui/forms/](../frontend/src/components/ui/forms/) | Public exports in index.ts. Field.tsx, useField.ts and forms.css share layout and accessibility wiring. Inputs.tsx, Select.tsx, Choice.tsx, Files.tsx and Security.tsx implement the controls. Forms.test.tsx covers variants and interactions. |
| `components/shared/` | Composed elements used across screens, such as dialogs and empty states. |
| `layouts/` | PublicLayout and AuthLayout host public and account routes. Workspace and WorkspaceFrame compose user and administrator chrome. The temporary showcase also uses WorkspaceFrame. |
| [components/shared/risk/](../frontend/src/components/shared/risk/) | Typed score presentation in `risk.ts`, six indicator families in `Indicators.tsx` and scoped `indicators.css`. |
| [components/ui/cards/](../frontend/src/components/ui/cards/) | `Cards.tsx`, `ScanCards.tsx` and `ContentCards.tsx` share `cards.css`. `Cards.test.tsx` covers both cards and indicators. |
| [components/ui/navigation/](../frontend/src/components/ui/navigation/) | Sidebar, account, notification and header components in `Sidebar.tsx`, `Account.tsx`, `Notifications.tsx` and `Headers.tsx`. `Popover.tsx` handles anchored disclosures and tips. Shared styling and tests live in `navigation.css` and `Navigation.test.tsx`. |
| [components/ui/tables/](../frontend/src/components/ui/tables/) | DataTable, controls, typed record columns, history, reports and rules with scoped styles and tests. |
| [components/ui/charts/](../frontend/src/components/ui/charts/) | Recharts plots, range controls, legend, tooltip, calculation helpers, scoped styles and tests. |
| [components/shared/data/](../frontend/src/components/shared/data/) | DataState and shared data surfaces for tables and charts. |
| `components/ui/feedback/` | Dialog, Notifications, useToasts, Announcement and SharedState share `feedback.css`. `Feedback.test.tsx` checks the 35 references and live interactions. |
| `components/ui/layout/` | `Layout.tsx` exports layout primitives. `layout.css` applies existing tokens and `Layout.test.tsx` covers composition and interactions. |
| `pages/design-system/` | Temporary F03.5 preview in `Foundations.tsx` with `Specimens.tsx`, `inventory.ts`, `foundation.css` and `Foundations.test.tsx`. The Assets collection uses `AssetGallery.tsx` and `assets.css`. The Buttons collection uses `ButtonGallery.tsx` and `button-gallery.css`. Forms uses `FormGallery.tsx`, `FormSpecimen.tsx`, `formInventory.ts` and `form-gallery.css`. Cards uses `CardGallery.tsx`, `CardSpecimen.tsx`, `cardInventory.ts` and `card-gallery.css`. Navigation uses `NavigationGallery.tsx`, `NavigationSpecimen.tsx`, `navigationInventory.ts` and `navigation-gallery.css`, including four temporary shell references. The Data collection uses `DataGallery.tsx`, `dataInventory.ts` and `data-gallery.css`. Feedback uses `FeedbackGallery.tsx`, `feedbackInventory.ts` and `feedback-gallery.css`. `LayoutGallery.tsx` and `layout-gallery.css` compose temporary examples inside Layout. |
| `pages/public/`, `pages/auth/` | PublicPage, Features, Interactive and content.ts supply public content. Credentials and AuthPage handle simulated access and recovery. |
| `pages/` | The [Figma mapping](FIGMA_MAPPING.md) covers `public/`, `auth/`, `dashboard/`, `analysis/`, `history/`, `community/`, `learning/`, `settings/` and `admin/`. |
| `features/scans/` | ScanPages hosts Dashboard, Scanner, Result and History. Common and scans.css provide shared presentation. SessionProvider owns the in-memory repository. analysis.ts, explanation.ts, report.ts and ExportPanel handle illustrative rules, languages and local export. scans.test.tsx covers the flows. See [F07–F09](F07_F09_IMPLEMENTATION.md). |
| `hooks/` | Reusable React hooks. |
| `context/` | SessionProvider and session.ts hold transient demo session state and expiry handling. |
| `services/` | demo.ts and local.ts provide session-scoped mock services. contracts.ts and http.ts support the live adapters in live.ts and analysis.ts. |
| `live/` | Lazy session, auth, scanner, member, settings and administrator routes for explicit live mode. See [B21–B23](B21_B23_IMPLEMENTATION.md). |
| `utils/` | General helper functions independent of React. |
| `types/` | TypeScript types shared across features. |
| `constants/` | Fixed values used in multiple places. |
| `config/` | Public application settings. Keep secrets outside the frontend. |
| `routes/` | manifest.ts defines public, auth and workspace paths. App.test.tsx covers routing and interactions. |
| `styles/` | `tokens/` contains colors.css, typography.css, dimensions.css and layout.css with colocated tests. `fonts.css` defines local faces and language selectors. `globals.css` sets base rules after Preflight. `theme.css` maps semantic colours and provides typography recipes. |
| `locales/` | setup.ts initializes i18next with partial Hindi and Bengali resources and English fallback. |
| `data/` | Static reference data and clearly labeled mock examples. |

## F03 planning and future paths

The [implementation plan](F03_IMPLEMENTATION_PLAN.md) describes ownership and sequencing. The [brand folder](../frontend/src/components/shared/brand/) contains BrandLogo, Icon, Illustration, the artwork and icon registries and assets.test.tsx. Keep all 68 original icons in assets/icons/ for comparison. Generated screenshots stay under ignored frontend/test-results/ subfolders f03-6, f03-7 and f03-8.

### Existing testing infrastructure

`frontend/vitest.config.ts` shares Vite plugins and is checked by `tsconfig.node.json`. The app TypeScript project already includes `frontend/src/test/`. It contains `setup.ts` for matchers and cleanup, `environment.test.ts` for Node and spy checks, `react-smoke.test.tsx` for jsdom interactions and `tailwind-merge.test.ts` for utility string behaviour. The production entry does not import these files.

### Planned extensions

The following extensions are proposals only. Create them with their first approved files.

| Proposed paths under frontend/src/ | Purpose |
| --- | --- |
| `components/ui/badges/` | Future generic badges if needed. The current status badge shares the indicator implementation. |
| `components/shared/scan/`, `components/shared/safety/` | ScamShield-specific compositions with typed data and callbacks. |
| Component folders | Colocate future component tests as `Name.test.tsx`. Add shared rendering helpers and synthetic fixtures to the existing `src/test/` when needed. |

Token tests live beside their styles under `frontend/src/styles/tokens/` for existing Vitest discovery and TypeScript checking. Future browser specs and reviewed reference images are planned under `frontend/tests/browser/`. Keep generated screenshots and diffs under ignored `frontend/test-results/`. Store only approved, non-sensitive baselines in version control.
