# ScamShield

ScamShield is a digital safety project that aims to help people check suspicious messages, emails, screenshots and links, understand warning signs and decide what to do next.

## Current status

F00–F17 and B00–B23 are complete for local development. All four B21–B23 review screens are approved. See the [integration handoff](docs/B21_B23_IMPLEMENTATION.md) for verified workflows, test results and remaining limitations. B24 deployment has not started.

Before public release, confirm Figma sharing, asset licensing and attribution, and the exposure of personal Git email metadata. Repository visibility changes require explicit approval.

The live app supports four scanners, local OCR, optional AI indicator prioritization, history, reporting, learning, account settings and administration. External URL reputation and general email delivery remain unavailable.

## Technology

- React, TypeScript, Vite, Tailwind CSS v4, ESLint and Prettier are configured.
- Interface tools include Lucide React, React Router, React Hook Form, Zod with Hook Form resolvers, clsx, tailwind-merge, Recharts and i18next with React bindings. These libraries are installed.
- Node.js, Express, MongoDB and Mongoose provide authenticated services. Live mode uses the configured database.

## Repository layout

- [frontend/](frontend/README.md) contains the starter, package manifests and development tools.
- [docs/](docs/PROJECT_OVERVIEW.md) contains the product plan, roadmap, mappings and [verified design specifications](docs/design-system/README.md).
- [Figma design system](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=0-1) is the original design reference.

## Start ScamShield on Windows

Use Node.js 24.19 or a compatible newer release with npm. On a fresh checkout run `npm.cmd ci` once in each of `backend` and `frontend`. Configure private `backend/.env` using the [environment instructions](docs/B21_B23_IMPLEMENTATION.md#run-locally-on-windows). Use only an authorized database. Normal backend startup can create indexes and live actions can write records.

Double-click [Start-ScamShield.bat](Start-ScamShield.bat) in the repository root. Keep both terminal windows open. The launcher reuses recognized services and starts missing ones. It checks the API on port 4000, MongoDB readiness and the live proxy before opening [ScamShield](http://localhost:5173). It does not install packages, change credentials or update Atlas network rules. To check running services without starting anything or opening a browser, run `.\Start-ScamShield.bat --check` from the root in PowerShell.

**Shutdown** — Press Ctrl+C in each development terminal you started. Confirm termination if prompted, then close the windows. Closing the browser leaves both servers running.

### Manual startup and mock mode

For live mode use two PowerShell windows from the root.

```powershell
Set-Location backend
npm.cmd run dev
```

```powershell
Set-Location frontend
npm.cmd run dev -- --mode live
```

Visit http://localhost:5173. For mock mode stop the live frontend and run `npm.cmd run dev` in `frontend` without the live flag. Mock mode needs no backend.

### Troubleshooting

- If startup times out after 60 seconds, inspect the backend and frontend windows. Stop failed watchers before trying again. For a slow start use `.\Start-ScamShield.bat --check` and open the site manually once ready.
- If a port is occupied, check for a mock frontend or another application. Stop only a service you recognize and control. The launcher never kills a process.
- If MongoDB is unavailable, check the private environment file, the scamshield database name, database credentials, replica set or cluster availability, DNS, index permissions and your current IP entry in Atlas. Keep certificate verification enabled and limit network access to authorized addresses. Never paste secrets into logs or issues.
- Use `PORT=4000` and include `http://localhost:5173` in `ORIGINS`. A missing dependency requires `npm.cmd ci` in the affected package.

From the frontend folder, run `npm run build` to check TypeScript and create a production build. Run `npm run lint` to check code with ESLint.

## Project guides

- [Scope and planned features](docs/PROJECT_OVERVIEW.md)
- [Where files belong](docs/FOLDER_STRUCTURE.md)
- [Development progress and F00–F17 roadmap](docs/DEVELOPMENT_PROGRESS.md)
- [Figma page mapping](docs/FIGMA_MAPPING.md)
- [Instructions for coding agents](AGENTS.md)
