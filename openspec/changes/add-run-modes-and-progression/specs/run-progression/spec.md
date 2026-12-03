## ADDED Requirements
### Requirement: Immutable run configuration
New runs SHALL bind difficulty, starting light and mode to the saved replay root.
#### Scenario: Restore a configured run
- **WHEN** a run is restored
- **THEN** its configuration, generated encounters and outcomes match regardless of current player unlocks.

### Requirement: Local player progression
Completed replay-verified runs SHALL update the separate local profile once, recording collected items and unlocked achievements.
#### Scenario: Reload completed run
- **WHEN** the same completed run is recorded again
- **THEN** aggregate counters remain unchanged.

### Requirement: Offline daily challenge
Daily runs SHALL derive a deterministic seven-depth challenge from UTC date and challenge version, with fixed config and local first/best scores.
#### Scenario: Same daily date
- **WHEN** independent devices create the same versioned date challenge
- **THEN** their initial run state is identical.
