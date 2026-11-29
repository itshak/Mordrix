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

### Requirement: Authoritative equipment health
Equipment comparisons SHALL show real current and maximum health before and immediately after acquisition, using the same calculation as the committed action.
#### Scenario: Nonlethal reduction
- **WHEN** a relic reduces maximum health but current health remains positive
- **THEN** the comparison displays the resulting HP and maximum HP rather than the aggregate health bonus
- **AND** the item remains selectable when affordable.
#### Scenario: Lethal replacement
- **WHEN** the player accepts a relic that reduces current health to zero or below
- **THEN** the comparison warns of certain death before acceptance
- **AND** accepting commits the acquisition once, closes the reward and saves a terminal defeat at zero HP.
#### Scenario: Unavailable offer
- **WHEN** a reward cannot be purchased or a command is rejected
- **THEN** the player sees an explicit reason and can return to the ring without an uncommitted change.

### Requirement: End-of-run summary
The latest gameplay profile SHALL display a dedicated results page after both victory and defeat, including after reloading a terminal save.
#### Scenario: Complete a run
- **WHEN** a run reaches a terminal result
- **THEN** the summary displays final HP, characteristics, final equipment slots, all collected equipment including replaced and consumed items, score, depth, turns, currency, combat, rewards and recorded chance outcomes
- **AND** the player can retry or start a new run.
#### Scenario: Verify historical results
- **WHEN** the summary reconstructs statistics
- **THEN** it uses the committed command journal and typed outcomes, rejects inconsistent replays, and does not invent unrecorded elapsed time.
