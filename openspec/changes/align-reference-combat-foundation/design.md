## Context

Read the reference COMBAT-SPEC, UI-SPEC and IMPLEMENTATION-PLAN first. The observed reference and proposed Mordrix design are distinct. This change implements milestone M1 only.

## Decisions

- Use stable entity IDs, pure legal actions and an explicit ordered event queue. Represent damage source, kind, target, amount, mitigation and attribution.
- Persist content/rule profile and journal; preserve previous saves. Do not change render library or ring camera without a demonstrated need.
- Preview deterministic consequences and conditional chances without exposing sampled RNG. Validate against typed outcomes.
- Implement stack poison, nonlethal curse and position-dependent explosion first; add individual fixtures for phase ordering. Where reference is unknown, document the chosen ordering and confidence.
- Retain accessible semantic input, large stat icons and independent floating event lifetimes.

## Risks and verification

Changes may substantially alter difficulty and replay compatibility. Keep explicit balance profiles and compare comparable workloads on GitHub-hosted CI. Record unknown rules and black-box verification needs. Require physical-device testing before accessibility claims. Reference art remains research-only.
