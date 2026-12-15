# ScamShield

ScamShield is a digital safety project that aims to help people check suspicious messages, emails, screenshots and links, understand warning signs and decide what to do next.

## Current status

F00, F01 and F02 are complete and approved. F03 planning is underway. Local `main` tracks `origin/main` on the [private GitHub repository](https://github.com/arinmoykar007/ScamShield). The frontend still runs the React and Vite starter with Tailwind CSS configured and tested. The product and backend have not been implemented or deployed.

Before public release, confirm Figma sharing, asset licensing and attribution, and the exposure of personal Git email metadata. Repository visibility changes require explicit approval.

Planned features include message and email analysis, screenshot OCR, URL reputation checks, explainable risk indicators, highlighted warnings and safety advice. Future accounts will support scan history, community reporting, a Learning Centre with quizzes, profiles and settings. The plan includes an administrator panel and English, Hindi and Bengali interfaces.

## Technology

- React, TypeScript, Vite, Tailwind CSS v4, ESLint and Prettier are configured.
- Planned interface tools include Lucide React, React Router, React Hook Form, Zod with Hook Form resolvers, clsx, tailwind-merge, Recharts and i18next with React bindings. These libraries are installed.
- The planned backend uses Node.js, Express, MongoDB and Mongoose for private data, authentication and analysis services. Backend work follows the frontend roadmap. No database or external API is configured.

## Repository layout

- [frontend/](frontend/README.md) contains the starter, package manifests and development tools.
- [docs/](docs/PROJECT_OVERVIEW.md) contains the product plan, roadmap, mappings and [verified design specifications](docs/design-system/README.md).
- [Figma design system](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=0-1) is the original design reference.

## Run the frontend

Use Node.js 24 and npm as in the verified setup. Open a terminal at the project root and enter the frontend folder.

```sh
cd frontend
```

On a fresh copy, run `npm ci` once to install the versions in the lockfile. Skip this step if dependencies are already installed.

```sh
npm run dev
```

Open the local address printed by Vite. Expect the starter page. Press Ctrl+C in that terminal to stop the server.

From the frontend folder, run `npm run build` to check TypeScript and create a production build. Run `npm run lint` to check code with ESLint.

## Project guides

- [Scope and planned features](docs/PROJECT_OVERVIEW.md)
- [Where files belong](docs/FOLDER_STRUCTURE.md)
- [Development progress and F00–F17 roadmap](docs/DEVELOPMENT_PROGRESS.md)
- [Figma page mapping](docs/FIGMA_MAPPING.md)
- [Instructions for coding agents](AGENTS.md)
