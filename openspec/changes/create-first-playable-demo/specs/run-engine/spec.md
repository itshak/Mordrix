## ADDED Requirements

### Requirement: Deterministic transitions
The engine SHALL own state, seeded randomness, commands and ordered events independent of rendering, wall clock and input modality.

#### Scenario: Replay
- **GIVEN** same seed, content version and commands
- **WHEN** run twice
- **THEN** states and events match exactly

#### Scenario: Invalid command
- **GIVEN** stale ID or illegal action
- **WHEN** submitted
- **THEN** reject without mutation, RNG consumption or advancing turns

### Requirement: Circular traversal
The engine SHALL track ordered stable encounter IDs and a gap with two actionable neighbors, preserving topology on movement and removal.

#### Scenario: Wraparound
- **GIVEN** ring with at least three encounters
- **WHEN** pass adjacent card at boundary
- **THEN** advance gap to correct pair and resolve hostile reaction once

#### Scenario: Removal
- **GIVEN** adjacent card consumed
- **WHEN** remove encounter
- **THEN** remaining IDs preserved and gap has no dangling references

### Requirement: Combat and forecasts
The engine SHALL implement health, attack, armor, speed, evade, poison, shield and explosion with documented phase order. Forecast SHALL be non-mutating and expose deterministic consequences and uncertain probabilities.

#### Scenario: First strike
- **GIVEN** faster player can kill enemy
- **WHEN** attack
- **THEN** enemy dies before retaliation and forecast agrees

#### Scenario: Chained effects
- **GIVEN** death triggers explosion
- **WHEN** resolve action
- **THEN** effects and deaths resolve in stable order once

### Requirement: Equipment and terminal run
Engine SHALL support four equipment slots, replacement preview, decline, exits, boss victory and death.

#### Scenario: Replace gear
- **GIVEN** filled slot and offer
- **WHEN** confirm replacement
- **THEN** derived stats update once

#### Scenario: Terminal
- **GIVEN** player dies or escapes after boss
- **WHEN** resolve action
- **THEN** show summary and reject further gameplay commands
