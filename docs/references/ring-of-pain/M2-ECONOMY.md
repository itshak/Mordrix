# M2 economy calibration — provisional Mordrix choices

Owner policy: correctness and original playable content first, performance acceptance deferred until asset-backed demo. V0.14/rules 10 extends rules 9 with stray transactions, separate save key, no silent replay migration. Known direct gear uses one free offer, no reroll; opening/inspection does not commit a combat turn; choosing or abandoning commits one turn. Paid caches persist after closing. Merchant prices use actual rarity, not session rarity. Demo economy remains distinct from the reference-inspired campaign anchors. Item stats and drop rates are original Mordrix decisions, not verified reference parity.

## Reproducible correctness study
Run `npm run economy` (200 distributed seeds per policy), or `STRESS=1 npm run economy` (2,000). Hosted engine jobs run the same study, with scheduled stress. Reports/economy-study.json includes depth totals, first-adjacency affordability, balances, spending, income, opening types, rerolls, acquisitions, deaths, and live starting-weapon strata. Each live run verifies resource conservation and exact journal replay; each synthetic transaction verifies conservation. No timing data collected.

Synthetic model: sixteen hypothetical depths, four equal rarity bands; 2–5 kills per depth, sampled authored enemy yields plus depth-band increment; one treasure per depth, free corpse every third, shop every fourth. No combat or actual campaign generator. Two policies (conserve and one affordable reroll), two price profiles. This is a pricing hypothesis, not a representation of reference drop rates or full-game difficulty.

## Local stress results (2,000 seeds each)
| Synthetic policy | Paid treasures opened / 32,000 | Mean final souls |
|---|---:|---:|
| Campaign conserve | 12,635 | 31.113 |
| Campaign one reroll | 11,759 | 36.763 |
| Demo conserve | 32,000 | 122.853 |
| Demo one reroll | 31,997 | 52.519 |

Campaign conserve by rarity band: 6,105 / 8,000 common, 3,843 rare, 2,059 epic, 628 legendary. One-reroll: 6,105, 3,561, 1,925, 168. Do not switch the short demo to these full-campaign prices. M4 needs actual region income, shop schedules and player path calibration before adoption.

| Live v10 policy | Wins | Losses | Unfinished | Mean final souls | Distinct acquired items |
|---|---:|---:|---:|---:|---:|
| Normal | 1,852 | 148 | 0 | 33.604 | 46 |
| Branch | 1,576 | 424 | 0 | 41.077 | 20 |
| Reward-seeking | 1,938 | 62 | 0 | 28.5945 | 59 |

All 6,000 runs acquired at least one reward and replayed exactly. Normal and branch policies skip paid caches; dedicated reward-seeking coverage opens 2,991 paid caches and rerolls 2,756 times. All recorded deaths occur at final depth. Starting gear is well distributed (knife 661, axe 670, rapier 669 per policy). High bot win rates suggest tuning needed, not a human difficulty estimate. No balance changes made on this evidence alone. Full hosted correctness and final real campaign economy remain outstanding.
