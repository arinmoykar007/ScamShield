# ScamShield development instructions

These rules apply throughout the project.

## Design and frontend

- Follow the [approved Figma design](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield) and [page mapping](docs/FIGMA_MAPPING.md). State any limits on design access.
- Prioritize desktop layouts during the current phase. Keep typography, spacing, colors and interactions consistent across pages.
- Use React, TypeScript and Tailwind CSS. Use Lucide React for interface icons.
- Reuse components and model variations with props or conditional states. Avoid duplicating code for similar frames.
- Maintain English, Hindi and Bengali support. Keep user-facing strings easy to translate.
- Use semantic HTML, accessible labels, keyboard navigation and visible focus indicators.

## Data and trust

- Keep secrets and private API keys out of frontend code, browser bundles and public environment variables.
- Until backend integration, use clearly identified mock data. Label simulated results visibly in the interface. Never present mock scam scores as genuine detection results.

## Workflow

- Limit changes to the requested task. Leave unrelated files untouched and avoid unnecessary dependencies.
- After code changes, run the appropriate checks, including `npm run build` and `npm run lint` from `frontend/` for frontend work.
- Update [DEVELOPMENT_PROGRESS.md](docs/DEVELOPMENT_PROGRESS.md) after completing development tasks. Record changes, checks and outstanding issues. Separate planned work from implemented behavior.
- Review changes before reporting completion. Explain important changes in beginner-friendly language.
- Do not commit or push to GitHub without explicit approval.
