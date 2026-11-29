## ADDED Requirements

### Requirement: Reproducible checks
Repository SHALL execute required correctness tests in GitHub-hosted Actions during public development. Performance benchmarks SHALL be deferred until the original asset-backed working demo, with the harness retained for explicit manual execution. Required checks SHALL cover strict spec validation, lint, typecheck, production build, unit/property/integration tests, seeded simulation and browser acceptance. Local results SHALL NOT substitute for required CI evidence.

#### Scenario: Verification
- **GIVEN** clean checkout with pinned deps
- **WHEN** run documented checks
- **THEN** verify replay, invariants, complete run, forecasts, saves, interactions; failures block acceptance

### Requirement: Measured accessibility and performance
Demo SHALL record test evidence for browser/device, input, reduced motion and assistive technology coverage, plus measurements against QUALITY.md. Untested coverage and unmet targets SHALL be explicit.

#### Scenario: Readiness
- **GIVEN** tests run
- **WHEN** assess release
- **THEN** record actual device/browser measurements and unresolved issues

### Requirement: Asset provenance
Distributed content SHALL be original or redistributable with recorded permissions and attribution; no proprietary extracted assets.

#### Scenario: New asset
- **GIVEN** asset proposed
- **WHEN** add to repository
- **THEN** ledger records origin, rights and attribution before acceptance

### Requirement: Cross-platform CI and benchmark gates
GitHub Actions SHALL run correctness checks on Linux, macOS and Windows; browser tests SHALL cover Chromium, Firefox and WebKit, including mobile viewport/touch profiles. After the asset-backed demo performance gate is reactivated, every PR and main push SHALL execute the applicable benchmark suite, including engine transitions, forecasts, generation, complete seeded runs, serialization, production bundle size, startup, interaction/rotation timing and repeated-run resource retention. Baseline and candidate comparison SHALL use matching runner/browser/toolchain and workload settings, repeated samples and explicit noise tolerance. Correctness failures and confirmed performance regressions SHALL block acceptance. Initial baseline creation SHALL NOT be reported as an improvement.

#### Scenario: Regression on a pull request
- **GIVEN** a comparable baseline and candidate benchmark run
- **WHEN** a reproducible regression exceeds the documented threshold
- **THEN** the CI gate fails and publishes evidence identifying the workload and metric

#### Scenario: No baseline exists
- **GIVEN** the first successful benchmark run
- **WHEN** the CI job completes
- **THEN** it establishes a documented baseline with raw measurements and does not claim a performance improvement

#### Scenario: Hosted evidence
- **GIVEN** a completed PR or main workflow
- **WHEN** results are collected
- **THEN** coverage, test reports, benchmark JSON, environment metadata and failure traces are retained as GitHub artifacts and the workflow summary links them

#### Scenario: Unsupported hardware measurement
- **GIVEN** hosted browser timing uses software rendering or a virtual GPU
- **WHEN** mobile readiness is evaluated
- **THEN** the report labels that limitation and does not substitute hosted timings for physical-device GPU measurements
