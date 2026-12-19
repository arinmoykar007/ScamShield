# Verification and evaluation · v1.0.0

[Project history](DEVELOPMENT_PROGRESS.md) · [Reproduction commands](../README.md#test-and-build)

B29 consolidates earlier evidence. It did not repeat the application suites or hosted scanner runs. Counts below describe separate checkpoints with overlapping coverage. Do not add them together.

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
