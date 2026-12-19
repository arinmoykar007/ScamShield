# B25 detection and evaluation

B25 v3 is the approved historical baseline. The [B28.4 and B28.5 report](B28_SCANNERS.md) covers the proposed b28-v1 rules, language regressions, independent holdout, resource measurements and release limits. The weights and evaluations below describe B25. The earlier B10–B20 evaluation describes the previous release.

## How the score works

The shared TypeScript engine in [analysis.ts](../frontend/src/features/scans/analysis.ts) runs for reviewed text, messages, emails and URLs. The backend records `b25-v3` for new results. Previously saved summaries keep their version and score.

The original rule added 28 for “today” and 12 for a URL scheme. On the synthetic internship email this produced 40 (Moderate). The revised rules found no demand, threat or deceptive URL pattern and returned 0 (Low). The score is an indicator of observed risk. It cannot estimate the probability of fraud or establish safety.

- Match the subject and body separately from the sender. Mask URLs with equal-length spaces. Use local instructions within 54 UTF-16 units on either side and up to 85 for nearby context. Split on punctuation and contrast words to limit negation. Preserve original strings and offsets, including repeated secrets, emoji and Indic scripts.
- Count the strongest match per family. In rule order, award at most the remaining points up to 100. Extra evidence may show +0 after the cap. The weights in the rule catalogue are ceilings. Scores below 30 are Low, 30–59 Moderate, 60–79 High and 80–100 Critical. Insufficient input can be Unknown. Partial means URL reputation was unavailable.
- Threats or urgency coupled to a risky instruction add 28. Within 125 UTF-16 units of a strong URL (60+), pressure contributes one third rounded to 9 when there is no separate credential or payment finding worth at least 32. This treats pressure as support for the same lure. Short pressured credential fragments add 34 for credentials. Direct requests add 65. A role claim with an action or a mismatch between an explicitly claimed domain and the sender adds 32. Sender authenticity cannot be established from those fields.
- Payment demands add 12 for ordinary requests, 32 with pressure or identity cues and 65 for risky methods or advance fees tied to recruitment, refunds or prizes. Prize language can add 18. Protective statements and ordinary receipts are discounted.
- A protocol alone earns zero. Shorteners and opaque hosts can add 30. Sensitive paths combined with HTTP or account subdomains add 35. A verification prompt or threat near a link is worth 32. The strongest URL finding replaces weaker cues. Deceptive hosts score 60, rising to 68 with account, verification or payment paths and 80 with an explicit password, OTP or passcode path. Numeric or encoded hosts with sensitive paths and selected subdomain or pressure combinations score 65. URL parsing is local. Neither ownership nor reputation is verified. No submitted destination is fetched.
- Fixed labels, weak/moderate/strong bands of the uncapped contributions (below 30, 30–59, 60+), input type and language can go to Gemini with opt-in. Local rules interpret deadlines, negation and requests. Gemini sees no original, image, address, identifier, matched string or numerical score. It can prioritize one supplied label with the matching category. Invalid or missing responses fall back to local guidance led by the strongest match. No new provider, model, retries, timeout or quota changes. Tests use mocks. Free-form semantic review of the original is unavailable.

## Calibration follow-up

The v2 verification case could reach 28 + 80 = 108. The cap displayed +72 for the URL. Repeated links were already deduplicated. The v3 weights above are heuristic. No thresholds changed. An independent [43-case fixture](../backend/test/calibration.test.ts) uses new synthetic content across four scanners, with reviewed text for screenshots. Five uncertain cases count toward the distribution only. The same sample was measured before editing and after, so it is not a blind validation set.

| Rules | 0 | 1–29 | 30–59 | 60–79 | 80–99 | 100 | Unknown |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pre-B25 | 1 | 22 | 13 | 3 | 1 | 0 | 3 |
| B25 v2 | 14 | 3 | 5 | 5 | 5 | 11 | 0 |
| B25 v3 | 14 | 3 | 5 | 14 | 2 | 5 | 0 |

