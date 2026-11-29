## ADDED Requirements

### Requirement: Optional routes
The engine SHALL expose alternate adjacent gates, preserve route history, and allow the main route to remain available.

#### Scenario: Enter a sanctuary
- **WHEN** the player activates an adjacent sanctuary gate
- **THEN** the next room is peaceful and contains a choice of permanent blessings

#### Scenario: Select a blessing
- **WHEN** the player takes one shrine
- **THEN** its stat bonus persists and the other shrines disappear

#### Scenario: Trial exit is locked
- **WHEN** any enemy remains in the trial room
- **THEN** exiting is not a legal action

### Requirement: Deterministic creature abilities
The engine SHALL resolve thorns, health drain and piercing using authoritative combat rules.

#### Scenario: Attack a thorn creature
- **WHEN** a melee hit lands on a thorn creature
- **THEN** its contact damage applies even if the creature dies

#### Scenario: Health drain
- **WHEN** a draining creature deals actual health damage
- **THEN** healing is bounded by that damage, missing creature health and its drain value

### Requirement: Replay and presentation
The game SHALL preserve branching decisions through deterministic replay and expose adjacent actions through both visual and semantic controls.

#### Scenario: Restore a branch
- **WHEN** a saved branch run is reloaded
- **THEN** its region, route and permanent stat bonuses match the replayed state
