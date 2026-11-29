## 1. Research baseline
- [x] Record sourced combat, progression, content, economy, UI and evidence gaps.
- [x] Audit v0.9 and prioritize implementation.
## 2. Engine foundation
- [x] Introduce typed damage, status, intent, preview and outcome events; version save rules.
- [x] Add stat breakpoints, negative-stat and ordering fixtures; document unresolved reference behavior.
- [ ] Implement poison stack ticks and potion cleansing for player and creatures. (Stack ticks implemented for both, player cleansing implemented; creature potion use absent in demo content.)
- [x] Implement nonlethal curse and clarity resistance with explicit base/cap profile.
- [x] Implement spatial explosion chain resolution and separate kill attribution.
- [x] Eliminate RNG leakage from forecasts and test deterministic preview/outcome agreement.
## 3. Presentation
- [x] Render typed damage/status effects, forecasts and feedback in existing fullscreen ring and semantic controls.
- [ ] Verify input parity, rapid actions, stable targeting, readable HUD, reduced motion and viewport bounds.
## 4. Acceptance
- [ ] Run strict OpenSpec validation, unit tests, coverage, builds, browser matrix and benchmarks on GitHub Actions.
- [ ] Run normal and branch simulation policies and bounded legal-action fuzzing; report balance and unresolved rules.
- [ ] Deploy validated playable branch and verify version; do not merge/archive with missing mandatory gates.
- [ ] Update docs with measured evidence and proceed to reward-system milestone only after review.
