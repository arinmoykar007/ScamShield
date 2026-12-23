# ScamShield · Designing a pause before payment

## v1.3.0 · validating an enhanced assessment

The latest enhanced assessment failed evidence validation, and ScamShield returned the independent detection engine's result. The owner confirmed all 14 synthetic classifications across four scanners. Per-scan attribution was unavailable. Enhanced analysis remained restricted to the authorized pilot. Recovery was simulated.

## v1.2.0 · recognizing a condition attached to an offer

A recruiter promised an appointment letter after a refundable deposit. The original scanner scored the message 12 Low. Connecting the payment condition to the offer across sentences raised it to 83 Critical in the owner’s production check. A genuine parcel notice scored 0 Low.

The design separates confirmation of the text from permission to use external services. A member can correct OCR, decline enhanced analysis and still see the evidence behind the rules. In the restricted pilot, an external service supplied an accepted assessment for a registration fee. The gallery predates these controls. [Evaluation and limitations](../docs/TESTING_AND_EVALUATION.md#production-smoke-tests).

[Live website](https://scamshield-tau-rust.vercel.app) · [Figma reference](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=0-1) · [Architecture](../docs/ARCHITECTURE.md) · [Evaluation](../docs/TESTING_AND_EVALUATION.md)

![Local landing page with a sample risk assessment](screenshots/home.png)

**Project** · Full-stack educational web application, released as v1.3.0
**Scope** · Product decisions, interface design, implementation, testing and deployment  
**Central question** · How can someone understand why a message deserves caution before they send money or reveal a code?

## The problem and intended audience

“Your payment is due today” and “Pay now or your electricity will be disconnected” can both be urgent. A single warning word tells a reader very little. The requested action, consequence and channel matter together. A screenshot creates a second uncertainty because the application may have read the text incorrectly.

I designed for people checking everyday messages, email and links, including readers switching between English, Hindi and Bengali. A second audience includes people learning to recognize scam tactics. Administrators need a separate place to moderate reports and monitor service health. These are intended audiences based on product requirements. There were no measured adoption outcomes or interview findings behind these claims.

## Goals and information architecture

| User question            | Destination                         | Design decision                                              |
| ------------------------ | ----------------------------------- | ------------------------------------------------------------ |
| What can I check?        | Public site and scanner selection   | Show the four formats before asking for content.             |
| What did the system see? | Editor and result                   | Keep text reviewable and tie findings to visible evidence.   |
| What should I do next?   | Safety plan, reporting and learning | Separate immediate precautions from optional follow-up.      |
| What did I save?         | History, profile and settings       | Make retention and later access separate from live analysis. |
| What needs moderation?   | Administrator workspace             | Separate operational controls from member navigation.        |

The [page mapping](../docs/FIGMA_MAPPING.md) connects Figma frames to implemented routes. The [design specifications](../docs/design-system/README.md) document the visual system. This retrospective uses those records and existing browser captures. It does not claim a new Figma comparison.

## Visual system and implementation

The dark navigation rail anchors the workspace. A lighter content area gives input forms, evidence and actions space to read. Blue identifies the primary action. A numeric score, named risk band and labeled findings communicate severity alongside color. In a compact viewport, the scanner choices stack vertically so the task stays readable.

React and TypeScript share form controls, navigation, risk indicators and layout components. Tailwind and the documented design tokens support consistent states. The live service validates returned evidence before the result screen highlights it. Demo fixtures remain useful for developing empty, populated and failure states. They cannot verify server behavior.

## Three journeys

### 1. Check a request before replying

A member chooses **Message**, pastes a synthetic OTP request and runs analysis. The result pairs the original with the detected instruction and recommends protecting the code. Comparing it with a “never share” warning demonstrates why context matters.

| Input choice | Distinct decision                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| Message      | Identify what the sender is asking the reader to do.                                                    |
| Email        | Review subject and sender alongside the body. A matching display name does not authenticate the sender. |
| Screenshot   | Obtain consent for OCR, let the user correct the transcript and allow manual entry.                     |
| URL          | Explain the host and path without opening a suspicious destination. Label reputation as unknown.        |

### 2. Check what OCR actually read

![Local screenshot editor showing separate extraction and transcript review](screenshots/screenshot.png)

The image is a source for text. Extraction and risk assessment are separate decisions. A blank result, an unavailable service and low-confidence recognition require different guidance. Separating those states lets the user crop, retry or enter text instead of interpreting an extraction failure as a safe result.

### 3. Act without publishing private details

The member can review a safety checklist, save a summary under their retention preferences, or file a separate report. The report form distinguishes processing consent from publication. An administrator reviews eligible submissions before the community sees a limited projection. The original scan is excluded from the community feed.

## Why the result needs evidence

![Local synthetic analysis with highlighted phrases, contributions and a safety plan](screenshots/result.png)

A score alone invites overconfidence. The result screen connects each finding to matching text, explains why it matters and suggests an action. Each signal family contributes once. Total points are capped at 100. A zero means the rules found little evidence. Unscorable content can receive Unknown. Neither result guarantees safety.

## Accessibility and localization

The project separates site language from analysis language. Longer translated labels and script rendering affect layout. Earlier checks sampled keyboard selection, visible focus, labels, contrast and overflow at widths from 320 to 1440 CSS pixels. English received the broadest coverage. Hindi and Bengali quiz layouts were checked across five widths. This is partial coverage, not an accessibility certification.

## Iteration and outcomes

| Observation                                                            | Change                                                                         | Remaining question                                        |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------- |
| A generic OCR failure looked like an empty image.                      | Separate unavailable, low-confidence and empty outcomes, with manual fallback. | How often do dense images exceed the free service budget? |
| Threats and payment demands separated by punctuation could score zero. | Examine nearby context and keep negation local to the instruction.             | How well does this transfer to new paraphrases?           |
| Different links received the same score.                               | Evaluate host, path, credential terms and HTTP together.                       | Structural suspicion cannot confirm reputation.           |
| Saved history could expose sensitive source text.                      | Persist limited summaries and show originals only in the immediate result.     | How clearly do users understand what a summary retains?   |

On the owner's earlier v1.0.0 hosted examples, 4/4 genuine inputs scored Low. Suspicious examples reaching at least Moderate increased from 4/12 to 10/12. Message, Email and URL passed that set. Screenshot results exposed a Hindi discrepancy, underestimated Bengali advance fees and missed mixed-language credential theft. The [evaluation report](../docs/TESTING_AND_EVALUATION.md) separates these results from the synthetic benchmark.

## Collaboration and learning

I used development tools for code generation, debugging, test design and documentation. I directed the scope, reviewed checkpoints, exercised the hosted application and reported examples that contradicted optimistic local results. I would explain the decisions and evidence behind the work rather than claim that every line was written manually.

My most useful lesson was to compare the same content at multiple stages. When the Hindi screenshot and direct text produced different scores, it exposed a question about extraction or input handling. When both mixed-language inputs scored zero, the problem persisted beyond OCR. That distinction changes what I would investigate next.

Future work could pair images with reviewed transcripts, test warning comprehension with consenting participants and independently label more multilingual examples. Those studies have not been conducted.

## Screen gallery

All 15 images below are original **local B25 browser captures** from the restoration review, with synthetic workspace data or public screens. They are historical interface examples. No production account, live usage statistics or current scoring claims are represented. Click an image to inspect it at its original size.

| Entry                                                                                                   | Workspace                                                                                                            | Analysis                                                                                    |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| [![Local landing page](screenshots/home.png)](screenshots/home.png) Landing                             | [![Empty local sign-in form](screenshots/login.png)](screenshots/login.png) Sign-in                                  | [![Local member dashboard](screenshots/dashboard.png)](screenshots/dashboard.png) Dashboard |
| [![Local format selection](screenshots/scanner.png)](screenshots/scanner.png) Scanner selection         | [![Local message editor](screenshots/message.png)](screenshots/message.png) Message                                  | [![Local email editor](screenshots/email.png)](screenshots/email.png) Email                 |
| [![Local screenshot editor](screenshots/screenshot.png)](screenshots/screenshot.png) OCR review         | [![Synthetic local result](screenshots/result.png)](screenshots/result.png) Evidence                                 | [![Local synthetic history](screenshots/history.png)](screenshots/history.png) History      |
| [![Local reporting form](screenshots/report.png)](screenshots/report.png) Report                        | [![Local community area](screenshots/community.png)](screenshots/community.png) Community                            | [![Local learning centre](screenshots/learning.png)](screenshots/learning.png) Learning     |
| [![Local accessibility preferences](screenshots/preferences.png)](screenshots/preferences.png) Settings | [![Local administrator overview with synthetic counts](screenshots/admin.png)](screenshots/admin.png) Administration | [Local compact scanner, 390 px](screenshots/mobile.png)                                     |

<img src="screenshots/mobile.png" width="250" alt="Local compact scanner with vertically stacked choices" />
