## ADDED Requirements
### Requirement: Reproducible skill league
The research harness SHALL compare distinct deterministic strategies using the same seeds, configuration and ending objectives, without changing production rules.
#### Scenario: Public information boundary
- **WHEN** a strategy chooses an action
- **THEN** it receives only a public observation, available commands and bounded non-oracular forecasts when all current cards are visible; no saved seed, RNG state, hidden card data or future generated offers.
#### Scenario: Matched campaign calibration
- **WHEN** a league runs
- **THEN** it reports wins, losses, action-limit stalls, depth, resources, causes and per-seed outcomes separately by strategy and difficulty, retaining replay evidence for representative failures.
- **AND** the hosted study checks legal actions and resource invariants without imposing arbitrary target win rates.
