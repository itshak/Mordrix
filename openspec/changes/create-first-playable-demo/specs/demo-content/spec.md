## ADDED Requirements

### Requirement: Original demo content
Demo SHALL have at least six original creature archetypes including boss, twelve items across four slots, supplies, hazards and exits. Validate IDs, references and effects.

#### Scenario: Valid content
- **GIVEN** validated registry
- **WHEN** start seed
- **THEN** first room provides meaningful actions and reachable progression

#### Scenario: Invalid content
- **GIVEN** duplicate ID or unknown effect
- **WHEN** validate
- **THEN** fail with actionable diagnostics

### Requirement: Complete dungeon
Demo SHALL contain three regular rooms and final boss arena with seeded generation, reachable exits and telegraphed boss behavior.

#### Scenario: Winning run
- **GIVEN** viable seed and winning legal commands
- **WHEN** traverse rooms and defeat boss then escape
- **THEN** victory summary reports seed and turns
