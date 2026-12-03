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

#### Scenario: Distinct resolved combat feedback
- **WHEN** a visible outcome is a critical strike, blocked hit, parry, healing, summon, ranged strike, explosion, poison, soul damage, or Oracle phase transition
- **THEN** the presentation selects a distinct finite cue, prioritizes important outcomes and renders at most four concurrent outcome bursts, independent of the authoritative action result.
#### Scenario: Defeat, traversal and pointer safety
- **WHEN** an encounter is removed or the player enters another room
- **THEN** the presentation uses finite motion, transient effects do not intercept pointer input, and the renderer returns to its demand-driven idle state.
- **AND** reduced motion suppresses these transitions without hiding game state or changing replay.

#### Scenario: Creature-specific acting
- **WHEN** resolved outcomes include a visible creature attacking, moving, arming a fuse, changing stance, summoning, or suffering damage from another creature
- **THEN** the presentation selects a finite actor motion on existing card geometry with at most five actors per action, and suppresses acting for obscured cards and reduced-motion mode.
#### Scenario: Exact rest after ring movement
- **WHEN** a creature teleports or a ring card is removed
- **THEN** angle normalization and spring rest precision prevent numerical-noise animations, and the renderer reaches zero idle frames after visible effects settle.

#### Scenario: Regional ambience and rarity discoveries
- **WHEN** a rules-20 run changes region or the player opens a rare, epic or legendary reward
- **THEN** the presentation selects the corresponding original soundscape or rarity flourish, at most one secondary audio cue per action, and finite non-intercepting visual discovery decoration.
- **AND** audio starts only after player interaction, mute stops ambience, reduced motion suppresses decoration, and all reward and travel commands retain immediate authoritative resolution.

### Requirement: Reproducible visual review
The system SHALL capture real seeded gameplay screenshots and geometry/replay metadata in a dedicated hosted Chromium job, without changing authoritative game state or replacing correctness/performance gates.
#### Scenario: Multi-viewport review
- **WHEN** the visual-review suite runs on a production build
- **THEN** opening, tactical, reward, inspection, finale and end-of-run scenes are captured across desktop and phone profiles, with opening/reward/victory compact viewport checks.
- **AND** ordinary comparison cards are aligned, the inventory fits the reviewed compact merchant viewport, review-only interactions do not alter the save, and screenshots and reports are retained as CI artifacts.

### Requirement: Visual-first presentation
The current illustrated interface SHALL prioritize artwork, consistent icons, numeric values and concise useful labels, while preserving exact semantic descriptions, meaningful risk warnings and non-color-only rarity indication.
#### Scenario: Progressive disclosure
- **WHEN** the player views the current ring, relic choice or final build
- **THEN** routine statistics and known relic effects use icon recipes, and full details are available through independent keyboard/touch inspection or expandable sections.
- **AND** inspection never commits a purchase or action, Escape dismisses only the topmost details, and the persistent detailed-label preference, flat mode and large-text mode retain explanatory labels.
