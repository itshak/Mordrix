# Calibrate difficulty with a reproducible bot league

## Why
The existing dungeonPolicy is a single regression workload, not a model of player skill. Compare deliberately different strategies on matched campaigns before changing balance.

## What changes
- Separate research-only public observation adapter and deterministic bot strategies.
- Matched Story/Normal/Harsh cohorts, both ending choices, recorded completion, depth, encounters, resources, losses and stalls.
- Hosted CI smoke/study reports, replayable failure evidence and an independent holdout cohort.
- No runtime bot dependency or gameplay-rule changes; tune only after examining evidence and owner playtests.
