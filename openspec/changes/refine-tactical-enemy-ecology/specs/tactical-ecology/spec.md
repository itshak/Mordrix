## ADDED Requirements
### Requirement: Versioned tactical behavior
The system SHALL preserve historical save replay and make rules 20 the default for new runs.
#### Scenario: Introduced threats
- **WHEN** the player enters the designated core depth
- **THEN** the floor contains the corresponding authored tactical breed.
#### Scenario: Phase shield
- **WHEN** a nonelite unfrozen Veil Stepper is targeted by melee on a turn not divisible by three
- **THEN** the strike deals zero damage without triggering weapon-hit effects, and its preview reports zero.
#### Scenario: Detonation and pursuit
- **WHEN** a roaming explosive reaches the player
- **THEN** its two-turn fuse arms, while stationary vessels explode only on death.
### Requirement: Motion without gameplay delay
Presentation SHALL animate actual resolved outcomes, retain accessible controls and honor reduced-motion preferences.
#### Scenario: Reduced motion
- **WHEN** reduced motion is enabled
- **THEN** transient 3D effects and interface entrance motion are disabled without suppressing authoritative outcomes.
