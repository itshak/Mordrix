## ADDED Requirements
### Requirement: Equipped artifact inspection
Equipped items SHALL expose their active stats, effects and charge state without changing the run.
#### Scenario: Inspect equipped relic
- **WHEN** the player hovers, focuses or inspects an equipped passive item
- **THEN** a readable description appears without advancing the world or changing RNG.
### Requirement: Explicit treasure affordability
Paid treasure SHALL communicate required currency and the current shortfall before commitment.
#### Scenario: Insufficient souls
- **WHEN** an adjacent treasure costs more souls than available
- **THEN** inspection explains the exact shortfall and cannot consume souls, time or RNG.
### Requirement: Authentic chance outcomes
Chance feedback SHALL derive from the actual committed engine decision, not an independent decorative roll.
#### Scenario: Failed stealth
- **WHEN** the committed stealth roll fails
- **THEN** the recorded threshold and draw explain the failure and the appropriate enemy response occurs.
### Requirement: Versioned reference conformance
Documented gameplay corrections SHALL use an independent rules profile with source-linked acceptance fixtures and preserve historical saves.
#### Scenario: Free active item
- **WHEN** a valid normally free spell or scroll is committed in the new profile
- **THEN** the immediate effect resolves without advancing world time or unrelated status and creature ticks.
