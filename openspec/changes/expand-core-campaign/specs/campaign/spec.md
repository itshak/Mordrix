## ADDED Requirements
### Requirement: Independent campaign progression
The campaign SHALL distinguish core depth from additional visits and keep card identity unique across visits.
#### Scenario: Optional detour
- **WHEN** a player enters an optional gate and returns
- **THEN** core depth is unchanged and previously consumed cards are not regenerated.
#### Scenario: Scheduled merchant or reward
- **WHEN** the next core depth has a scheduled visit
- **THEN** that visit occurs before the core and does not consume a core depth.

### Requirement: Deterministic regional campaign
The full campaign SHALL expose sixteen core depths, data-driven regional encounters, ten special templates and two distinct finale routes.
#### Scenario: Final choice
- **WHEN** the player reaches the decision chamber
- **THEN** either finale can be selected and its ending is recorded only after satisfying its exit condition.

### Requirement: Replay and interface
The campaign SHALL preserve prior rule profiles and expose depth, visit type and route risk in accessible controls.
#### Scenario: Save in side visit
- **WHEN** a run is saved during a detour
- **THEN** exact replay restores the current visit and suspended core state.
