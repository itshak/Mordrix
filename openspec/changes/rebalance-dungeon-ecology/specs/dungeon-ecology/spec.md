## ADDED Requirements
### Requirement: Combat floor encounter budgets
Rules 18 SHALL generate nonempty, depth-gated hostile populations and multiple resource opportunities without adapting enemy characteristics to the current player build.
#### Scenario: Enter ordinary core floor
- **WHEN** a player enters a core combat floor
- **THEN** at least four enemies and four equipment opportunities exist, with stronger and more diverse later threats
- **AND** the room has a main exit and a depth-appropriate alternate path.
### Requirement: Distinct encounter behaviors
Explosive, poison, ranged, pursuing and armored creatures SHALL provide different tactical decisions using their authoritative breed characteristics.
#### Scenario: Destroy explosive creature
- **WHEN** a creature with an explosion death effect dies unfrozen
- **THEN** its authored blast affects adjacent targets and the player only when spatially adjacent.
### Requirement: Concise equipment comparisons
Equipment offers SHALL show actual HP comparisons only for health-changing equipment and preserve explicit lethal-risk warnings.
#### Scenario: Inspect equipment without health change
- **WHEN** a player opens an offer that does not change maximum health
- **THEN** no redundant HP comparison appears on that offer.
