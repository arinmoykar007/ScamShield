# ScamShield development instructions

Apply these rules throughout the project. Keep user changes intact. Do not skip ahead, implement unrelated features, stage, commit or push without authorization.

## Workflow for each task

1. Read the [product and architecture guide](docs/PROJECT_OVERVIEW.md), [folder guide](docs/FOLDER_STRUCTURE.md) and relevant task documentation.
2. Identify the authorized task in [development progress](docs/DEVELOPMENT_PROGRESS.md). Check repository status and scope before editing.
3. For UI work, use the [page mapping](docs/FIGMA_MAPPING.md) to inspect the original Figma frame or component. State access limits and distinguish supplied evidence from direct inspection.
4. Read the [verified specifications](docs/design-system/README.md). Never invent tokens, dimensions or bindings. Documentation approval alone does not authorize implementation.
5. Identify reusable components before creating new ones. Model variations with typed props and states.
6. Implement only the approved scope. Preserve the original identity and avoid unnecessary dependencies. Document design defects and propose corrections before making major design changes.
7. Review the diff and run relevant checks. For frontend work run `npm run build`, `npm run lint` and `npm run format:check` from `frontend/`.
8. For implemented UI, exercise interactions, keyboard access and languages in the browser using the [20 visual checks](docs/design-system/VERIFICATION.md).
9. Compare the browser result with original frames at applicable desktop and laptop widths.
10. Fix in-scope issues and repeat affected checks. Report blockers and discrepancies. Leave tasks open when required checks fail or remain unperformed.
11. Update development progress with changes, evidence and outstanding issues. Keep plans distinct from working features.
12. Report files changed, checks, actual results and limitations in plain language. Never claim unperformed Figma or browser testing. Stop for approval.

## Implementation standards

- Use React, meaningful TypeScript types, Tailwind CSS and Lucide React icons. Keep components maintainable. Match the approved logo, colours, spacing, typography, borders and interaction patterns.
- Follow the product guide for responsive desktop sizing and component-specific preferences. Mobile design requires separate approval.
- Keep strings translatable in English, Hindi and Bengali. Use semantic HTML, accessible labels, keyboard navigation and visible focus indicators. Test translated content and contrast.
- Keep credentials, private keys and sensitive data out of source, browser bundles, public folders and frontend environment variables. Follow the product guide for untrusted input and private history.
- Clearly label simulated authentication and results in the UI. Never present mock scores as genuine detection or client checks as production security.
