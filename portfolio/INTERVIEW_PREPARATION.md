# Explaining ScamShield in an interview

## v1.3.0 release evidence

**What did the production checks establish?** All 14 synthetic inputs met their expected classifications. That does not establish real-world accuracy or isolate the contribution of enhanced analysis. Only the restricted pilot was enabled. The latest response failed evidence validation. Four-provider failover and recovery were simulated.

## v1.2.0 release questions

**When can the model change the score?** After an eligible member opts in, the backend checks the proposed score against cited evidence, totals and strong independent findings. Risk protection rejected a downgrade in production. A later assisted assessment passed for a registration fee at 65 High.

**How did you test provider recovery?** On each new eligible scan the backend checks consent, quota and cooldown before requesting an assessment. Simulations covered recovery. Production demonstrated recovery for the restricted pilot only; other services remained subject to eligibility and shared-capacity limits.

**How did a successful HTTP request fail?** Google returned protobuf to a JSON decoder. Explicit JSON negotiation restored two live no-match responses. A four-byte prefix can collide, so enforcement needs a local full-hash match. Positive matches were tested with fixtures only.

**Which result would you improve first?** In the earlier U25 study, email recall was 4/8. A late password request scored 28. I would collect a separate set of long emails and legitimate warnings before considering changes. A 64-case synthetic exercise cannot establish real-world reliability.

