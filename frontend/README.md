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

## Testing

Run `npm test` for one complete run or `npm run test:watch` for interactive development (press q to quit). Use `npm test -- src/test/react-smoke.test.tsx` to run one file. Run `npm run build` separately for TypeScript checks.

[Vitest configuration](vitest.config.ts) shares the Vite plugins and discovers `src/**/*.test.ts` and `src/**/*.test.tsx`. Import Vitest helpers explicitly. DOM tests use jsdom with [Jest DOM matchers and cleanup](src/test/setup.ts). Pure tests can select Node with a leading `// @vitest-environment node` comment. Keep browser specs separate.

- Vitest 5.1.2 and jsdom 31.3.0 provide the runner and simulated DOM.
- `@testing-library/react` 16.3.3, `@testing-library/dom` 10.4.2, `@testing-library/user-event` 14.6.15 and `@testing-library/jest-dom` 8.0.0 support interaction tests. All six test packages are exact development dependencies.
- The smoke suite covers spies, accessible queries, typing, clicks, disabled controls, cleanup and class merging. The custom utility cases describe current library behaviour. Verify generated CSS and rendered styles separately once the theme exists.

These tests cannot verify browser layout or accessibility compliance. Playwright and axe integration remain deferred.

## Installed tools

These versions come from the [lockfile](package-lock.json) and installed packages. The [manifest](package.json) lists all direct dependencies and scripts.

- Starter and styling use React 19.3.1, React DOM 19.3.1, TypeScript 6.0.3, Vite 8.4.4, Tailwind CSS 4.3.5 and `@tailwindcss/vite` 4.3.5.
- ESLint 10.17.0 and Prettier 3.10.3 check code and formatting.
- Installed for future UI work are `react-router-dom` 7.18.7, `lucide-react` 1.92.0, `recharts` 3.11.3, `clsx` 2.1.1 and `tailwind-merge` 3.7.3.
- Form and translation libraries are `react-hook-form` 7.93.0, `@hookform/resolvers` 7.0.20, `zod` 4.6.7, `i18next` 27.2.13 and `react-i18next` 18.0.3. These features still need implementation.

See the [project overview](../docs/PROJECT_OVERVIEW.md), [folder guide](../docs/FOLDER_STRUCTURE.md), [design system](../docs/design-system/README.md) and [development progress](../docs/DEVELOPMENT_PROGRESS.md).
