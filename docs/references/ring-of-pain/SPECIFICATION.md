# Ring of Pain reference specification — research baseline
Research date: 2026-11-29. Target: mature 1.6-era game (Multiclass update, October 2023); exact patch behavior must be checked where relevant. Mordrix baseline: ac48565 (v0.9).

## Scope and reading order
This is an independently written functional study, not the original developer's internal design document or a claim to reproduce the original art, source, names, dialogue, or level data. Reference behavior is evidence, not automatically a Mordrix balance decision. The specifications below supersede historical approximation notes in MECHANICS.md.
- [Combat and simulation](COMBAT-SPEC.md)
- [Campaign, content and economy](PROGRESSION-SPEC.md)
- [UI and interaction](UI-SPEC.md)
- [Implementation gap matrix and acceptance](IMPLEMENTATION-PLAN.md)
- [Evidence catalogue](SOURCES.md)

Confidence conventions: D = directly documented in a public source; O = visible in a screenshot; C = corroborated community account or indexed excerpt; U = unknown or disputed, requires testing; M = proposed Mordrix implementation. A source ID links to SOURCES.md. Exact formulas are only claimed when the source provides them. All other numbers are candidates or unknown. Do not silently fill unknowns.

## Product model
The reference combines a circular encounter board, turn-based tactical survival, equipment-driven builds, resource management, route decisions and unlockable variety. It is not conventional deck construction: cards represent encounters rather than a hand of actions. The player occupies a gap in a cyclic sequence and normally interacts with the two bordering encounters. Inspection should not advance time. The reference rewards deliberate decisions and rapid execution of known actions. [S01,S02,S03,S17]

Published scope: 16 core depths, two endings, 25+ side dungeons, four environmental regions, 300+ items, 15 equipment positions, 50+ creature types, multiple difficulties and a daily challenge with 40+ modifiers. These are long-term comparative scale indicators, not commitments to duplicate proprietary content. [S01]

## Independent implementation principles (M)
1. Engine commands are sole authoritative mutations. UI cannot duplicate combat rules.
2. Preserve a playable, explicitly versioned reference-alignment profile; implement changes in separately tested increments.
3. Retain original Mordrix content, art and names. Use a declarative effects vocabulary for similar general gameplay mechanisms.
4. Build full, coherent gameplay before commissioning or generating final visual assets.
5. Never infer a hidden random outcome in a preview. Show deterministic effects, conditional outcomes, probabilities and visible enemy intentions.
6. Every behavioral requirement gets a deterministic fixture, replay test when applicable, and mouse/keyboard/touch acceptance for exposed actions. GitHub-hosted CI remains mandatory; local checks are supplementary.
7. A full reference catalog is not a license to reproduce the original game. Source links and locally ignored screenshots are research material only.

## Research limits
Public sources describe a large subset of rules but not complete internal event ordering, exact rounding, every item interaction, all generator probabilities or input timings. Some wiki pages returned HTTP 402/robots denial; indexed excerpts are marked C. No original executable was instrumented and no original game run was performed during this research. The initial evidence ledger lists reproducible black-box observations needed to close those gaps. Do not advertise complete parity.
