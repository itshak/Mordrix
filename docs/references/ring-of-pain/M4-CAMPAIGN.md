# M4 initial campaign validation

Rule 13, content 9. All prior rule profiles remain separate. Sixteen core depths (including decision depth), four mandatory merchant visits, two mandatory free-reward visits and eight optional templates. The latter restore the same remaining core cards with stable identities; no duplicate rewards, no time or RNG rewind. History counts core resumptions as additional visits. The two finales currently reuse authored creature behaviors, not final boss state machines.

Original regional pools, layouts and encounter schedules are provisional design choices. Use the existing demo prices until the full campaign income/progression is tuned. No claim of exact reference parity.

## Local correctness study

`npm run campaign:study` verifies 200 distributed seeds per policy. `STRESS=1 npm run campaign:study` verifies 2,000 each. Optional `CAMPAIGN_POLICY=main-dawn` or `detours-dusk` runs only one policy, with a distinct report filename. CI runs correctness study and uploads reports; no performance acceptance. The initial combined stress invocation timed out after the complete Dawn corpus; Dusk completed independently. All completed runs verified soul conservation, terminal state and exact journal replay.

| Stress policy | Wins / runs | Mean turns | Mean soul income | Mean spending | Paid treasures opened |
|---|---:|---:|---:|---:|---:|
| Main path / Dawn | 2000/2000 | 69.8075 | 96.818 | 52.678 | 7486 |
| All detours / Dusk | 2000/2000 | 113.6405 | 137.739 | 97.384 | 11259 |

Every policy reached all 16 core depths, four merchant and two reward visits. Every Dusk policy run visited all eight optional templates. Each policy acquired all 60 item types across its corpus. Zero stalls, negative balances or replay failures. Bot victory rate 100% indicates these provisional rooms and bosses are easy for the tested strategies, not a measure of human difficulty. Full campaign prices have not been adopted. Next: meaningful progression pressure, richer core generation and finale-specific states, randomized legal action coverage and hosted acceptance. Actual production assets and performance are deferred.

## Enriched campaign, v0.18 (rule 14, content 10)

Original v13 remains replay-compatible. Core depth 1 retains safe opening; depths 2–8 have three enemies and depths 9–15 four. Depths 5–15 add alternating cursed chalices and hazards; interior encounters are shuffled with seeded RNG. Core depths 4, 8, 12 and 15 require hostile clearance. Opening gear and exit positions are retained. These are provisional Mordrix layouts, not copied reference layouts.

Dawn Regent (42 HP): alternates charging and releasing radiance; above half HP releases 4 piercing, at/below half 7. Dusk Oracle (36 HP): first phase summons one guardian, second phase two further guardians and doubles melee strikes; living court members each add two defense (cap six). Freeze suppresses actions and guardian defense. No reward farming from spawned guardians, capped ring at 16. Both finales require all hostiles defeated. Typed boss-phase events, intent text, HP forecasts and exact journal replay.

Separate calibrated economy: opening 9/16/28/48, merchant 9/15/25/40, initial reroll 0/2/5/10, increment 2/3/4/8, ordered common through legendary. Previous demo prices and reference anchor profile remain unchanged. These values were chosen after the 200-seed enriched campaign with demo prices yielded mean income 185.35/273.645; not final tuning.

| v14 final stress policy | Wins / 2000 | Mean turns | Mean income | Mean spending | Paid openings |
|---|---:|---:|---:|---:|---:|
| Direct / Dawn | 1400 | 92.7755 | 174.573 | 108.37 | 8637 |
| All detours / Dusk | 1995 | 145.482 | 265.5495 | 185.418 | 12867 |

No stalls, replay failures or ledger imbalances across 4,000. Crossover, same 200 distributed seeds and current policy: direct/Dawn 144 wins, direct/Dusk 129, detours/Dawn 199, detours/Dusk 200. This indicates detour rewards explain much of the gap; it does not establish human difficulty. Run crossover via CAMPAIGN_CROSSOVER=1 with optional CAMPAIGN_POLICY. Historical v13 report selectable with CAMPAIGN_RULES=13. M5 difficulty profiles should address this gap, including choice costs and scaling; no further blind numerical changes now. 66 engine groups, 40 mixed random/progression runs and local desktop/mobile boss and detour browser tests passed. Final price changes reverified with both boss browser tests. Hosted M4 verification and deployment still pending; M3 hosted correctness and OpenSpec passed (46235130220, 46235130289).
