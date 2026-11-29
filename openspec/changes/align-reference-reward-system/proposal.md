## Why

M1 establishes deterministic combat. M2 must make equipment choices and resource management the core of a build, not merely enlarge the current static item list. The source-linked reference progression and UI specs identify 15 slots, rarity-dependent treasure fees, two choices, stat trade-offs, and reusable/consumable effects. The four-room demo economy cannot adopt full-campaign prices without calibration.

This is a draft prepared while M1 hosted acceptance is pending. Owner decision 2026-11-29: start M2 implementation in parallel with outstanding M1 correctness acceptance.

## What Changes

- Expand to 15 equipment slots and at least 50 original item definitions across four original build roles and four rarity tiers.
- Separate interaction sessions from committed turns; model paid treasure, free reward, stray equipment and shop semantics, fixed offer identities, explicit costs and escalating rerolls.
- Add independent soul yields and profile-specific economy values; test a synthetic 16-depth economy before enabling full-campaign pricing.
- Add standard/compromise/specialist stat selections and attack/event-charged active items, with explicit target selection and no-op cancellation.
- Extend save/replay, forecasts, accessible HUD and hosted benchmarks. Retain short demo and original artwork direction.

## Capabilities

### New Capabilities
- `reference-reward-system`: deterministic reward sessions, equipment builds, active-item rules and economic profiles.

### Modified Capabilities

None. The existing active demo and combat changes remain separately gated.

## Impact

Engine, content, save rules, session UI, accessible equipment controls, CI and balance diagnostics. No advanced autonomous creature movement, full campaign generation, meta progression or production artwork in M2. No proprietary reference content or license changes.
