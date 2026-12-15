# ScamShield

ScamShield is a digital safety project that aims to help people check suspicious messages, emails, screenshots and links, understand warning signs and decide what to do next.

## Current status

F01 covers project initialization. The frontend runs the original React and Vite starter site. Tailwind CSS is configured and visually verified. The approved design and source folders are ready for future work. Scanners, accounts, routing and backend services are still planned.

## Technology

- React, TypeScript, Vite, Tailwind CSS v4 and ESLint are in use.
- Planned interface tools include Lucide React, React Router, React Hook Form, Zod, Recharts and i18next with React bindings. These libraries are installed.
- Backend and database choices remain open.

## Run the frontend

Use Node.js and npm. Open a terminal at the project root and enter the frontend folder.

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
- [Development progress](docs/DEVELOPMENT_PROGRESS.md)
- [Figma page mapping](docs/FIGMA_MAPPING.md)
- [Instructions for coding agents](AGENTS.md)
