# ScamShield

## v1.2.0 release notes · local candidate

The public link still points to the existing release. This candidate improves English, Hindi, Bengali and mixed-script detection, including credential requests, payment redirection and warnings. Screenshot recognition can split tall images before transcript review. Small or faint text may still fail.

The live client uses rules by default. An optional Google Safe Browsing v5 check sends a four-byte domain-root hash prefix after consent. A no-match result cannot establish safety. Real scan text stays out of Gemini. Separate synthetic experiments tested evidence-checked AI interpretation.

On [64 fresh scenarios](docs/TESTING_AND_EVALUATION.md#u25-independent-evaluation), the rules caught 23 of 32 scams and flagged none of 24 genuine examples. Eight ambiguous cases were scored separately. See the [deployment checklist](docs/B24_DEPLOYMENT.md#v120-upgrade-checklist) before promoting this candidate.

### Local candidate setup

Use Node 24.19+, install both packages with `npm ci` in each folder and configure the ignored `backend/.env` for the development database. Keep external services off for regression tests. On Windows use `Start-ScamShield.bat` and check running services with `Start-ScamShield.bat --check`. The API uses port 4000 and live Vite uses 5173. Standard Atlas startup has been intermittent. A separate local verification used default address selection with TLS verification intact. The launcher itself still uses the standard startup path.

**Review a suspicious message, email, screenshot or URL before acting.** ScamShield highlights the evidence behind a risk score and suggests a next step in English, Hindi or Bengali.

[Live application](https://scamshield-tau-rust.vercel.app) · [Design case study](portfolio/CASE_STUDY.md) · [Screenshot gallery](portfolio/CASE_STUDY.md#screen-gallery) · [Developer guide](#start-scamshield-on-windows) · [v1.0.0](https://github.com/arinmoykar007/ScamShield/tree/v1.0.0)

![Four input choices in the local ScamShield workspace](portfolio/screenshots/scanner.png)

## Why ScamShield

A legitimate payment reminder and a disconnection threat can both mention a deadline. Someone deciding whether to respond needs to see which action is being requested and why it matters. ScamShield combines contextual signals, highlights matching text and offers a safety checklist. For a demonstration, use synthetic content such as “Send your OTP immediately” and compare it with “Never share your OTP”.

| Scanner | What the user provides | What to review |
| --- | --- | --- |
| Message | SMS or chat text | Requests for secrets, payment pressure and offers |
| Email | Sender, subject and body | Identity claims, links and instructions. Sender ownership remains unverified. |
| Screenshot | A cropped PNG or JPEG, or a manual transcript | Check the editable OCR text before analysis. |
| URL | A complete HTTP or HTTPS address | Host and path indicators. The app does not visit the destination. |

| Evidence and risk | Saved summaries |
| --- | --- |
| ![Local result with highlighted evidence](portfolio/screenshots/result.png) | ![Local history of synthetic scans](portfolio/screenshots/history.png) |

These are local B25 interface captures with synthetic data. Earlier scores and controls can differ from the released build.

## v1.1.0 candidate · local review only

The [released v1.0.0](https://github.com/arinmoykar007/ScamShield/tree/v1.0.0) remains the hosted baseline. This candidate removes the unavailable optional AI control, keeps screenshot upload consent separate from transcript review and improves translated guidance. OCR remains server-side with the same upload, pixel and time limits. Tall images can be split at a clear gap. The rules address multilingual credential requests, fees, earnings lures, changed beneficiaries and suspicious billing hosts.

[Candidate results and limitations](docs/TESTING_AND_EVALUATION.md#v110-candidate) include a remaining false positive. Review recognized text before acting. A low score cannot guarantee safety. Hosted verification and release approval are pending.

## ScamShield v1.0.0 release notes

[Open ScamShield](https://scamshield-tau-rust.vercel.app) · [Backend health](https://scamshield-backend-hqjz.onrender.com/api/v1/health) · [Verification record](docs/DEVELOPMENT_PROGRESS.md)

ScamShield is a deployed full-stack portfolio application and educational scam-awareness tool. Members can review highlighted evidence and safety steps for messages, emails, reviewed screenshot transcripts and URLs. The release includes a dashboard, scan history, community reporting, learning, profile settings and role-protected administration with mandatory TOTP.

**Risk scores indicate warning signs.** They are not fraud probabilities. A low score cannot establish safety. Verify sensitive requests independently. The selected hosted checks rated 4/4 genuine cases Low and 10/12 suspicious cases Moderate or higher, up from 4/12. Neither these checks nor the synthetic evaluation establishes real-world accuracy or guarantees fraud prevention.

- Review OCR text before scanning. Large or dense screenshots can fail on free hosting. Hindi screenshot and direct-text scores differed for one job offer. The cause remains unknown. A Bengali lottery fee was underestimated, and mixed-language credential theft was missed even as direct text.
- Two synthetic gaps remain. A payment redirection to another beneficiary and a billing-themed verification URL with an OTP path both scored zero. URL checks assess structure only. External reputation and Gemini semantic analysis are unavailable.
- Email verification and email-based password recovery are unavailable while delivery is disabled. Free-tier cold starts can delay requests, and limited CPU and memory constrain OCR.

The release uses Vercel, Render and MongoDB Atlas. See the [deployment guide](docs/B24_DEPLOYMENT.md) for operator procedures. The [verification report](docs/TESTING_AND_EVALUATION.md) separates local tests from hosted observations. The documentation and portfolio package follows the tagged release.

Before public release, confirm Figma sharing, asset licensing and attribution, and the exposure of personal Git email metadata. Repository visibility changes require explicit approval.

## Technology

- React, TypeScript, Vite, Tailwind CSS v4, ESLint and Prettier are configured.
- Interface tools include Lucide React, React Router, React Hook Form, Zod with Hook Form resolvers, clsx, tailwind-merge, Recharts and i18next with React bindings. These libraries are installed.
- Node.js, Express, MongoDB and Mongoose provide authenticated services. Live mode uses the configured database.

## Repository layout

- [frontend/](frontend/) contains the React application and the Vercel API function.
- [backend/](backend/) contains Express routes, Mongoose models, OCR processing and backend tests.
- [docs/](docs/PROJECT_OVERVIEW.md) contains the product plan, roadmap, mappings and [verified design specifications](docs/design-system/README.md).
- [Figma design system](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=0-1) is the original design reference.

## How it runs

The browser calls `/api/v1` on the Vercel website. A server-side function forwards requests to Express on Render. The API checks the session and permissions, calls the shared detection rules and stores permitted summaries in MongoDB Atlas. Sharp and Tesseract.js process screenshots on the backend. The local live frontend uses Vite's development proxy.

[Architecture](docs/ARCHITECTURE.md) · [API reference](docs/API_REFERENCE.md) · [Database](docs/DATABASE.md) · [Security and privacy](docs/SECURITY_AND_PRIVACY.md)

## Start ScamShield on Windows

Install Git and Node.js 24 with npm. For a fresh checkout, run these commands in PowerShell from your preferred parent directory.

```powershell
git clone https://github.com/arinmoykar007/ScamShield.git
Set-Location ScamShield
npm.cmd --prefix frontend ci
npm.cmd --prefix backend ci
if (-not (Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
```

Edit the private `backend/.env` locally. Use a development replica set or a separate authorized Atlas development database with transaction and index permissions. For Atlas, allow your current address. Never use production records for development.

| Variable | Development requirement |
| --- | --- |
| `NODE_ENV`, `PORT`, `ORIGINS` | Development mode, API port 4000 and the exact local Vite origin on port 5173 |
| `MONGODB_URI` | A private URI selecting `scamshield`. Production explicitly requires `scamshield_production`. |
| `SECURITY_KEY` | Generate an independent random 32-byte key locally, represented as 64 hexadecimal characters. Keep it stable and private. |
| `OCR_ENABLED` | Optional boolean switch. Local OCR uses bundled models. |
| `GEMINI_ENABLED`, `RESEND_ENABLED` | Leave disabled. No external account is needed for the core scanners. |

Keep values out of Git, browser variables and screenshots. The [Windows setup notes](docs/B21_B23_IMPLEMENTATION.md#run-locally-on-windows) cover prerequisites and historical checks.

Backend startup can create indexes. Live actions can write records.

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

## Test and build

Run from the repository root. Backend integration tests use disposable MongoDB and may need to download a test binary on first use. Start with the targeted examples. Omit the file arguments for the full suites.

```powershell
npm.cmd --prefix backend test -- test/context.test.ts test/scan.test.ts
npm.cmd --prefix frontend test -- src/features/scans/scans.test.tsx src/services/live.test.ts
npm.cmd --prefix backend run typecheck
npm.cmd --prefix backend run build
npm.cmd --prefix frontend run build -- --mode live
foreach ($package in 'backend','frontend') {
    npm.cmd --prefix $package run lint
    npm.cmd --prefix $package run format:check
}
```

## Deployment and privacy

1. Follow the [Atlas and Render instructions](docs/B24_DEPLOYMENT.md#render). Use the repository root for Render, install both packages and start the compiled backend. Configure the production database, verified TLS, one frontend origin and independent server secrets.
2. Follow the [Vercel instructions](docs/B24_DEPLOYMENT.md#vercel). Use `frontend` as root, the live build and `dist` output. A plain frontend build selects mock mode. The function requires the pinned `BACKEND_URL` and shared `ORIGIN_SECRET` on the server only. Check the pin before using a different backend.
3. Use matching revisions. Check Render health and readiness, then confirm a guest session through the frontend proxy and a denial on direct backend session access.

Sessions use HTTP-only cookies and CSRF protection. Administrators require a second factor. Saved scan summaries omit originals. Reports and support requests store separate submitted content. Remove personal details before submission.

## Future work

Priorities for a future iteration include comparing OCR text with corrected transcripts, improving mixed-language and advance-fee detection, and evaluating broader examples with independent reviewers. External reputation and email recovery would need separate privacy and operational review. These are proposals.

## Portfolio

[Case study](portfolio/CASE_STUDY.md) · [CV and LinkedIn copy](portfolio/RESUME_CONTENT.md) · [Interview guide](portfolio/INTERVIEW_PREPARATION.md)

## Project guides

- [Scope and planned features](docs/PROJECT_OVERVIEW.md)
- [Where files belong](docs/FOLDER_STRUCTURE.md)
- [Development progress and F00–F17 roadmap](docs/DEVELOPMENT_PROGRESS.md)
- [Figma page mapping](docs/FIGMA_MAPPING.md)
- [Instructions for coding agents](AGENTS.md)
