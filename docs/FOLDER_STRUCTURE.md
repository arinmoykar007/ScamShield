# Folder structure

The project root contains the frontend, these guides in `docs/`, the startup guide in `README.md`, project rules in `AGENTS.md` and shared exclusions in `.gitignore`. Backend work has not started.

## Frontend

- `public/` holds files served directly, including the starter icons.
- `src/` contains application code. `main.tsx` starts React and loads `index.css`. `App.tsx` and `App.css` render and style the starter site.
- `package.json` lists dependencies and scripts. `package-lock.json` records resolved versions.
- Vite, TypeScript and ESLint configuration files live alongside `index.html` in `frontend/`.

## Where future source files belong

All paths below are relative to `frontend/src/`. New folders are intentionally empty.

| Folder | Responsibility |
| --- | --- |
| `assets/` | Keep existing starter assets in place. Put future brand marks in `logos/`, photos in `images/`, artwork in `illustrations/` and font files in `fonts/`. |
| `components/ui/` | Reusable controls such as buttons and input fields. |
| `components/shared/` | Composed elements used across screens, such as dialogs and empty states. |
| `layouts/` | Shared page structure, such as a sidebar and content area. |
| `pages/` | Screen-level components grouped by the nine areas in the [Figma mapping](FIGMA_MAPPING.md). |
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
