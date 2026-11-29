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
