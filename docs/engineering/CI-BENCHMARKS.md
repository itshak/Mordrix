# GitHub CI and benchmarking policy

**Owner decision, 2026-11-29:** Performance collection and regression gates are deferred until a working demo with actual original production assets exists. This overrides earlier benchmark-per-PR wording below; existing workloads, thresholds and evidence are retained for reactivation. All correctness, accessibility, replay, coverage, build and multi-OS/browser checks remain mandatory. Deterministic simulations still run without timing collection. Manual workflow dispatch can opt into existing performance harnesses; default PR/main/scheduled jobs do not run timing comparisons. Do not describe a deferred benchmark as passed. Asset-backed milestone must explicitly reinstate performance gates before performance acceptance.

## Asset-backed reactivation (v0.22 candidate)
The final implementation batch now includes bundled original artwork and audio; collection resumes for PR/main/scheduled workflows. Legacy workloads retain their historical rules and paired comparisons. New asset-backed workloads use rule 16 and separate schema v2 reports: asset-engine.json and asset-browser-{profile}.json. Until a comparable accepted hosted baseline exists, treat those as candidate baseline data, not a regression pass. Absolute compressed bundle/asset size and bounded repeated-run resource budgets apply; new asset timing gates require matched runner data. Browser asset workload measures artwork-ready startup, reward transaction to rendered turn, frame intervals, texture/geometry counts, draw calls and one canvas. Engine benchmark measures full campaign generation, legal, preview, transition, replay and both routes over 200 distributed seeds, two warmups/five samples. Scheduled correctness stress remains 2,000 seeds. Physical GPU and screen-reader tests cannot be replaced by these reports. The consolidated release PR additionally runs five isolated 2,000-seed Linux stress studies. Main has no playable baseline; for the legacy workload only, use the actual immediately preceding M6 commit c5083610dabc28d46654c71d087593e8850dc26c if the target lacks the harness.

## Owner decision
Mordrix remains publicly visible during development, without a project license. Use GitHub-hosted Actions heavily: every required automated correctness test executes there; performance benchmarks run there when explicitly reactivated. Local/aiserver checks are useful for debugging, not acceptance evidence. No local-only benchmark claims. If the owner later elects to make the repo private, revisit hosted CI policy before changing visibility; do not silently inherit the public workflow or change repo settings.

## Workflow matrix
| Job | Environment | Frequency |
|---|---|---|
| Foundation | Ubuntu, strict OpenSpec and repository policy | PR, main, manual |
| Static/build | Node 24 pinned, npm ci, lint, types, build, dependency/license audit | PR, main |
| Engine correctness | Ubuntu, macOS, Windows; deterministic unit/integration/property tests, coverage | PR, main |
| Browser E2E | Chromium, Firefox, WebKit; Linux all three, native Windows Chromium and macOS WebKit smoke | PR, main |
| Responsive/accessibility | Portrait/landscape, mobile browser profiles, keyboard/touch, reduced motion, offline, axe checks | PR, main |
| Engine and simulation benchmarks | Linux/macOS/Windows, fixed seeds and workload versions | PR, main |
| Browser benchmarks | Production build, Chromium/Firefox/WebKit on Linux; representative mobile emulation | PR, main |
| Extended stress | Larger seed corpus, long-run memory, extra device/browser combinations | Scheduled weekly and manual |

Use fail-fast false for independent matrix jobs, least privileges, bounded timeouts and concurrency cancellation for superseded PR runs. Required jobs never silently skip; on unavailable runner, report as pending/blocked. Do not create placeholder successful jobs. Protect secrets and use unprivileged PR triggers. Only upload original/generated fixtures, never secrets or third-party proprietary content.

## Benchmark workloads
- Engine: initial run setup and room generation, legal action enumeration, forecast, traversal, combat and chained effects, gear replacement, serialization/restore and replay.
- Simulation: fixed versioned seed corpus, deterministic policies, complete runs, throughput, outcomes, turns, invariant violations, reachability and item usage.
- Browser: production bundle raw/gzip sizes, cold/warm startup with fixed cache/throttle conditions, turn-to-visible-feedback latency, rotation frame intervals/p95, repeated restart and resource retention, WebGL fallback.
- Each result records workload version, commit, OS/runner, CPU, Node/browser, GPU/rendering mode, dependencies, seed, sample count, warmup, p50/p95, throughput where appropriate, and raw samples. Browser software rendering is labeled as such.

## Comparisons and acceptance
Measure baseline and candidate on the same runner/job when practicable, with matching toolchain/browser, corpus and settings. Use warmups and at least 5 repeated samples (more for noisy workloads), report variance and sample distribution. Initial baseline is the first passing run, stored as an artifact and referenced by commit; no invented historical values. Compare PR against merge base, main against last accepted comparable baseline. A missing/incompatible baseline is explicitly reported and must be approved or regenerated; no silent pass.

Initial proposed regression gate: stable engine throughput or median latency regression >10%, browser timing >20%, compressed bundle growth >10%, or verified resource retention growth beyond documented budget. Define minimum absolute change and noise floor per workload before enforcing. Rerun noisy timing failures using paired measurements; persistent regressions fail; genuinely inconclusive measurements are reported and require explicit review. Correctness, deterministic invariants and absolute size limits (once set) are hard failures. Tune thresholds using observed CI variability, not to hide regressions. Never auto-update a baseline to erase a regression.

Retain JSON/CSV raw data, summary, coverage, browser traces/screenshots on failure and benchmark comparison via Actions artifacts (30 days proposed), and publish a concise job summary. Store accepted baseline provenance and benchmark commands in docs. Require passing relevant hosted runs before merge, release or OpenSpec archive; document any explicit owner-approved exceptions. Configure required branch checks when workflows exist and owner approves settings changes.

## Hardware and accessibility boundary
Hosted benchmarks are reproducible regression signals, not certification of real mobile GPU performance. Browser profiles emulate viewport/touch, not actual iPhone/Android hardware. Real mobile devices and VoiceOver/JAWS/NVDA checks are additional validation, with explicit untested coverage. No false FPS or device compatibility claims.

## Implementation status
Executable game, correctness and performance harnesses implemented. Consolidated release-candidate evidence must come from the exact final commit; historical passes do not certify a later build.

For the consolidated candidate, an initial timing failure triggers one additional matched pair in reversed order. Both reports are retained. A repeated regression on the same workload fails the gate; inconsistent threshold crossings are explicitly labeled inconclusive timing variance and remain an acceptance-review item, not proof of improvement. Static/asset byte correctness remains a hard gate.

## v0.47 candidate
The prior v0.46 hosted artifacts identified a confirmed gzip-only regression (398,867 bytes vs 362,035 baseline) on six browser comparisons; local Terser build is 387,755 bytes, below the unchanged 10% ceiling. Windows asset-backed collection failed its 5-second rendered-turn assertion, not a correctness job; explicit scene invalidation and a 30-second functional readiness bound preserve actual measured latency. New rules-19 workload records artwork-ready startup, actual reward transaction, frame intervals and resource counts as a new baseline. Default-rules release study runs 240 cases on each engine job and 1,800 on the isolated stress job. Existing comparisons and thresholds remain unchanged.

### Visual review gallery
The independent visual-review job generates actual Chromium production-build screenshots and geometry/replay reports for desktop, phone and compact profiles; artifacts include a browsable index, results and failure traces. Run npm run test:visual then npm run visual:gallery locally. No pixel-difference thresholds replace gameplay correctness or performance gates. See VISUAL-REVIEW.md.
