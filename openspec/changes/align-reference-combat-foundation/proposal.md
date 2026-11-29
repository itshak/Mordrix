## Why

The v0.9 prototype has proven the circular dungeon interaction, but several combat mechanics differ from the documented reference. Correct those foundations before expanding content.

## What Changes

- Use the source-linked research in docs/references/ring-of-pain/SPECIFICATION.md and its companion specifications as the reference baseline.
- Introduce typed damage, status, intent and outcome events; separate preview from RNG-consuming execution.
- Correct poison, curse and explosion semantics and preserve deterministic replay.
- Maintain current full-screen visual layout, input parity and large readable feedback.

## Capabilities

### New Capabilities
- `reference-combat-foundation`: versioned combat rules and non-mutating forecasts.

### Modified Capabilities

None; existing demo and encounter changes remain active pending their verification.

## Impact

Engine, content, UI, saves, browser tests and CI benchmarks. No final art production or full campaign expansion in this change. Exact unverified reference behavior requires explicit decisions; no project license or original game assets.
