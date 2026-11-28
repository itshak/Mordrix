## ADDED Requirements

### Requirement: Reproducible checks
Repository SHALL provide strict spec validation, typecheck, lint, unit/property tests, production build, simulations and browser acceptance integrated in public CI as applicable.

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
