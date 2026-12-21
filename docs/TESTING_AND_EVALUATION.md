# Verification and evaluation · v1.0.0

[Project history](DEVELOPMENT_PROGRESS.md) · [Reproduction commands](../README.md#test-and-build)

B29 consolidates earlier evidence. It did not repeat the application suites or hosted scanner runs. Counts below describe separate checkpoints with overlapping coverage. Do not add them together.

## v1.1.0 candidate

Local comparison against `b28.9-v2` at `8d2e91f`. Candidate `v1.1.0-rules.1` is unshipped. No hosted tests were repeated. The historical v1.0.0 sections below remain unchanged.

### Regression inputs

The four URLs and three supplied multilingual texts were available verbatim. The other nine texts are reconstructions from [context fixtures](../backend/test/context.test.ts). All screenshot pixels were generated locally. The table uses submitted text before extraction for the two local columns.

| Scanner | v1.0 hosted 01–04 | Local baseline | Local candidate |
| --- | --- | --- | --- |
| Message | 0 / 63 / 90 / 100 | 0 / 63 / 90 / 80 | 0 / 63 / 90 / 80 |
| Email | 0 / 38 / 83 / 100 | 0 / 38 / 83 / 100 | 0 / 38 / 83 / 100 |
| Screenshot | 0 / 0 / 38 / 0 | 0 / 42 / 38 / 0 | 0 / 63 / 100 / 100 |
| URL | 0 / 46 / 68 / 80 | 0 / 46 / 68 / 80 | 0 / 46 / 68 / 80 |

M04 is a different input from the hosted message. Both local runs classified it Critical. All four genuine local controls stayed Low. The historical Hindi image is unavailable, so its hosted zero cannot be attributed to a specific OCR defect.

### Actual extraction

Sharp rendered the owner-supplied texts in Nirmala UI on Windows. Tests compare recognized words after Unicode NFC and whitespace normalization, then compare the score using the actual OCR line breaks against direct text. The image language for the mixed sample was Bengali. Confidence is a worker estimate, not a measured accuracy rate.

| Fixture | Before → after OCR confidence | Before → after OCR score | Candidate transcript |
| --- | --- | --- | --- |
| Hindi job | 93 → 93 | 42 → 63 | Exact normalized match |
| Bengali fee | 91 → 93 | 38 → 100 | Earlier spelling and script substitutions cleared |
| Mixed credentials | 94 → 94 | 0 → 100 | Exact normalized match |
| Clear English and inverted dark card | 95 → 95 each | 93 → 93 each | Exact normalized matches |
| Blank | 0 → 0 | No result in either run | Empty |

The first combined test found the Bengali fee still scored 38 after OCR inserted a newline inside a passive request. Matching whitespace there restored agreement without altering evidence offsets. All three final direct and recognized scores agree. Small positive samples took about 0.9–1.9 seconds locally.

A 743 × 3,184 synthetic email-like notice with 68 numbered lines retained all 68 lines in order in both runs. Normalized text matched. Elapsed recognition was 16.32 seconds before and 8.45 seconds after, with confidence 92 and 94 respectively. This is one local comparison. Peak RSS and hosted capacity were not measured. The 4 MiB, 8 MP, 5,000-pixel per side, 5,000-character and 20-second worker limits remain. Long or dense images can still require cropping or manual input.

### Detection checks

- **Reused 64 cases.** At 60+, true positives increased from 30 to 32, false negatives fell from 2 to 0, true negatives stayed at 24 and false positives stayed at 0. Eight ambiguous inputs remain ungraded. Low / Moderate / High / Critical changed from 29 / 5 / 14 / 16 to 27 / 5 / 15 / 17. Only the previously identified beneficiary redirection (0→60) and billing verification path (0→80) changed. These known cases are regression evidence.
- **12 development variations.** A new Hindi daily-pay example initially scored zero without an earnings verb. A contextual daily-amount match corrected it. These cases are development tests.
- **Eight separate synthetic checks after the rule changes.** Four intended strong risks and four controls. At 60+, TP/FP/TN/FN changed from 2/1/3/2 to 4/1/3/0. Score bands changed from 5/0/3/0 to 3/0/4/1. The mixed credential case went from 0 to 80 and Bengali fee from 0 to 65. No strong credential case in this small set was missed by the candidate. A genuine mixed-language payment confirmation followed by a job-application receipt scored 65 in both versions. Keep this false positive open. No tuning used this set.

### Verification scope

The initial backend pass had 100 successes and the single Bengali line-break failure. The affected 39-case file passed after correction. Frontend targeted tests passed 29/29. Backend build, typecheck, live frontend TypeScript build, affected ESLint and Prettier checks passed. The local compiled live app used disposable MongoDB for Chrome checks at 1,440 and 390 CSS pixels. Message, Screenshot and Low result views had no horizontal overflow. No fresh Figma review, full-suite run or hosted feasibility claim.

## Local evidence

| Checkpoint                           | What was exercised                                                                                                                                              | Recorded result and scope                                                                                                                                                                                    |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [B21–B23](B21_B23_IMPLEMENTATION.md) | Browser integration with real routes, identity, recovery with a private test outbox, settings, support, grading, persistence and administrative operations      | Local evidence only. The hosted release has no email recovery.                                                                                                                                               |
| [B25](B25_RESTORATION.md)            | Frontend components, backend services, Chrome flows on disposable MongoDB and local builds                                                                      | Comprehensive pass recorded 855 frontend and 85 backend tests. Later focused tests covered edits separately.                                                                                                 |
| B25 responsive review                | Public and workspace overflow at 320, 390, 768, 1024 and 1440 CSS pixels. Keyboard interactions, labels, selected contrast checks and localized quiz layouts    | English had the broadest coverage. The checks do not certify every device, language or accessibility criterion.                                                                                              |
| [B26–B27](B26_B27_READINESS.md)      | Production-style API boundaries, malformed configuration, session and origin handling, proxy behavior and outages                                               | Local and isolated evidence. Hosted ingress required separate checks.                                                                                                                                        |
| B28.7–B28.8                          | Administrator setup, denial of forged identity, existing-admin refusal, one-time transaction, MFA, revocation, System Health access and read-only CLI preflight | Eight focused CLI/bootstrap tests in the B28.8 run. Owner later confirmed production setup and login.                                                                                                        |
| B28.9                                | Context rules, API validation, authentication, history, OCR and frontend service handling                                                                       | 80 backend and 23 frontend targeted tests passed. Four DOM replays used actual local API responses. Type checks, production builds and formatting passed. Reported lint issues were corrected and rechecked. |

In the compiled local B28.9 application, synthetic requests scored Message 42, Email 65, Screenshot 93 and URL 80. The screenshot used real extraction. All four saved summaries matched. DOM checks verified risk, highlighted evidence and safety plans. These were separate from hosted testing.

## Synthetic detection evaluation

The [64-case script](../backend/scanner-evaluation.cjs) was prepared after the scoring changes, separately from [24 development regressions](../backend/test/context.test.ts). Each scanner has eight strong-risk, six ordinary and two ambiguous cases. URL labels describe structural risk. Screenshot cases use supplied transcripts and do not measure image recognition.

The positive threshold is **High or Critical (60+)**. Eight ambiguous cases are excluded from the matrix and included in score bands. Precision measures the share of flagged examples labeled positive. Recall measures how many labeled positives were flagged. F1 is their harmonic mean.

| Engine   |  TP |  FP |  TN |  FN | Precision | Recall |    F1 | Low / Moderate / High / Critical |
| -------- | --: | --: | --: | --: | --------: | -----: | ----: | -------------------------------- |
| b28-v1   |  13 |   0 |  24 |  19 |      100% |  40.6% | 57.8% | 46 / 5 / 6 / 7                   |
| b28.9-v2 |  30 |   0 |  24 |   2 |      100% |  93.8% | 96.8% | 29 / 5 / 14 / 16                 |

Strong examples flagged by scanner changed from 3 to 8 for Message, 3 to 7 for Email, 3 to 8 for Screenshot and 4 to 7 for URL, each out of eight. By language, English went from 3 to 11 of 12, Hindi from 2 to 4 of 4, Bengali from 1 to 4 of 4 and mixed from 3 to 4 of 4. Language-neutral URLs are excluded from these language figures.

Both misses scored zero. One email redirected future payments to a different beneficiary. One billing-validation host had a verification and OTP path. Zero observed false positives on 24 ordinary cases does not establish a population false-positive rate. The examples are small, synthetic and project-authored.

To reproduce the current engine report after installing dependencies, build the backend from the repository root and run `node backend/scanner-evaluation.cjs`. The earlier baseline is recorded here for comparison. The current build alone does not rerun that prior engine.

## Hosted observations

The owner confirmed `b28.9-v2` in the hosted API response for application checkpoint `ffab232`. These smoke tests use **Moderate or higher (30+)**, a different threshold and sample from the synthetic exercise.

| Scanner    | Genuine 01 | Suspicious 02 | Suspicious 03 | Suspicious 04 | At least Moderate among suspicious |
| ---------- | ---------: | ------------: | ------------: | ------------: | ---------------------------------: |
| Message    |          0 |            63 |            90 |           100 |                                3/3 |
| Email      |          0 |            38 |            83 |           100 |                                3/3 |
| Screenshot |          0 |             0 |            38 |             0 |                                1/3 |
| URL        |          0 |            46 |            68 |            80 |                                3/3 |

All **4/4 genuine** inputs scored Low. **10/12 suspicious** inputs reached Moderate or above, previously 4/12. Message, Email and URL passed the selected checks. Screenshot analysis was functional with important gaps.

- Small English, Hindi, Bengali and mixed images produced text. Blank images produced no text. Large or dense screenshots remain resource-sensitive.
- The Hindi job example scored 42 as direct text and 0 from the screenshot. The difference warrants comparing transcripts. The exact cause is unconfirmed.
- The Bengali lottery scored 38 both ways, underestimating the advance fee. Mixed-language credential theft scored 0 both ways. Better OCR alone cannot explain those outcomes.

B30 read-only checks recorded HTTP 200 for the website, health, readiness and proxied guest identity. Direct backend session access returned 403. Delivery reported unavailable. These are historical observations, not a continuous uptime monitor. Neither evaluation establishes real-world accuracy.
