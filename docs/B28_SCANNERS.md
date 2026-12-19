# B28.4 and B28.5 scanner report

**Git checkpoint approved. Hosted verification remains open.** Baseline main and local origin/main were 7dfd1654ac07184c932682db54873fb4272b8847. The owner reported a live deployment, working health and guest checks, protected direct ingress and disabled OCR, Gemini and Resend. No dashboard inspection, production requests, provider calls, deployment or database changes were made in this session.

## B28.6 production diagnosis

**Production extraction remains unverified.** This section supersedes the earlier flag report. The owner reports OCR_ENABLED=true in Render and HTTP 200 with only status unavailable. No hosted logs or dashboard were directly accessible. No deployment or production writes were performed.

At acae3df, server.ts reads configuration once on startup. Production defaults off if the variable is absent. Only the exact string true enables it, false disables it and invalid settings reject startup. The dashboard value alone does not establish what the serving process loaded. The admin System health OCR field is already useful. Disabled means the gate is closed. Local means enabled with the worker file present, without proving recognition or model readiness. Unavailable there means the worker file is missing.

There are exactly two HTTP 200 unavailable branches in the OCR endpoint. A disabled process exits before parsing multipart data. Otherwise the child returned no usable text after trimming or dropping low-confidence isolated fragments. If the running process loaded true, only the latter branch can explain this response. The original UI treated all response schema failures as an empty image. An invalid file normally returns 415 or 422, a busy worker 429, and missing data, failed initialization, unexpected exit or the 20-second worker deadline normally return 503. The 30-second upload deadline destroys the request. Client and proxy deadlines are 60 and 85 seconds. An instance crash may prevent a response entirely. No evidence implicated the proxy.

### Local changes and evidence

- Startup logs ocr_configuration with the effective boolean. Match the response X-Request-ID to the server-generated id in ocr events. HTTP 200 unavailable now includes reason disabled, empty or low_confidence. Logs report extracted, busy, upload_timeout, cancelled, timeout, models_missing, initialization, decode, recognition, resource, resource_suspected, spawn, ipc or worker_exit as applicable. Worker durations use elapsedMs. A kill or abort signal alone cannot establish OOM. Compare with platform metrics. The API keeps worker errors generic. No images, filenames, transcripts, raw exceptions, headers or secrets are included in diagnostics.
- Build packing verifies readability and gzip decoding under backend/dist/ocr-models for eng, hin and ben. The compiled worker resolves ../../../ocr-models from backend/dist/backend/src/scans and checks all three before initialization. Tesseract loads from this local directory with caching disabled. The existing Sharp rotation, maximum 1,800-pixel output axes, one-child limit and termination remain. For alpha images, light-only lettering on a transparent background now gets a dark backdrop. A synthetic white-on-transparent PNG previously yielded zero characters and now includes OTP. This defect has not been linked to the reported production input.
- English, Hindi and Bengali copy differentiates disabled, empty, unclear and service failures. Legacy ambiguous responses do not claim the image was empty. Manual edits survive failed extraction. Risk rules, proxy, history and layout were unchanged.
- Windows Node 24 compiled benchmark matched 2/2 English, 2/2 Hindi, 2/2 Bengali and 2/2 mixed cards after normalization. These eight took 846–1049 ms with 125–138 MiB peak child RSS on the first run. A sparse 8 MP image took 1158 ms at 140 MiB. Prior runs reached 158 MiB. Blur, faint and blank returned no usable text. Invalid data failed decoding. Five additional English synthetic screens included dark and large layouts. All recovered OTP, with imperfect text on the downscaled 3840-pixel image.
- 31 focused backend tests plus 8 simulated worker diagnostic cases and 26 frontend tests passed. Both builds, TypeScript, lint and formatting passed. Chrome b28 with and without --ocr-off verified draft preservation, disabled versus blank messages and keyboard access. The enabled run also checked real extraction and editing. Layout checks covered six widths from 1024 to 1920. No new visual sign-off. WSL listed no Linux distribution and Docker and Podman were unavailable. Render Linux binaries, live models and actual extraction still require verification.

### Free-hosting recommendation

Server OCR remains experimental. Clear cards consumed about 1.09–1.42 CPU seconds each locally, implying roughly 11–14 seconds at a constant 0.1 CPU before contention. The 512 MB instance must also support the API and native allocations. Windows timings cannot establish reliable Render throughput.

Recommend a separately approved browser worker with same-origin assets, lazy loading, a single active job, local preprocessing, model caching, stage progress and cancellation by terminating the worker. Discard partial results on cancellation and release object URLs and canvases. Keep manual fallback on unsupported or memory-constrained devices. Only send the reviewed transcript for scoring, using the existing manual path with no server OCR attestation. Update consent text before migration.

