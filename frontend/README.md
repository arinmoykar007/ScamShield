# ScamShield frontend

This workspace runs the React and Vite starter. Tailwind CSS v4 loads its theme and utilities through the Vite plugin. Preflight is intentionally omitted to preserve the starter appearance. Product screens, routing, authentication and scanners are planned.

## Local setup

Use Node.js and npm. The verified environment uses Node.js 24.19.0 and npm 12.0.2. From the repository root, run `cd frontend`. On a fresh checkout, run `npm ci` to install the locked dependencies. Skip installation when the dependencies are already present and current.

Run `npm run dev` and open the address Vite prints. Stop the server with Ctrl+C.

## Commands

- `npm run build` runs TypeScript project checks and builds the production files in `dist/`.
- `npm run preview` serves the last production build locally. Run the build first.
- `npm run lint` checks the frontend with ESLint.
- `npm run format:check` checks Prettier formatting without writing files.
- `npm run format` rewrites eligible files across this workspace. Use it only when formatting changes are in scope.

## Installed tools

These versions come from the [lockfile](package-lock.json) and installed packages. The [manifest](package.json) lists all direct dependencies and scripts.

- Starter and styling use React 19.3.1, React DOM 19.3.1, TypeScript 6.0.3, Vite 8.4.4, Tailwind CSS 4.3.5 and `@tailwindcss/vite` 4.3.5.
- ESLint 10.17.0 and Prettier 3.10.3 check code and formatting.
- Installed for future UI work are `react-router-dom` 7.18.7, `lucide-react` 1.92.0, `recharts` 3.11.3, `clsx` 2.1.1 and `tailwind-merge` 3.7.3.
- Form and translation libraries are `react-hook-form` 7.93.0, `@hookform/resolvers` 7.0.20, `zod` 4.6.7, `i18next` 27.2.13 and `react-i18next` 18.0.3. These features still need implementation.

See the [project overview](../docs/PROJECT_OVERVIEW.md), [folder guide](../docs/FOLDER_STRUCTURE.md), [design system](../docs/design-system/README.md) and [development progress](../docs/DEVELOPMENT_PROGRESS.md).
