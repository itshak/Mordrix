## ADDED Requirements
### Requirement: Art-first equipment selection
Rules 19 reward offers SHALL present large illustrations, compact icon-number characteristics, rarity, name and effect information with the current equipment visible.
#### Scenario: Inspect an offered relic
- **WHEN** the player hovers or focuses an offer
- **THEN** the current item or empty slot is shown and the player HUD previews net stat and health changes
- **AND** no command, RNG or saved state is changed.
#### Scenario: Commit or reroll
- **WHEN** the player selects, rerolls, discards or resumes an offer set
- **THEN** the existing authoritative reward transaction rules remain unchanged.
### Requirement: Illustrated dungeon cards and upgrades
The main encounter and stat-selection views SHALL prioritize art and compact numeric emblems over repeated prose, while retaining detailed accessible inspection.
#### Scenario: Choose permanent upgrade
- **WHEN** an adjacent altar is activated
- **THEN** its legal choices are shown as enlarged cards with exact deltas
- **AND** only the explicitly chosen command is committed.
