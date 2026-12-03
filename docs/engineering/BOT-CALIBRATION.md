# Bot difficulty calibration — v1

## Scope and protocol
Five independent research-only profiles (berserker, collector, survivor, tactician, strategist), no production engine changes. The primitive profiles prioritize attacks or acquisition and attempt to clear reachable affordable encounters before leaving; they have a bounded movement fallback, not perfect exhaustive room clearing. Survivor values health and equipment; tactician adds spells, safe combat and risk-sensitive navigation; strategist adds bounded single-action forecasts. These are heuristic player models, not human players or a trained optimal solver.

Policies receive a separate observation with visible cards and legal commands, not the engine state, seed, RNG, unopened reward catalogue, or hidden card identity. Hidden targets expose only pass or forced attack when no pass is available. Forecasts are suppressed when any current card is obscured or only one card remains; the adapter substitutes seed/RNG zero for visible-room previews and extracts only numerical risk bounds. No policy calls transition to search actual RNG outcomes. These restrictions are intentionally conservative; tests check representative RNG independence and redaction, not a formal information-flow proof.

40 matched calibration seeds plus 20 independent holdout seeds per bot/difficulty (900 runs total). Same seeds, alternating Dawn/Dusk objectives, and balanced locked/unlocked item catalogues across all profiles. Main-route focus, automatic side visits, no daily modifiers. Fixed 1,200-action cap. All actions accepted by the actual engine; HP/soul invariants checked each step. Representative and stalled runs replayed exactly. Local pilot initially exposed full-health final potion loops; fixed before frozen v1 cohorts. Do not tune on holdout and continue to describe it as independent.

## Results
| Bot | Difficulty | Calibration wins | Holdout wins | Combined wins | Stalls | Mean depth |
|---|---|---:|---:|---:|---:|---:|
| berserker | story | 1/40 | 1/20 | 2/60 | 0 | 4.87 |
| collector | story | 1/40 | 2/20 | 3/60 | 0 | 5.60 |
| survivor | story | 16/40 | 8/20 | 24/60 | 0 | 12.35 |
| tactician | story | 27/40 | 13/20 | 40/60 | 1 | 14.48 |
| strategist | story | 39/40 | 18/20 | 57/60 | 0 | 15.82 |
| berserker | normal | 0/40 | 0/20 | 0/60 | 0 | 1.55 |
| collector | normal | 0/40 | 0/20 | 0/60 | 0 | 1.97 |
| survivor | normal | 3/40 | 0/20 | 3/60 | 0 | 8.97 |
| tactician | normal | 13/40 | 5/20 | 18/60 | 0 | 11.45 |
| strategist | normal | 23/40 | 12/20 | 35/60 | 0 | 13.72 |
| berserker | harsh | 0/40 | 0/20 | 0/60 | 0 | 1.13 |
| collector | harsh | 0/40 | 0/20 | 0/60 | 0 | 1.18 |
| survivor | harsh | 0/40 | 0/20 | 0/60 | 0 | 4.95 |
| tactician | harsh | 2/40 | 0/20 | 2/60 | 0 | 5.53 |
| strategist | harsh | 2/40 | 1/20 | 3/60 | 0 | 7.77 |

899/900 terminal campaigns. One tactician Story stall, seed 2415085369, Dawn stage 0, depth 16, 23 HP, four remaining encounters; movement oscillated around an archer. Reported separately, not a loss or engine defect. Retain this v1 baseline; fix bot navigation in a separate profile revision and compare on fresh seeds.

Normal is strongly skill-sensitive (0/60 wins each for both naive bots, 3/60 survivor, 18/60 tactician, 35/60 strategist). Story is accessible to the stronger profiles but not to blindly aggressive players (2/60 and 3/60); investigate the early learning curve, not necessarily globally lower enemy stats. Harsh is very punishing (3/60 strategist; 2/60 tactician), and should be assessed as an expert challenge. Small cohorts and heuristic profiles limit statistical confidence. No difficulty values changed. Raw cause fields may contain encounter IDs where a named source is unavailable; use representative journals to investigate rather than treating these as named creature counts.

## Reproduce
Run from repository root:
- `BOT_SEEDS=40 node --experimental-strip-types scripts/bot-league.ts`
- `BOT_SEEDS=20 BOT_COHORT=holdout node --experimental-strip-types scripts/bot-league.ts`
- `node --experimental-strip-types --test tests/bot-league.test.ts`