Pre-B25 had 4 TP, 13 TN, 0 FP and 18 FN among scored cases (100% precision, 18.2% recall, 30.8% F1). One fraud and two benign cases were unscored. Both B25 runs had 21 TP, 15 TN, 0 FP and 2 FN (100% precision, 91.3% recall, 95.5% F1). The misses were an indirect invoice diversion and an innocuous-looking collection URL. Zero includes both misses. Neither endpoint establishes certainty.

Run `npm test -- calibration.test --disableConsoleIntercept` in backend for scores and the histogram. The six verification threats dropped from 100 to 77. A direct request for a password paired with a deceptive password URL remained at 100. The previous 73-case evaluation below was also rerun without a change in classifications.

## Evaluation

Run `npm test -- evaluation -t fixed --disableConsoleIntercept` in backend. The [fixtures](../backend/test/evaluation.test.ts) include the original 28 and an extension of 45 prepared before changing the rules. Six ambiguous examples are excluded. The extension was visible during development, so neither set is a blind estimate. Positive means score at least 60. As in the previous evaluation, unavailable scores are counted separately. The same inputs and decision rule were used for both runs.

| Run | TP | TN | FP | FN | Unscored fraud / benign | Accuracy | Precision | Recall | F1 | FPR | FNR |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Original 28 before | 8 | 9 | 1 | 4 | 1 / 2 | 77.3% | 88.9% | 66.7% | 76.2% | 10.0% | 33.3% |
| Original 28 after | 13 | 12 | 0 | 0 | 0 / 0 | 100% | 100% | 100% | 100% | 0% | 0% |
| Extension before | 0 | 17 | 1 | 17 | 4 / 3 | 48.6% | 0% | 0% | 0% | 5.6% | 100% |
| Extension after | 18 | 21 | 0 | 3 | 0 / 0 | 92.9% | 100% | 85.7% | 92.3% | 0% | 14.3% |
| Combined before | 8 | 26 | 2 | 21 | 5 / 5 | 59.6% | 80.0% | 27.6% | 41.0% | 7.1% | 72.4% |
| Combined after | 31 | 33 | 0 | 3 | 0 / 0 | 95.5% | 100% | 91.2% | 95.4% | 0% | 8.8% |

Counting unavailable fraud as missed gives 8/34 (23.5%) before and 31/34 (91.2%) after. On the same 57 previously scored cases the new rules classify 54 correctly (94.7%). The original false alarms were a security warning and an order confirmation. These small synthetic results cannot establish production accuracy.

| Slice including mixed examples under requested language | Fraud detected before → after | Benign below High before → after |
| --- | --- | --- |
| English | 5/21 → 18/21 | 17/19 → 19/19 |
| Hindi | 1/7 → 7/7 | 4/7 → 7/7 |
| Bengali | 2/6 → 6/6 | 5/7 → 7/7 |
| Standalone URLs | 1/5 → 4/5 | 4/4 → 4/4 |
| Recruitment and internships | 0/6 → 6/6 | 4/5 → 5/5 |

Slice denominators include unscored cases. The three remaining misses are an indirect broken-phone impersonation, a discreet invoice diversion and an account-themed hostname without a recognized deception pattern. The six ambiguous examples score Low and remain unverified. Quoted instructions, long-distance negation, script variants, transliteration, ordinary internationalized domains and shared hosting can still cause mistakes. Broader independent testing is needed.

## Browser evidence

Build both projects and use the existing live frontend build with `--mode live --outDir dist/live`. From backend run `node verification/browser.cjs b25`. It uses a disposable local replica, synthetic user and headless browser. Screenshots under ignored `frontend/test-results/b25/` show selected native values. The browser test checks option text and keyboard selection separately. The original preferences frame uses separate language controls and regional settings. The existing live form combines preferences and uses native selects. B25 preserves that layout.