[Live site](https://scamshield-tau-rust.vercel.app) · [Design walkthrough](CASE_STUDY.md) · [System diagram](../docs/ARCHITECTURE.md) · [Evidence](../docs/TESTING_AND_EVALUATION.md)

Use these as speaking notes. Start with a user decision, trace one request, and finish with a limitation you can demonstrate. Adjust any first-person claim to match your own work.

## 30 seconds

ScamShield is a deployed full-stack project that helps people review suspicious messages, emails, screenshots and URLs. It highlights what triggered a warning and suggests what to do next. I used React, TypeScript, Express and MongoDB for full-stack development. The most interesting challenge was working out when a word like “OTP” signals theft and when it appears in perfectly legitimate safety advice.

## One minute

If I say “never share your OTP” and “send your OTP immediately,” both sentences contain the same sensitive term. The action is different. ScamShield uses that context to explain why a request looks risky. It supports four input formats and lets the user correct screenshot text before scoring.

I designed the interface around the evidence and next action. The React frontend runs on Vercel. It calls a Node and Express API on Render through a same-origin proxy. MongoDB Atlas stores account records and optional scan summaries. The project also includes a learning centre, moderated reporting and an administrator workspace with mandatory two-factor authentication.

I used development tools to implement and test the project, then checked the hosted behavior. The biggest lesson was that good synthetic scores can hide real failures. In an earlier build a mixed-language phishing example still scored zero, so I documented it.

## Three-minute technical walkthrough

**Start with the interaction.** Imagine a message threatening to disconnect electricity unless the reader pays immediately. A normal bill can mention a deadline too. I wanted the interface to explain the combination of pressure, threatened loss and financial action. The user chooses an input type, submits it, sees a risk band and can inspect the exact evidence behind it.

**Trace the network request.** The browser uses the website's own API path. A Vercel function forwards the request to Render and replaces untrusted forwarding information. Express checks the session, authorization and request schema. The browser cannot assign a trusted score or grant itself a role. MongoDB stores the session digest and expiry. For enrolled accounts the password step creates a limited challenge. A successful second factor rotates it into an active session.

**Explain the analysis.** The server runs deterministic rules shared with the frontend project. It checks nearby phrases for action and pressure, handles warnings and examines links separately. The strongest match in each family contributes once. The maximum is 100. A score of 80 means Critical on this scale. It does not mean an 80 percent probability of fraud. The API returns matched text and positions. The frontend checks those positions before highlighting. If history is enabled, only a summary is saved.

**Explain the exception.** A screenshot adds a stage before the ordinary scan. Sharp prepares the image, and Tesseract.js reads it using packaged language models. The user reviews the text. I keep that correction step because a missing word can change whether an instruction sounds threatening. Processing runs under capacity and time limits on free hosting, so there is also manual entry.

**Finish with evidence and ownership.** I used development tools for code generation, troubleshooting and test design, with human review and hosted checks. The selected suspicious examples reaching at least Moderate improved from four to ten out of twelve. Four genuine examples stayed Low. I would never present this small exercise as general accuracy. A Hindi job offer scored differently as text and as an image. A mixed-language credential request was missed in both forms. My next experiment would save synthetic transcript pairs, compare them before scoring and have independent reviewers label additional examples.

## 28 questions to practice

### Design and frontend

1. **Who is this for?** Someone unsure whether to reply, pay or follow a link. A second use is practicing recognition through lessons and scenarios. These are intended audiences, not measured usage demographics.
2. **Why four scanners?** Their inputs differ. Email needs sender and subject, screenshots need review and URLs need structural checks. They converge on one result contract.
3. **Why React and TypeScript?** Reusable editors, status states and result components share typed data. Runtime checks still matter because a server can send unexpected JSON.
4. **How did Figma influence implementation?** Page mappings and verified specifications guided layout, navigation, controls and risk states. I compared implementation evidence with the approved references.
5. **How did you handle accessibility?** Pair risk colors with words and numbers, label controls and check keyboard behavior. Earlier checks sampled contrast, translated layouts and widths from 320 to 1440 pixels.
6. **How do you distinguish demo and live mode?** Default development can use fixtures. Live mode calls the API. I verify the network response, rule version and returned evidence before attributing behavior to the server.

### Data and API

7. **What belongs on the server?** Authentication, permissions, input validation, OCR, authoritative scoring, persistence and grading. The client collects input, handles progress and renders validated results.
8. **Why MongoDB?** Preferences, summaries and support threads map naturally to documents. Mongoose adds schemas and indexes. A relational database could also work, especially for complex joins.
9. **Where do transactions matter?** The first administrator account, guard and audit must succeed together. History creation also checks the current preference revision to avoid persisting against a stale choice.
10. **How does history stay private?** Reads filter by owner and expiry. Saved rows keep risk, signals and actions without the original text. Reports and support messages have different storage policies.
11. **What does an index do here?** It helps MongoDB find a user's newest scans efficiently. A unique index also rejects duplicate emails. TTL indexes eventually remove expired records.
12. **What happens when a report is published?** The user opts in and a moderator reviews it. Community records expose limited fields rather than the full private report.

### Detection and OCR

13. **Did you train a classifier?** I integrated external models with deterministic rules and evidence validation. Tesseract extracts text. Only the restricted pilot was demonstrated for assisted production scoring.
14. **How is a score calculated?** Take the strongest contribution per signal family, account for related pressure and cap the sum. Low starts at 0, Moderate at 30, High at 60 and Critical at 80.
15. **Can you give a concrete example?** “Send your OTP immediately” scores 93 from 65 credential points and 28 pressure points. “Never share your OTP” is a warning and scores zero in the tested example.
16. **Why can a score be Unknown?** Insufficient usable input can leave no defensible score. A zero on scorable text only says no weighted evidence was found.
17. **How do highlights stay accurate?** Detection maps normalized positions to the original string. The server and client compare the indicated substring with the matched text.
18. **What does URL analysis prove?** It can show HTTP, a misleading host or a credential path. The app does not open the site or confirm its reputation.
19. **Why let a user correct OCR?** An OCR error can remove a crucial action or negation. Corrections go through the reviewed-text path without reusing a signature for different text.
20. **How would you debug a missed screenshot?** Compare the reviewed transcript against the intended words, then submit identical text directly. Different text suggests extraction loss. Equal low scores suggest investigating the detection rules too.
21. **How good is detection?** On 64 synthetic cases, 30 of 32 strong cases reached High. Twenty-four ordinary cases stayed below High and eight were ambiguous. The hosted test used a different cutoff and inputs. Neither estimates population accuracy.

### Authentication, operations and ownership

22. **How are passwords protected?** Argon2id creates a one-way password hash. The server verifies a candidate against that hash and stores a digest of the session identifier separately.
23. **What protects administrators?** Server-side permissions, mandatory TOTP and fresh proof for sensitive changes. Initial provisioning is terminal-only and guarded against repetition. Operator identity does not assert email verification.
24. **Why both a cookie and CSRF protection?** A browser can send cookies automatically. Mutating requests also need a trusted origin and the current session's CSRF proof. The proxy's origin proof serves a separate server-to-server purpose.
25. **How is it deployed?** Vercel serves the frontend and API function. Render runs Express and OCR. Atlas holds isolated production data. Health checks distinguish a live process from database readiness.
26. **What happens on a cold start or provider outage?** A session read can take longer. Avoid replaying writes automatically. Manual entry remains available when OCR fails and the detection engine works without external services.
27. **How did you use development tools?** I used them for implementation assistance, debugging, tests and documentation. I set priorities and acceptance criteria, reviewed results and supplied hosted counterexamples. I can explain the request path and the limits of the evidence.
28. **What would you improve first?** Compare multilingual screenshots with exact corrected text, add independently reviewed cases and measure misses separately from false alarms. Prioritize credential theft and coercive payment cases.

## Five-minute demo

| Time      | Action                                                                                                                                  | What to explain                                                              |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 0:00–0:40 | Open the landing page and a prepared synthetic member workspace.                                                                        | Show the problem and four choices. Allow for a cold start before presenting. |
| 0:40–1:45 | Compare the two OTP sentences from question 15.                                                                                         | Point to an exact highlight, its contribution and one safety step.           |
| 1:45–2:35 | Upload a small synthetic text image, then review the transcript.                                                                        | Explain consent, the language selector and manual fallback.                  |
| 2:35–3:15 | Analyze `http://bank-security-alert.example/verify/password/otp` as text.                                                               | Explain the structural warning without navigating to the URL.                |
| 3:15–4:15 | Show a synthetic saved summary, a lesson and the report form.                                                                           | Explain retention, practice and moderation. Do not submit a public report.   |
| 4:15–5:00 | Show the [local admin screenshot](screenshots/admin.png) and [evaluation table](../docs/TESTING_AND_EVALUATION.md#hosted-observations). | Explain access controls, one missed case and the next experiment.            |

Use a disposable local account if writes are undesirable on the hosted system. Keep developer tools, account identifiers, authenticator screens and real history off the projector. If the network fails, use the [labeled local gallery](CASE_STUDY.md#screen-gallery) and say which parts are prerecorded.
