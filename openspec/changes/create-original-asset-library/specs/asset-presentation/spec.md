## ADDED Requirements
### Requirement: Original offline assets
The game SHALL use locally bundled original encounter artwork, with readable stats and intents independent of asset loading.
#### Scenario: Artwork unavailable
- **WHEN** an artwork fails to load
- **THEN** the card remains actionable with its fallback art and authoritative labels.
### Requirement: Independent audio controls
The game SHALL provide opt-in effects and ambience with separate volume controls and equivalent visual feedback.
#### Scenario: Muted or blocked audio
- **WHEN** audio is disabled or browser policy blocks playback
- **THEN** gameplay and all outcome information remain available.
### Requirement: Asset coverage and provenance
Every authored creature and relic SHALL have a manifest entry and validated local asset.
#### Scenario: Registry changes
- **WHEN** an item or enemy is added without artwork
- **THEN** correctness validation fails.