Optional `BOT_NAME` and `BOT_DIFFICULTY` filters. Reports under reports/bot-league-* include per-run data, aggregate counts, Markdown and representative win/loss/stall saves. Dedicated GitHub Actions matrix uploads all three difficulty reports, 40+20 seeds on normal runs and 100+100 on scheduled runs. No arbitrary win-rate gate; legality, replay and resource checks are correctness gates. Aggregate baseline retained in BOT-CALIBRATION-v1.json.

## Next
Review with owner, compare early enemy damage, loot access, health economy, elite/finale damage and avoidable-death frequencies. Make one versioned balance change at a time, compare paired outcomes on new seeds, and confirm with actual human playtests. Do not change historical rules-20 replay semantics.

## v2 pursuit refinement
The frozen v1 baseline remains unchanged. A prolonged chase of an evasive elite at a locked gate now allows a visible potion, reward opening, or gear decline to shorten the ring after the movement budget is exhausted. Seed 2415085369 now wins in 491 actions (165 passes), versus a 1,200-action stall (933 passes). On the same 40 Story tactician seeds, wins changed from 27 to 25, losses from 12 to 15, and stalls from 1 to 0. This is a correctness/termination improvement, not evidence of higher skill. Rules 20 were not modified. New reports use bot-league-v2-* and a fresh validation cohort begins at seed index 200001.

Fresh validation: 150 campaigns (10 seeds × five profiles × three difficulty levels), zero stalls. Story wins 1/0/3/5/9, Normal 0/0/0/5/4, Harsh 0/0/0/0/1, in profile order. The small sample is not sufficient to rank tactician vs strategist; no game difficulty changes. Full aggregate data retained in BOT-CALIBRATION-v2.json. The standard npm test and coverage scripts now include the bot tests.

## Rules 21 learning-curve experiment
Same policy version 2, same 10 validation seeds per profile/difficulty as Rules 20 (paired 150 campaigns). Rules 21: 150/150 terminal, zero stalls. Normal berserker mean depth 2.3 → 5.4; collector 2.3 → 5.4; Harsh berserker 1.0 → 2.0 and collector 1.0 → 2.1. Story tactician wins 5 → 8, strategist 9 → 10; Normal tactician wins 5 → 0, strategist stays 4; Harsh strategist stays 1. This is evidence of smoother early survival, not global difficulty improvement. Investigate Normal midgame economy and threat combinations before tuning stats. Different room generation shifts RNG sequences, so these are seed-matched campaigns, not identical encounter-by-encounter counterfactuals. The previous validation cohort is now reused for comparison, not independent of this experiment.

## Rules 22 midgame bridge (policy v2 comparison)
Rules 21 versus 22, matched 30 holdout seeds per Normal profile, 300 campaigns total; all terminal. Survivor wins 0→2, tactician 8→12, strategist 20→26; primitive bots unchanged at 0. Mean depths 8.27→8.73, 13.00→13.90, 15.03→15.60 respectively. This cohort is distinct from the initial 10 validation seeds but uses the same deterministic holdout indexing protocol as earlier studies. Rules 22 caps projectile/explosive/pulse overlap in core depths 7–12 (one-based) and introduces bridge floors 11–12, without reducing creature stats or changing the opening. A 150-run v2 calibration smoke across all difficulties found one Story tactician stall (seed 1401181143) at the Dawn elite with a negative-value shrine; policy v3 now consumes the safest viable shrine when the movement budget is exhausted, and the same 10-seed Story tactician sample improved from 7 wins/1 stall to 8 wins/0 stalls. Do not combine v2/v3 rates as if identical. `BOT_POLICY=2 BOT_RULES=21` reproduces the baseline; default policy 3 and rules 22 are for future studies. Advanced Normal completion is high and primitive Normal completion still zero, so human onboarding and broader calibration remain necessary.

