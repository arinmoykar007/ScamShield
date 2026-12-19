# ScamShield

ScamShield is a digital safety project that aims to help people check suspicious messages, emails, screenshots and links, understand warning signs and decide what to do next.

## ScamShield v1.0.0 release notes

[Open ScamShield](https://scamshield-tau-rust.vercel.app) · [Backend health](https://scamshield-backend-hqjz.onrender.com/api/v1/health) · [Verification record](docs/DEVELOPMENT_PROGRESS.md)

ScamShield is a deployed full-stack portfolio application and educational scam-awareness tool. Members can review highlighted evidence and safety steps for messages, emails, reviewed screenshot transcripts and URLs. The release includes a dashboard, scan history, community reporting, learning, profile settings and role-protected administration with mandatory TOTP.

**Risk scores indicate warning signs.** They are not fraud probabilities. A low score cannot establish safety. Verify sensitive requests independently. The selected hosted checks rated 4/4 genuine cases Low and 10/12 suspicious cases Moderate or higher, up from 4/12. Neither these checks nor the synthetic evaluation establishes real-world accuracy or guarantees fraud prevention.

- Review OCR text before scanning. Large or dense screenshots can fail on free hosting. Hindi screenshot and direct-text scores differed for one job offer. The cause remains unknown. A Bengali lottery fee was underestimated, and mixed-language credential theft was missed even as direct text.
- Two synthetic gaps remain. A payment redirection to another beneficiary and a billing-themed verification URL with an OTP path both scored zero. URL checks assess structure only. External reputation and Gemini semantic analysis are unavailable.
- Email verification and email-based password recovery are unavailable while delivery is disabled. Free-tier cold starts can delay requests, and limited CPU and memory constrain OCR.

The release uses Vercel, Render and MongoDB Atlas. See the [deployment guide](docs/B24_DEPLOYMENT.md) for operator procedures. B29 documentation and portfolio deliverables remain deferred.

Before public release, confirm Figma sharing, asset licensing and attribution, and the exposure of personal Git email metadata. Repository visibility changes require explicit approval.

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

### Live member access

Launch the live app and [create a member account](http://localhost:5173/signup) using a full name, email, password and matching confirmation. Accept the terms. New passwords require 15–128 characters without composition rules. Registration signs you in and opens the dashboard. Use [Log in](http://localhost:5173/login) for an existing account. Verification is optional for member access. A session lasts 15 minutes by default or one hour when requested at login. Enrolled MFA remains mandatory.

Email is an account identifier until ownership is verified. Use an address you control. With email delivery disabled, Forgot password explains that email recovery is unavailable. No public route uses a development outbox. Old codes are invalid. With genuine delivery configured, request a fresh reset code and use it within 15 minutes with a new password. Only the latest proof works. Sessions are revoked after reset. Optional verification is available under Account security when delivery is enabled.

### Owner-only local recovery

This is a privileged database operation for the project owner, never an ordinary support flow. Obtain separate approval for the exact account first. Independently confirm the owner's identity, the intended development database and the matching member document in Atlas. Privately note the 24-character hexadecimal portion of its MongoDB `_id`. An email or ID alone is not proof of identity. Never send these details, secrets or passwords through chat.

1. Stop your own local app terminals. On a trusted operator workstation use the private development configuration with authorized database access. Do not copy production secrets or change production mode to run the tool.
2. From the repository root in PowerShell run the following only after approval.

   ```powershell
   Set-Location backend
   node --env-file=.env --import tsx owner-recovery.ts --confirm
   ```

3. At the hidden prompts enter the approved member ID, registered email, new password and confirmation. No input is echoed. Cancel with Ctrl+C if any details are uncertain.
4. After success restart `Start-ScamShield.bat` and log in with the original email and new password. The command replaces the Argon2id hash, revokes sessions and proofs and records an audit event. Account ID, verification status, preferences, reports and history are retained. It refuses production mode, verified users, suspended users, administrators and MFA accounts. No server route or npm startup command invokes it.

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
