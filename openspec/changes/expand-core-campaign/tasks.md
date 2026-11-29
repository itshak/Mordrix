## Foundation
- [x] Specify campaign and review progression reference.
- [x] Implement independent depth, visit ID/history and deterministic generation.
- [x] Add regional pools, scheduled shops/rewards, eight optional templates with return-to-core.
- [x] Add distinct finale choices and ending records.
- [x] Refine finale-specific boss phases and progression pressure. Dedicated two-stage bosses, seeded regional variation and four hostile-clear checkpoints; final difficulty tuning belongs to M5.
## UI
- [x] Expose depth, visit, gate risk and finale choice, preserving short demo.
## Verification
- [x] Test graph, visits, card identity, route return, no duplicate rewards, both endings and replay. (Deterministic fixtures and local desktop/mobile detour/reload tests passed.)
- [ ] Run distributed simulations and assess economy/balance; full hosted correctness. (Local v14 4,000 stress replays and 400 crossover runs, mixed random action coverage and calibrated economy passed; hosted matrix pending.)
- [ ] Verify deployment; archive only after acceptance. Performance deferred.
