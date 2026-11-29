## ADDED Requirements

### Requirement: Deterministic autonomous encounters
The engine SHALL resolve a bounded autonomous phase after committed actions with stable actor order, explicit movement constraints, countdowns and typed outcomes.
#### Scenario: Pursuit and blocked path
- **WHEN** a pursuing enemy has a traversable neighbor toward the player
- **THEN** it moves exactly one position without crossing the gap or overlapping another creature.
#### Scenario: Timed blast
- **WHEN** a bomber reaches the front and arms
- **THEN** its two subsequent eligible phases count down before spatial detonation, with no duplicate reward.
#### Scenario: Frozen creature and noncommitted action
- **WHEN** a creature is frozen or an action does not commit a turn
- **THEN** its autonomous countdown and action do not advance.

### Requirement: Explicit creature intentions
The interface SHALL expose current next-turn intent and the engine SHALL forecast conditional results without revealing hidden RNG.
#### Scenario: Ranged or moving creature
- **WHEN** the player inspects or previews an action
- **THEN** accessible intent text and typed forecast describe relevant attacks and movement, without mutating the run.

### Requirement: Replay compatibility
The new rules SHALL preserve earlier replay profiles and restore the new creature state exactly.
#### Scenario: Saved armed creature
- **WHEN** a run is saved during an armed countdown
- **THEN** replay restores the same countdown, card order, HP and RNG.
