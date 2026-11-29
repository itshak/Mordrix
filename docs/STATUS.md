# Status
M0 foundation complete. M1 [create-first-playable-demo](../openspec/changes/create-first-playable-demo/proposal.md) is in implementation and verification.
A runnable four-room browser vertical slice, deterministic engine, original procedural card presentation, equipment, combat, saves and offline service worker exist on the implementation branch. Run `npm ci && npm run dev` with Node 24; production build via `npm run build` and `npm run preview`.
Supplementary Linux tests: engine suite passed, TypeScript checked, production bundle built; Chromium gameplay, offline reload, automated axe and browser benchmark ran successfully before final balance adjustment. Balance adjustment: 119 wins / 381 losses for 500 deterministic policy runs (not human playtesting).
Hosted CI matrix and performance comparison added; required hosted evidence, physical device testing, VoiceOver/NVDA/JAWS validation and final acceptance remain pending. Do not archive or merge until gates pass. No project license; public during development.


V0.2 interaction iteration: direct Three.js mesh activation and hover previews, right-click pass and visible left/right controls, camera-facing illustrated cards, React Spring movement/hover/turn animation. Verification in progress; native device and accessibility evidence still pending.

V0.3: screenshot-led visual iteration. See docs/references/ring-of-pain/README.md for provenance and visual criteria. Two fixed foreground slots, lower perspective, bottom HUD, original dungeon geometry, hit/slash and removal animations, compact visual controls. Hosted and real-device verification remain pending.

V0.4: viewport-filling visual mode with persistent bottom HUD and inventory, native fullscreen toggle, settings and detailed actions as in-view overlays. Core engine and ring perspective unchanged.

V0.5: reference-led HUD, 13 equipment positions, longer floating damage, separate movement strip, clarity, dodge, stealth, crit, parry and souls. Rules version 2 uses a separate save key; old saves remain untouched. Full reference mechanics parity is not claimed.

V0.6: screenshot-led HUD composition, compact corner currency and controls, bottom-left health/stat stack, original SVG artifact silhouettes and larger spellbook/scroll frames. Desktop navigation wings use a conservative projected foreground clearance; narrow displays reserve a separate control strip. No engine rule or save changes. Active spellbook/scroll use remains unimplemented.

V0.7: larger HUD, Relic Cache with three choices and stat comparison, four-soul deterministic reroll, Tome of Embers active adjacent damage with three-turn cooldown, Ward Sigil consumable shield/cleanse. Rules version 3 starts a separate save; old saves retained. Shop, curses, branching and broader content remain pending.

V0.8: wandering merchant, soul-priced rarity tiers, eight additional relics, cursed chalice risk/reward and clarity resistance, shield refill exploit fix. New rule version 4 uses separate local save.

V0.9: two optional branching room variants, peaceful sanctuary with one permanent blessing, dangerous crucible with a locked exit, three new enemy archetypes (thorns, drain, piercing), persistent route history and previews. Rule version 5 uses a separate local save.

V0.9 local validation: 15 engine groups passed; 200 baseline and 200 branch-policy simulations terminate. Branch policy wins 197/200 (not a human win rate and not comparable to baseline policy). This is an initial balance, not final difficulty.

Research milestone: comprehensive system-level reference specification in docs/references/ring-of-pain/SPECIFICATION.md. Next implementation change: align-reference-combat-foundation. No gameplay changes in this commit; v0.9 remains the deployed demo.

V0.10 combat foundation candidate (rules 6): typed damage, heal, status, reaction and death outcomes; stack-based poison; potion cleansing; nonlethal curse; adjacency-dependent explosion chains; branch-enumerated forecasts independent of saved RNG. Existing v5 local save is retained under its original key. Local engine tests: 20 groups pass, including 200 bounded random-action trajectories with replay and forecast checks. Local 200-seed policy runs: normal 107 wins / 93 losses; branch 197 wins / 3 losses (both 0 unfinished). Strict OpenSpec validation, typecheck and production build passed locally. Hosted CI, browser/device verification and deployment are pending; no merge/archive or parity claim. See docs/references/ring-of-pain/M1-DECISIONS.md.

V0.10 follow-up: shared target-independent potion effect, branch-derived intent targets, rapid stale-input and reduced-motion fixtures; 22 local engine groups and three targeted Chromium regressions pass. Extended 2,000 seeds per policy: normal 1,057 wins, branch 313 wins; no unfinished runs. Branch-policy win rate is seed-sensitive; do not infer general balance from 200 seeds. Browser runner compatibility fix pins Linux browser jobs to Ubuntu 24.04 (Playwright 1.56.1 rejects Ubuntu 26.04). Full hosted evidence and deployment still pending.

V0.10 hosted follow-up (8645f32): OpenSpec and all three engine/paired benchmark jobs passed. WebKit offline emulation failed on macOS and Ubuntu despite other browser tests passing there; upstream Playwright #42775 documents the same error. Replaced emulation with real origin shutdown, explicit failed network request, two offline reloads and persisted gameplay; local Chromium regression passes. Full fresh hosted acceptance remains pending.

V0.10 consolidated renderer candidate: static geometry instancing, demand-driven WebGL, stable DOM-to-ring callbacks, completed impact cleanup, retained reduced-motion turn feedback, and CSS-pixel resolution on small canvases. Prior M1 and experimental CI evidence and limitations are recorded in docs/engineering/experiments/static-dungeon-instancing.md. Benchmark collection uses the same 180-second sampling harness for both builds, publishes raw base/candidate reports and retains existing thresholds. Engine suite 22/22, lint/build and strict OpenSpec pass locally. Full combined hosted matrix against the v0.9 baseline and deployment remain pending.

Owner decision 2026-11-29: prioritize playable mechanics and original assets; defer timing/throughput/draw-call regression gates until the asset-backed demo. All correctness checks remain mandatory. Consolidated v0.10 local engine 22/22 and desktop/mobile production/viewport/render lifecycle suite 8/8 passed. Prior demand-rendering Windows correctness tests passed (benchmark collection alone timed out); latest consolidated full correctness matrix is pending. M1 implementation is sufficient to start M2 in parallel, not yet formally accepted/archived.

M2 development started separately: pure reward-session reducer, deterministic distinct offer sampling, paid/free/stray/shop opening, immutable revision/offer IDs, paid session history, bounded alternative rerolls, atomic resource debit/acquisition outcomes and separate demo/campaign economy profiles. This is a tested foundation, not yet wired into the playable run, inventory or save journal. All current M1 gameplay remains unchanged; M2 integration and balancing pending.