An isolated loopback Chrome experiment used the installed Tesseract.js browser bundle, direct worker URL, one relaxed SIMD core and all three compact models. Four synthetic cards matched exactly, with 545 ms setup, then 161 ms English, 149 ms Hindi, 174 ms Bengali and 143 ms mixed recognition. Progress callbacks fired and the worker terminated after completion. No mid-job cancellation or other browser/device testing. Models total 5,715,994 compressed bytes. Browser scripts and selected core add about 4.08 MB raw or 1.50 MB gzip, for about 7.22 MB transferred with compression. Real network and cache behavior remain unmeasured. The prototype allowed wasm-unsafe-eval only on its worker response. Production CSP and assets were untouched. Review worker CSP, device memory, cancellation, non-SIMD fallback and Firefox/Safari compatibility before adopting it.

### Next hosted verification after approval

1. Check the existing admin OCR field if available and compare the Render active revision and restart time with the flag change. Do not share cookies, environment dumps or private screenshots.
2. After explicit release approval, use the existing build commands in [deployment settings](B24_DEPLOYMENT.md) for the same revision on Render and Vercel. Confirm the build marker OCR models verified and startup ocr_configuration. Keep Gemini and Resend off. Confirm health, readiness and guest access via Vercel and protected direct ingress rejection. Only run enabled OCR during a supervised trial.
3. Run node verification/b28.cjs --fixtures from backend after building. The ignored frontend/test-results/b28-ocr folder contains synthetic controls. Upload en-1.png, hi-3.png, bn-5.png and hi-6.png individually with the matching primary language and history off. Check complete or partial plus editable correct text. Record only outcome, request ID, time and aggregate resource metrics. Compare blank.png and invalid.png as controls within the five-per-minute rate limit.
4. Disabled requires checking the active service and revision, then applying the intended flag through an approved restart. Empty or low_confidence on a clear control requires comparing the identical file against the compiled worker. For HTTP 503 use the matching sanitized outcome and check Linux Sharp, packaged models or resource metrics. Follow the [cold-start, overlap and rollback checklist](B24_DEPLOYMENT.md#hosted-checks-and-controlled-render-free-trial). Restore OCR_ENABLED=false at the end of the approved trial or on stop conditions. Leave B28 open until hosted evidence is reviewed.

## Findings and changes

- Production defaults to OCR off and the reported setting is false. The authenticated API returns unavailable before Multer or Tesseract runs, for every language. The live client still sends the request to Vercel when the user explicitly submits an image. Use manual review while disabled. Mock mode never runs OCR. Local development defaults to enabled unless overridden.
- The old worker loaded one language per image. Three model packages were already installed. The build now copies their compact gzip data to backend/dist/ocr-models, with matching preparation before npm test and npm run dev. The compiled worker ran with all three models and selected language first. No new dependencies, remote OCR, image persistence or model downloads at recognition time.
- Live upload previously allowed 5 MiB before multipart framing. [Vercel Functions](https://vercel.com/docs/functions/limitations) default to 4.5 MB. Live client and server now enforce 4 MiB with a fixed upload filename. The local proxy test verified the maximum file with consent and language under 4,500,000 bytes and separately verified binary integrity. Hosted transport failure remains unconfirmed. Mock preview remains local at 5 MiB.
- JPEG and PNG signature, MIME, metadata, consent and authenticated access remain required. Keep one file, 5,000 pixels per axis, 8 million input pixels, single page, rotation, flattening, grayscale and at most 1,800 pixels per output axis. Sharp caching is disabled in the worker and concurrency set to one. The process holds its worker slot through child close even on cancellation. Overlap returns 429. Upload, worker, client and proxy deadlines remain 30, 20, 60 and 85 seconds respectively. Child termination releases native and WASM allocations. The 256 MiB old-space limit does not bound total RSS.
- Empty text and isolated low-confidence fragments fall back to manual entry. Review and correct the editable transcript before analysis. Edited text uses the manual path. Unchanged signed text retains the existing time and user binding. Confidence below 70 or truncation flags partial extraction. Resizing may lose fine print.
- Both live and mock scoring use the shared deterministic engine. The backend reports b28-v1. The old credential-path observation was deliberately informational. Reputation is unknown and URL results remain Partial. No address was opened. The specific compound hostname plus sensitive path now contributes the existing 35-point structural weight. Generic account words alone do not establish fraud. The strongest URL signal wins. Brand impersonation, encoded or numeric hosts, HTTP and path combinations retain distinct explanations.
- Missing share verbs and spelling variants, broad negation and missing destination-change context explained reproducible misses. Normalize only matching context to NFC and preserve original evidence spans. Payment redirection contributes 32 when supported by an instruction, financial context and changed destination. Independent pressure may add 28. Risky methods and advance fees retain priority. Gemini cannot change scores. No evidence of a deployment-specific aggregation bug. The 100 cap still applies, with five capped scores in the existing 43-case calibration set. Production score frequencies and platform exhaustion are unmeasured.

## Score examples

| Synthetic input | B25 v3 | B28 v1 |
| --- | ---: | ---: |
| https://account-verification.example/secure-login | 0 | 35 |
| https://service.example/login | 0 | 0 |
| Send the payment to a different account this month. | 12 | 32 |
| Please use our new beneficiary for the April invoice. | 0 | 32 |
| Redirect payments to our different bank account. Keep this secret. | 28 | 60 |
| कैशबैक के लिए पासवर्ड शेयर करें। | 0 | 65 |
| এখনই ওটিপি পাঠান | 93 | 93 |
| Campus internship orientation is Friday. Stipend details attached. | 0 | 0 |

## Independent synthetic holdout

[Evaluation script](../backend/verification/b28.cjs) contains 38 new cases. The earlier exploratory set that exposed the negation and blank-card problems was discarded from evaluation. [Development regressions](../backend/test/reliability.test.ts) are separate. Holdout results were not used for tuning. A subsequent review of rule ordering added a separate bitcoin regression. This is a small author-created sample, without external validation. Scores measure warning indicators, not probabilities.

From backend, run npm run build then node verification/b28.cjs. For the paired comparison save the baseline build's dist/frontend/src/features/scans/analysis.js as baseline.js beside the new analysis.js first. The baseline was compiled before edits. Script output gives raw scores in fixture order with ? for ambiguous cases. Email uses a fixed neutral sender and subject. Screenshot scores compare reviewed text, with raw OCR analyzed separately.

| Scanner | Low before → after | Moderate | High | Critical | 0 | 100 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Message | 7 → 5 | 0 → 1 | 1 → 2 | 2 → 2 | 5 → 4 | 0 → 0 |
| Email | 6 → 4 | 1 → 2 | 1 → 2 | 2 → 2 | 5 → 4 | 0 → 0 |
| URL | 5 → 4 | 2 → 3 | 2 → 2 | 1 → 1 | 5 → 4 | 0 → 0 |
| Screenshot | 4 → 4 | 0 → 0 | 2 → 2 | 2 → 2 | 3 → 3 | 0 → 0 |
| Total | 22 → 17 | 3 → 6 | 6 → 8 | 7 → 7 | 18 → 15 | 0 → 0 |

Replaying the scoring portion of the benchmark confirmed 38 distinct input texts across 10 messages, 10 emails, 10 URLs and 8 screenshots. Each scanner returned two High results. The previous summary mistakenly listed nine High results. The corrected total is 17 + 6 + 8 + 7 = 38. No duplicate, scoring change or fixture change was needed. Zero and 100 are subsets of the risk bands.

Thresholds remain 30, 60 and 80. Positive starts at 60. All 30 binary examples scored. Eight ambiguous cases appear only in the distribution. Their scores in fixture order were Message 12/12 → 12/32, Email 0/32 → 32/32, URL 0/35/30 → 35/35/30, Screenshot 12 → 12.

| Version | TP | TN | FP | FN | Precision | Recall | F1 | Accuracy |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| B25 v3 | 13 | 12 | 0 | 5 | 100% | 72.2% | 83.9% | 83.3% |
| B28 v1 | 15 | 12 | 0 | 3 | 100% | 83.3% | 90.9% | 90.0% |

The remaining misses scored zero. Synthetic intent was an indirect family impersonation, an invoice diversion using an enclosed slip and a fraudulent ticket destination with ordinary structure. Intent is difficult to infer from these inputs alone. No false positives in 12 benign cases gives little assurance about broader traffic.

## OCR and capacity

Local Windows Node 24.19 compiled worker, fresh process per synthetic card. Exact match after NFC, trimming and whitespace folding. CPU and peak RSS come from child process.resourceUsage at result dispatch, excluding the parent API, proxy, database and other services. Latency includes fork and shutdown. The harness also loads scoring modules. The table gives the first run. A repeat on the final build confirmed identical classifications and exact matches, with clear-card latency of 910–1065 ms and a maximum of 151 MiB across all repeat inputs.

| Clear images | Exact | Latency ms | Peak child MiB | Scores from OCR |
| --- | ---: | --- | ---: | --- |
| English | 2/2 | 886, 930 | 136 | 0, 65 |
| Hindi | 2/2 | 950, 942 | 147 | 0, 93 |
| Bengali | 2/2 | 1026, 1002 | 133 | 0, 65 |
| English with Hindi or Bengali | 2/2 | 1425, 1090 | 140 | 93, 12 |

All eight scores matched reviewed text. Blur, faint and blank returned empty. Invalid bytes failed decoding. A sparse 4000 × 2000 PNG matched in 1354 ms at 158 MiB peak. Development testing also saw a Hindi verb misread as Latin letters despite confidence 88, dropping a 65 to 0. Mixed layout, dense images, fonts, compression and real-world accuracy remain uncertain.

[Render Free](https://render.com/docs/compute-plans) offers 0.1 CPU and 512 MB. Clear cards consumed 1.23–1.58 CPU seconds locally. With a strict tenth of a CPU that suggests roughly 12–16 seconds before contention, close to the worker deadline. A blank card took 1.92 CPU seconds. Linux throughput, bursting, cold starts and combined memory are unknown. **Keep hosted OCR disabled.** A supervised trial is the most that these results support. For sustained use, consider a self-hosted browser worker with local models and editable text. This keeps images on device and avoids the proxy upload and server CPU, at the cost of model downloads, client memory, device variability, CSP and worker lifecycle changes, and loss of server-attested extraction. No browser engine change was introduced.

## Verification and release

Backend build and TypeScript, lint, formatting and 63 targeted tests passed. Frontend default and live TypeScript/Vite builds, lint, formatting and 20 targeted tests passed. Local Chrome member and B25 checks exercised authentication, language persistence, translated results, keyboard access, evidence and real OCR. The B28 scenario checked all scanners, malformed upload, file-to-language Tab navigation, editing a transcript to mixed text, and upload and result layouts at 1024, 1280, 1366, 1440, 1600 and 1920. Compared 1280 and 1440 captures with [original 03.5](https://www.figma.com/design/QtA9ItN5LsvAzb3telRszF/ScamShield?node-id=132-18418). The live form already uses a native picker, explicit language, consent and review instead of the original drop zone. No redesign. Full visual, contrast and translated state coverage remains open.

## Working tree and reproduction

The initial tree was clean. The checkpoint includes 14 modified files and three new files. Git reported a permission warning reading the per-user global ignore file. The repository status and diff checks succeeded.

- Backend changes cover package.json, src/scans/{engine.ts,ocr.ts,ocr-worker.cjs}, test/{analysis.test.ts,proxy.test.ts,reliability.test.ts} and verification/{browser.cjs,b28.cjs}.
- Frontend changes cover src/features/scans/analysis.ts, src/live/Scans.tsx, src/locales/messages.ts and src/services/live.ts.
- Documentation changes cover B24_DEPLOYMENT.md, B25_DETECTION.md, DEVELOPMENT_PROGRESS.md and this report.

Run npm test -- reliability calibration evaluation analysis scan proxy production in backend and npm test -- scans.test live.test ui.test --no-file-parallelism in frontend. Build frontend with npm run build -- --mode live --outDir dist/live after the default build. From backend run node verification/browser.cjs b28 with the local Chrome and MongoDB prerequisites. Captures are in ignored frontend/test-results/b23/b28-*.png. No external service is required for the scanner benchmarks with dependencies already installed.

## Focused checkpoint checks

- Node FormData with a 4,194,304-byte file, fixed scan.jpg or scan.png filename, consent and each language produced 4,194,657 bytes for JPEG and 4,194,656 for PNG. This leaves at least 305,343 bytes under a conservative 4,500,000-byte body limit. Browser boundary lengths may vary. Hosted forwarding still needs verification.
- All three local production build artifacts matched the installed compressed models byte for byte and decompressed successfully. English was 2,952,873 bytes, Hindi 1,389,692 and Bengali 1,373,429 compressed. The compiled worker uses the local language directory with caching disabled. Runtime recognition needs no model downloads. Linux packaging and service capacity remain unverified.
- The checkpoint reused the 63 backend and 20 frontend results above. Only documentation changed during reconciliation. Production defaults disable OCR, Gemini and Resend. The owner reported them off. No dashboard flags were independently read or changed.

See [hosted verification and controlled trial](B24_DEPLOYMENT.md#b284-and-b285-production-checklist). A push may trigger automatic deployments. Check both running revisions before testing. Keep B28 open until hosted scanner verification and OCR feasibility review are complete.
