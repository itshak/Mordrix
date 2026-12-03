## ADDED Requirements

### Requirement: Typed combat outcomes
The engine SHALL emit ordered typed outcome events with stable source and target identity, damage type and amount, and shall apply each death and reward at most once.

#### Scenario: Chain damage
- **WHEN** an explosion kills a neighboring creature with a death effect
- **THEN** the engine resolves the resulting chain deterministically without duplicate death rewards

### Requirement: Poison and curse
The reference-aligned profile SHALL resolve poison according to stack count and prevent direct curse damage from killing a living entity.

#### Scenario: Three stacks
- **WHEN** three poison stacks tick without further application or mitigation
- **THEN** successive ticks deal three, two and one damage and the status expires

#### Scenario: Potion cleanses
- **WHEN** a player drinks a normal or cursed potion
- **THEN** existing poison is cleared before any subsequent poison tick

#### Scenario: Nonlethal curse
- **WHEN** direct curse damage would reduce a living entity below one health
- **THEN** that entity remains at one health

### Requirement: Spatial damage
Explosion damage SHALL depend on ring adjacency at resolution rather than applying automatically to the player regardless of position.

#### Scenario: Distant explosion
- **WHEN** a creature explodes while not adjacent to the player's gap
- **THEN** the player receives no direct damage from that explosion

### Requirement: Honest previews
Inspection SHALL not mutate state or RNG and SHALL expose deterministic effects and conditional risks without revealing hidden sampled outcomes.

#### Scenario: Random curse preview
- **WHEN** the player inspects a cursed reward repeatedly
- **THEN** the visible probability and possible outcomes remain consistent and no RNG state advances

### Requirement: Presentation and replay
The visual and semantic controls SHALL dispatch the same legal commands and display the same authoritative outcomes.

#### Scenario: Restore versioned run
- **WHEN** a supported run journal is restored
- **THEN** its authoritative state equals its replayed state and incompatible prior saves remain preserved separately

