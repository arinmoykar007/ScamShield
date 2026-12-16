# F04–F06 implementation and review

**F04, F05 and F06 are complete and approved.** All six screenshots passed final visual review without blocking issues. Baseline was clean main at `d5e2f42e6e800695ed23e24b00b0bac71c20199f` with 14 commits. The [route map](FIGMA_MAPPING.md#f04f06-route-map) links the approved scope to the [manifest](../frontend/src/routes/manifest.ts). F07 has not started.

## Running the preview

Run `npm run dev` from `frontend/`. Start at `/`. A production host must serve the application entry for client routes on reload. Development also includes `/design-system`. The production build omits the development route and gallery modules.

- PublicLayout shares the page-specific navbar, account actions, CTA and footer. Public content is grouped by section and reused by PublicPage, Features and Interactive. Review actions in feature previews disclose unavailable live tools. Contact validates locally and never sends a message. The policy is draft prototype copy.
- AuthLayout uses AuthPanels with page-specific widths. Select User demo or Admin demo on the same login form and enter any made-up password. The administrator must enter the displayed fictional second factor. Public registration always opens user onboarding. It creates no persistent account. Use the fictional demo identities for subsequent logins.
- The AuthService interface separates simulated behaviour from React. Mock login limits repeated invalid attempts in the current tab. Recovery always returns the same message and opens a local email preview. Its in-memory window is single-use and lasts ten minutes. Resend has a 30-second cooldown. Reload clears all state. No real reset link, email, stored password or user-entered verification code is retained.
- Sessions last 15 minutes. Remember me extends the user demo to an hour in the current tab. A two-minute warning offers extension or logout. Workspace logout requests confirmation. The mock role check and timers provide no actual authentication or access control. Real sessions, server authorization, rate limits, secret handling and delivery require future backend work.
- The existing navigation specimen and both workspace roles compose WorkspaceFrame. The selected sidebar item drives the route and breadcrumb. Menus, unread state and language selection are local. F07–F13 routes identify their placeholder status and show no fabricated scan results.

## Reference comparisons and adaptations

Read-only Figma inspection covered public, authentication, state and workspace frames. The six requested Chrome captures are representative crops. They do not establish complete visual parity.

- At 1440px the public header measured 95px, landing hero 542px, CTA 289px and footer 240px against approximately 95, 543, 288 and 242px. The public header uses the page composition. The footer adds language selection. The hero uses fluid equal tracks inside the public inset to avoid the source row extending beyond its content bounds. Approved icons stand in for unnamed vector groups. The visible analysis, feature previews and workflows are illustrative.
- The authentication reference uses 560px and 880px panels. The specified 440px form cap takes precedence over individual frame widths such as 512px on login. The form grows for demo controls, instructions, errors and strength guidance. The email action opens a preview. Signed-out and reset-success copy avoids claiming server operations. The admin challenge uses the approved OTP control.
- Workspace sidebars keep 248px and 72px widths. Both use the approved 72px topbar including the admin adaptation from its 64px reference. Role-specific destinations and approved account, notification and language controls replace static navigation glyphs. Feature content remains deferred.
- i18next supplies Hindi and Bengali translations for selected navigation labels and headings with English fallback. Long-form content, form labels, feedback and most destination labels remain English. New copy uses dark body and placeholder colours and stronger blue links. The [F03 audit](F03_FINAL_AUDIT.md) carries five contrast concerns, 20 pending visual checks, regular-only multilingual fonts, uncertain master-symbol provenance, manual screen-reader and native zoom checks, and outstanding visual comparison. No WCAG or complete parity claim.

## Evidence

The full suite passed 788/788 tests and the build passed. After localized corrections, 10/10 affected tests passed along with lint, formatting and the build. A production JS marker search found no showcase content. No dependencies were installed.

Chrome verification covered six desktop widths of 1024, 1280, 1366, 1440, 1600 and 1920px. Public and account screens and both workspace modes showed no detected page overflow or missing images. Exercised FAQ filtering, feature anchors, quiz, simulated contact, language changes, registration, welcome, recovery, login, administrator challenge, workspace toggles, role denial, menu Escape, logout cancellation and confirmation. A controlled browser clock change exercised the warning, extension and expiry. A redirect race during logout was corrected and verified. No external services were used.

The six approved screenshots remain local and ignored in `frontend/test-results/f04-06/` — `landing-1440.png`, `landing-1024.png`, `features-1440.png`, `login-1440.png`, `signup-1024.png` and `workspace-1440.png`.
