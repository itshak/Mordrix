## 0. Review
- [x] Review proposal and reconcile latest consolidated M1; final M1 correctness acceptance remains separate.
## 1. Contracts and transactions
- [x] Implement isolated pure reward-session reducer, explicit economy profiles and transaction tests (run-journal/equipment/UI integration below remains open).
- [x] Add versioned session state, actions and typed economic outcomes; save/replay pending sessions; retain v6 saves. (v7 opt-in preview; v6 remains default.)
- [ ] Finish atomic paid/free/stray/shop opening, two offers, revision-bound choice, abandonment and tiered rerolls. (Paid/free/shop sessions integrated; direct stray gear still uses legacy equip, rarity pools and final shop pricing pending.)
- [x] Add independent soul yields and short/experimental economy profiles with source-linked decisions (calibration harness still pending).
## 2. Builds
- [x] Add jar/gem and 50 original items; four rarity tiers, roles, shared pool and validated effect schema. (60 items, 15 slots, four roles plus shared, validated on-hit/on-kill effects.)
- [x] Implement atomic stat/effect replacement with health/shield edge-case fixtures.
- [x] Implement standard/compromise/specialist stat choices and exact previews.
- [x] Implement explicit active target validation, event recharge and scroll consumption.
## 3. UI
- [x] Connect v7 treasure/merchant session dialog, open price, two offers, stat comparison, reroll, resume after reload and stale-offer protection. Local Chromium desktop/mobile E2E passed.
- [x] Add 15-slot responsive HUD, cost and rarity text, comparison and two-offer session controls. (Local desktop/mobile viewport and reward tests pass.)
- [ ] Add focus-safe target/choice flows and typed reward feedback; verify mouse/touch/keyboard/reduced motion. (Stat and spell target choices and cancel flow implemented and tested locally in desktop/mobile Chromium; full input parity and hosted verification remain.)
## 4. Validation
- [ ] Test replay mid-choice, stale/double actions, affordability, zero/limited pools and negative stat edges.
- [ ] Evaluate 16-depth synthetic ledger plus short demo with 200 and 2,000 distributed seeds per policy; report by starting gear and depth.
- [ ] Retain planned reward transaction/reroll/active benchmarks for asset-backed performance phase; preserve correctness gates.
- [ ] Pass strict OpenSpec, all applicable hosted unit/coverage/browser correctness jobs (performance deferred) and publish artifacts.
- [ ] Deploy verified branch, verify version, document decisions and unresolved reference evidence; do not merge/archive if blocked.

V0.14 reward preview (?rules=10): all stray equipment uses free single-offer sessions, explicit abandon/choose, retained focus and separate save profile. Local 41 engine groups and 2 new keyboard/touch browser tests pass. Economy study 200/2,000 seeds per policy, 6,000 live and 8,000 synthetic stress runs, no stalls, exact live replay and conserved ledgers; findings in M2-ECONOMY.md. Full-campaign prices not adopted; full hosted M2 correctness/interaction acceptance and deployment remain pending.

M3 initial batch on stacked openspec/align-dynamic-encounters: V0.15 (?rules=11, separate v11 save/content 7). Five new original creatures (14 total), deterministic pursuit, fuse arm/tick/detonation, rear ranged strikes, pass blocker, fleeing loot; pure next-intent planner, typed movement/countdown/escape events and actual symbolic HP forecasts. Movement swaps only traversable nonenemy cards, never crosses player gap; stable actor snapshot, no autonomous phase on exit/noncommitted reward actions, frozen actors wait. Self detonation grants no souls; existing explosion chain retained. 46 local unit groups, two Chromium desktop/mobile accessible-intent tests, production build, lint, strict OpenSpec pass. 2,000 distributed seeds per policy: normal 1,824 wins/176 losses; branch 1,550/450, all 2,000 visit trial. All 4,000 terminate and restore exactly. No final balance claim; six more archetypes, extended effects, dynamic raycast/fuzz and hosted gates pending. M2 latest hosted run remains separate; no merge/archive/deployment.

V0.16 encounter preview (?rules=12/content 8): 20 original creatures, six new families (stance, split, teleport, summon, neutral and multi-hit), capped deterministic spawning, no spawn reward farming, Frost Soles kill-trigger freeze with phase expiration, and actual scene turn diagnostic for raycast validation. 55 local engine groups incl. 60 bounded randomized dynamic runs, lint/build and 5 strict OpenSpec changes pass. Stress: 2,000 normal seeds 1,766 wins/234 losses, 2,000 branch seeds 1,550/450, all trial visits; zero stalls/exact replay. New desktop/mobile real-mesh summon tests 2/2 after explicit dialog-close and actual rendered-turn synchronization; initial desktop immediate post-HUD-update click missed, so rapid-input timing not fully verified. Earlier profiles retained, hosted acceptance pending, no final assets/deployment or performance gate.