## Rules 23 multi-hit combat curve
Policy v3, 20 matched holdout seeds per Normal profile in Rules 22 and 23 (200 campaigns), plus 10 validation seeds per profile/difficulty in Rules 23 (150 campaigns). The direct-melee one-shot metric counts attacks on initially full-health ordinary hostile creatures with a resolved physical hit; excludes explosive/poison-burst families, neutral creatures, anchors and elites. First physical event must reduce HP to zero to count a one-shot; criticals are included, collateral and relic proc kills excluded. Floors 1–4: 547/853 (64.1%) → 52/872 (6.0%). Floors 5–10: 498/1118 (44.5%) → 151/1003 (15.1%). Normal holdout tactician wins 9→5/20; strategist 20→14/20; survivor 2→1/20. Separate Rules 23 validation Normal tactician and strategist both 3/10, giving 8/30 and 17/30 respectively across the two Rules 23 samples. No stalls across 350 campaigns. Story validation strategist 8/10, tactician 4/10; Harsh strategist 1/10, other profiles zero. Primitive completion remains low. The first-hit frequency is observational, conditional on the bots' choice to attack; it is not a guarantee for human players.

## Rules 24 starting weapon choice
150 campaigns, policy v3, same 10 validation seeds per profile/difficulty as Rules 23. Normal strategist 3→6 wins, tactician 3→2, survivor 0→1; Story tactician 4→7, strategist 8→9; Harsh strategist 1→0. No stalls. Normal early direct one-shot rate 16/424 (3.8%) → 24/419 (5.7%). Opening choice adds meaningful player agency with no new damage or item-stat changes. Sampling two weapons rather than one shifts the reward RNG stream: comparison is seed-matched, not an isolated causal estimate. Broader testing and human review are still necessary.

## Rules 25 tactical opening arrangement
150 campaigns, policy v3, same 10 validation seeds per profile/difficulty as Rules 24. Normal strategist 6→7 wins, tactician 2→4, survivor 1→1; Story strategist 9→10, tactician 7→9; Harsh no wins. No stalls. Normal early direct one-shot rate 24/419 (5.7%) → 22/428 (5.1%). Primitive bots still fail to complete the campaign and Harsh remains difficult. Different layouts and monster RNG outcomes mean these are paired seed observations, not an isolated causal estimate. Directional previews measured on 1,475 committed states (10 seeds, up to 150 policy actions each) on the development server: median 0.214 ms, p95 0.825 ms, p99 1.399 ms, max 3.369 ms. This is not a mobile-device performance benchmark.

## Rules 26 side-path coverage
100 Normal campaigns (10 validation seeds per profile for baseline policy 3 and experimental route-aware policy 4). Baseline entered zero side rooms. Policy 4 entered 214, exited 210, died in four (three Ember Tangle, one Cinder Crossing). 20 different optional templates entered. Tactician wins 4→5/10, strategist 7→6/10, survivor 1→1; no primitive wins or stalls. Policy 4 only uses visible adjacent public route contracts, choosing healing when wounded and combat when sufficiently equipped and healthy. It is optional via BOT_POLICY=4; standard policy 3 remains unchanged. Small samples, repeated seeds and selection bias prevent concluding a path is safe merely because no deaths were observed. Future refinement should consider the high explosive-room loss rate and larger holdout cohorts.

## Rules 27 Harsh and premium economy
Policy 4, 20 matched holdout seeds per Harsh profile in Rules 26 and 27 (200 campaigns), plus 150 Rules 27 validation campaigns. Harsh mean depth in profile order: 1.75→3.60, 2.10→3.10, 7.65→8.35, 7.30→10.15, 8.00→11.90. Wins 0→0, 0→0, 0→1, 3→2, 5→6. Optional-room visits 216→312; deaths therein 12→10. Strategy acquisition count 18.6→28.9 per run. These changes combine enemy and economy tuning, so attribution is not isolated. Rules 27 validation wins in profile order: Story 1/0/8/7/10, Normal 0/0/2/4/7, Harsh 0/0/0/1/6 (ten each). No stalls across all 350 simulations. Small cohorts and seed reuse limit conclusions; Harsh still needs human assessment and tactician results are mixed.

## Rules 28 finale differentiation
Final results: 100 matched Normal holdout campaigns (50 per ruleset), plus 150 Rules 28 validation campaigns, all policy 4, no stalls. Holdout strategist 6→7/10 wins, tactician 1→1, survivor 3→3. Validation wins by profile order: Story 1/0/7/7/10; Normal 0/0/2/4/7; Harsh 0/0/0/1/6. Boss-specific instrumentation measures direct physical first hits on full-health elites or Oracle, and Oracle deaths with prior stage <2. Initial candidate had 5/6 Oracle victories skip the second phase; the final half-health transition absorbs excess damage during that action and yields 0/28 phase skips across final samples. Full-health boss first-hit kills remain 5/18 on the final Normal holdout and 25/80 on validation, which are conditional on attack selection, not overall boss kill probabilities. The phase transition itself does not guarantee the boss lives long enough to execute every later attack. A captured endgame build had 46 attack, 100% crit, and a forecast of 88 damage against Farshot. Future work should quantify late-game stat accumulation and elite durability, rather than simply increase all enemy HP.

