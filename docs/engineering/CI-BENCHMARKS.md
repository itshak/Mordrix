# GitHub CI and deferred benchmarking policy

**Owner decision, 2026-11-29:** Performance collection and regression gates are deferred until a working demo with actual original production assets exists. This overrides earlier benchmark-per-PR wording below; existing workloads, thresholds and evidence are retained for reactivation. All correctness, accessibility, replay, coverage, build and multi-OS/browser checks remain mandatory. Deterministic simulations still run without timing collection. Manual workflow dispatch can opt into existing performance harnesses; default PR/main/scheduled jobs do not run timing comparisons. Do not describe a deferred benchmark as passed. Asset-backed milestone must explicitly reinstate performance gates before performance acceptance.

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
Foundation workflow exists for spec/policy checks. No executable game or benchmark harness yet; all other jobs are mandatory deliverables of create-first-playable-demo. Do not report them as implemented until actual hosted runs exist.
