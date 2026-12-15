# Folder structure

The project root contains the frontend, these guides in `docs/`, the startup guide in `README.md`, project rules in `AGENTS.md` and shared exclusions in `.gitignore`. Root `.gitattributes` defines line endings and binary handling. The planned backend has no directory or approved internal folder layout yet. Future services, data models and private upload storage belong outside the public frontend.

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

- `public/` holds files served directly, including `favicon.svg` and `icons.svg`. Never put private uploads here.
- `src/` contains application code. `main.tsx` starts React and loads `index.css`. `App.tsx` and `App.css` render and style the starter site.
- `package.json` lists dependencies and scripts. `package-lock.json` records resolved versions.
- Vite, TypeScript, Prettier and ESLint configuration files live alongside `index.html` in `frontend/`.

## Where future source files belong

All paths below are relative to `frontend/src/`. The existing `assets/` folder contains `hero.png`, `react.svg` and `vite.svg`. Its four subfolders and all other leaf directories listed below are empty on this workstation (30 total). Git does not track empty directories, so a fresh checkout may lack them. The responsibilities describe future files.

| Folder | Responsibility |
| --- | --- |
| `assets/` | Keep existing starter assets in place. Put future brand marks in `logos/`, photos in `images/`, artwork in `illustrations/` and font files in `fonts/`. |
| `components/ui/` | Reusable controls such as buttons and input fields. |
| `components/shared/` | Composed elements used across screens, such as dialogs and empty states. |
| `layouts/` | Shared page structure, such as a sidebar and content area. |
| `pages/` | The [Figma mapping](FIGMA_MAPPING.md) covers `public/`, `auth/`, `dashboard/`, `analysis/`, `history/`, `community/`, `learning/`, `settings/` and `admin/`. |
| `features/` | Behavior and components specific to one capability, such as scanning. |
| `hooks/` | Reusable React hooks. |
| `context/` | React providers for state shared across the component tree. |
| `services/` | Future integration with APIs and other services. |
| `utils/` | General helper functions independent of React. |
| `types/` | TypeScript types shared across features. |
| `constants/` | Fixed values used in multiple places. |
| `config/` | Public application settings. Keep secrets outside the frontend. |
| `routes/` | Future navigation and URL definitions. |
| `styles/` | Shared design tokens and styles. The current Tailwind imports stay in `index.css`. |
| `locales/` | English translations in `en/`, Hindi in `hi/` and Bengali in `bn/`. |
| `data/` | Static reference data and clearly labeled mock examples. |

## F03 planning and future paths

The [implementation plan](F03_IMPLEMENTATION_PLAN.md) describes ownership and sequencing. The 30 empty local directories above remain intact, including all nine page folders and the three locale folders. Under `frontend/src/`, the existing asset subfolders are `assets/logos/`, `assets/images/`, `assets/illustrations/` and `assets/fonts/`.

The following extensions are proposals only. Create them with their first approved files.

| Proposed paths under frontend/src/ | Purpose |
| --- | --- |
| `assets/icons/` | Original approved icons without verified Lucide equivalents. |
| `styles/tokens/` | Colour, typography, dimension and layout mappings. Font declarations, theme bridge and globals live directly in the existing styles folder. |
| `components/ui/buttons/`, `components/ui/forms/`, `components/ui/cards/`, `components/ui/badges/` | Generic controls and presentation. |
| `components/ui/navigation/`, `components/ui/tables/`, `components/ui/charts/` | Navigation and data display primitives. |
| `components/ui/overlays/`, `components/ui/feedback/`, `components/ui/layout/` | Layered surfaces, shared states and reusable geometry. Application composition stays in `layouts/`. |
| `components/shared/brand/`, `components/shared/risk/`, `components/shared/scan/`, `components/shared/safety/` | ScamShield-specific compositions with typed data and callbacks. |
| `pages/design-system/` | Development-only showcase planned for F03.17. |
| `test/` | Shared test setup, rendering helpers and synthetic fixtures. Keep component tests beside their component as `Name.test.tsx`. |

Proposed locations outside src are `frontend/tests/tokens/` for mapping checks and `frontend/tests/browser/` for browser specs and reviewed reference images beside each spec. Keep generated screenshots and diffs under ignored `frontend/test-results/`. Store only approved, non-sensitive baselines in version control.