## Rules 29 permanent specialization progression
The seed-1 finale build in Rules 28 had +30 permanent attack and +25 permanent armor, versus +12 equipment attack and +12 equipment armor (base attack 4). Rules 29 reduces the marginal gain of large attack/armor shrine upgrades after +8/+16 invested points; equipment and other primary stats are unchanged. 200 matched Normal holdout campaigns (20 seeds per profile per ruleset, policy 4), plus 150 Rules 29 validation campaigns, no stalls. Among finale entrants (24→27, selected population), mean attack 29.21→27.41, armor 39.96→24.59, permanent attack 12.08→10.74, permanent armor 28.71→13.56. Direct boss full-health one-shot events 8/47→5/49. Early direct ordinary one-shot events unchanged at 52/779. Holdout wins by profile: 0/0/4/7/13 → 0/0/6/6/14 (20 each). Validation wins: Story 1/0/5/9/10, Normal 0/0/2/2/6, Harsh 0/0/3/0/6 (10 each). Results are mixed; Normal/Harsh tactical policy needs more adaptation and human review. Boss one-shot counts are conditional on selected melee attacks; the finale stat means compare different surviving populations, not a controlled same-loadout experiment. Shrine gain UI, engine, forecasts and bot scoring use a shared progression function.

## Rules 29 spell-aware policy experiment
100 matched Normal holdout campaigns, 10 seeds per profile and policy (4 versus 5), no stalls. Policy 5 scores certain outcomes of legal free artifact actions using an RNG-neutral preview in fully visible rooms: actual HP damage, collateral kills, healing, cleansing, shields, freeze and poison; penalizes self-damage and scroll expenditure. Suppresses exact scoring in veiled rooms. Tactician artifact use 109→188, wins 2→3; strategist 220→273, wins 7→6; other profiles unchanged. Overall 329→461 artifact uses, same total wins (12/50 per policy). This is a research strategy, not proven stronger overall. Policy 4 and standard default 3 remain available. No engine combat rules changed. The study reuses the first ten holdout seeds, so it is not fresh validation.

## Rules 30 legendary identity
300 matched validation campaigns (150 per ruleset, policy 4, ten seeds per profile and difficulty); all terminal, no stalls. Strategist wins unchanged: Story 10, Normal 6, Harsh 6. Tactician improves 9→10, 2→3, 0→1 respectively. Survivor Normal 2→1, other survivor rates unchanged; primitive outcomes unchanged. Total wins 44→46 across 150 campaigns per ruleset. This comparison also includes the bot's additional value for the new legendary effects and uses previously studied seeds; it does not isolate the effect strength or establish independent win-rate improvements.

## Rules 30 release gate correction
The release study was still hardcoded to Rules 20. It now shares the browser default constant and ran 240 Rules 30 campaigns, 63,160 actions and 2,157 bounded forecasts. All runs terminated with resource, forecast, replay and summary-ledger invariants intact. Results in RELEASE-STUDY-rules30.json: 7/40 normal main Dawn, 7/40 normal main Dusk, 15/40 normal detour Dawn, 15/40 normal detour Dusk, 8/40 Harsh detours and 22/40 daily. These are the deterministic dungeon policy, not the bot league or independent human samples.

## Rules 30 fresh release cohort
New disjoint seed indices starting at 300000, 30 seeds per profile and difficulty, alternating endings and unlock cohorts, policy 4. All 450 campaigns terminated without stalls. Wins in profile order (berserker/collector/survivor/tactician/strategist): Story 1/1/16/27/26, Normal 0/0/3/13/24, Harsh 0/0/1/8/16. Normal early direct ordinary full-health one-shots 60/1195; Story 323/1365; Harsh 34/1110. Oracle phase skips 0/64 victories. Fresh relative to earlier named cohorts, but not a human difficulty estimate; policies share seeds and samples remain finite. No tuning performed against this cohort. Story still punishes indiscriminate play.
