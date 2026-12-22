# ScamShield · application materials

## ScamShield v1.3.0 · deployed project

- Built multilingual risk assessment across messages, email, reviewed OCR transcripts and URLs with server-validated evidence and optional Google Safe Browsing v5 hash-prefix lookups.
- Integrated four provider adapters with quotas, evidence checks and deterministic fallback. Simulated priority restoration across providers. Only Groq was enabled for the restricted production pilot.
- Verified production-mode browser workflows locally. The owner confirmed the expected classifications for 14 synthetic production cases across four scanners.
- Improved recruitment scam detection across sentences. An onboarding-deposit example rose from 12 to 83 in production checks while a genuine delivery message scored 0.

[Live app](https://scamshield-tau-rust.vercel.app) · [Repository](https://github.com/arinmoykar007/ScamShield) · [Case study](CASE_STUDY.md)

Use the version that fits the available space. Check repository and Figma access before sharing links. The live application can be shown without granting source access.

## Two-line CV description

Designed and delivered ScamShield, an AI-assisted full-stack project that explains risk indicators in messages, emails, screenshots and URLs.  
Integrated multilingual OCR, session-based authentication and MongoDB history with a React interface deployed on Vercel and an Express API on Render.

## Three resume bullets

- Translated a Figma design system into responsive React and TypeScript workflows for four scanners, highlighted evidence and actionable safety guidance.
- Integrated Node.js, Express, MongoDB and Tesseract.js for reviewed English, Hindi and Bengali transcripts, configurable scan retention and role-based administration with mandatory TOTP.
- Used AI-assisted development and hosted regression examples to refine contextual scoring. On 12 selected suspicious inputs, cases reaching Moderate risk or higher increased from 4 to 10.

## Detailed project description

ScamShield is an educational web application for reviewing suspicious requests before acting. I directed the design and implementation using AI-assisted coding and testing. The product combines a React workspace with an Express API, a same-origin Vercel proxy and MongoDB Atlas. Members can inspect evidence, correct OCR text, follow safety steps, review saved summaries, report incidents and practice with quizzes. Administrative actions use server-side permissions and mandatory MFA. I compared synthetic checks with hosted behavior and documented where multilingual detection, resource limits and provider eligibility constrain the results.

## Technology summary

**Design and frontend** · Figma, React, TypeScript, Vite, Tailwind CSS, React Router, i18next  
**API and persistence** · Node.js, Express, Zod, Mongoose, MongoDB Atlas  
**Analysis and access** · Contextual rules, Sharp, Tesseract.js, Argon2id, cookie sessions, TOTP  
**Testing and delivery** · Vitest, Testing Library, Supertest, disposable MongoDB replica sets, Git, Vercel, Render

## LinkedIn project description

I built ScamShield to explore a question: what would help someone pause before responding to a suspicious request? The app shows which phrases triggered a warning, explains the concern and offers a safety plan. A screenshot can be converted into editable text before analysis.

I used Figma, React, TypeScript, Node.js and MongoDB with AI-assisted development. Testing the deployed application uncovered cases the local evaluation missed, especially multilingual screenshots. I documented those limits alongside the release. The project demonstrates how design decisions, API behavior and evaluation affect the same user experience.

Try it with fictional examples at [ScamShield](https://scamshield-tau-rust.vercel.app).

## GitHub repository description

Full-stack scam-awareness app with explainable rule-based screening for messages, email, screenshots and URLs, multilingual OCR, moderated reporting and learning exercises. React, TypeScript, Express and MongoDB.
