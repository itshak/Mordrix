## Context and constraints

Read PROGRESSION-SPEC P02–P06, UI-SPEC, COMBAT-SPEC and M1-DECISIONS before implementation. Reference figures are source-linked hypotheses where unresolved; do not claim original parity. M1 rules 6/save schema 2 remain playable. M2 adds a new rule/save profile and retains old saves. No backward replay migration without explicit evidence. Keep current full-viewport ring and large, persistent stats; DOM interaction must not depend on WebGL.

## Decisions

### 1. Authoritative reward transaction

Model discriminated reward session kinds: treasure, corpse, stray, shop, stat-choice. Session records source card ID, session ID, rarity, immutable offer IDs, revision, rerollCount, openingPaid and consumed IDs. Commands open, choose, reroll, abandon and inspect distinct from physical ring actions. Inspection/closing/cancelling target selection is UI-only and RNG-free. Paid opening debits exactly once; a paid session persists when closed/reopened, and explicit abandon forfeits it (Mordrix decision). Choose validates session/revision/offer identity before atomic debit/equip/consumption; failed operations leave RNG, log and turn unchanged. No duplicate acquisition by stale clicks. Opening and reroll consume no combat turns; the completed reward pickup/abandon commits one turn. While a session is pending, unrelated committed actions are blocked until resolution. Shop visits can purchase each offer once; each successful purchase commits one turn. Use separate typed economic outcomes (debit, grant, offer, replacement) and preserve combat outcomes.

### 2. Economy and calibration

Keep two independent profiles: short-demo and experimental 16-depth ledger. Full reference price anchors (common/rare/epic/legendary) opening 20/40/75/160; first reroll 0/3/6/20; increment 2/3/6/20; shop 15/30/60/100. Profile owns opening, per-reroll increment and item price; use stable session rarity until M3/M4 explicitly models promotion. Free reward opening zero; first common reroll free, subsequent rerolls escalate. Independent per-enemy soul yields and explicit clarity modifier, reward credit separate from kill source. Seeded pool selection without replacement, explicit fallback when eligible items fewer than two; never loop indefinitely or expose future offers via forecast.

Use stratified starting equipment coverage, 200 regular and 2,000 distributed stress seeds per policy. Compare paid opens, purchases, affordability by depth/tier, rerolls, zero-reward paths, terminal balances, build diversity, deaths, time. Add a synthetic 16-depth ledger harness independent of current room generator; do not call it a full campaign. Decide default demo tuning after measured results. Reference prices not copied into demo blindly.

### 3. Equipment and effects

Keep stable armor/hands/boots IDs; add jar and gem. Item definitions require stable ID, slot, rarity, stats, role, optional set and declarative effect metadata. Four original roles: offense/guard, vitality/control, clarity/resources, agility/status. Shared items supported. Start with at least 50 authored original items, test registry coverage and duplicate IDs. No effect that is advertised but not executable. Equip/replace as one validated engine operation, recalculate stat and effect diff including health/shield; define maximum-health policy explicitly and test negative values. Preview never alters equipment.

Effect dispatch extension uses typed trigger, conditions, effect, target, priority, source item ID and stable ordering; do not expose arbitrary callbacks in saves. Initially implement only supported stat modifiers, shield, damage, poison, cleanse and healing. Recursion guard and deterministic tie-breaker; complex autonomous or movement triggers deferred to M3.

### 4. Stat and active choices

Stat choice records exact deltas for each offer. Standard positive, compromise positive selected and negative other offered stats, specialist positive selected and negative all other primary stats. Profiles define primary stat set, ranges and curse behavior; distinguish permanent modifiers from equipped ones. Explicit preview for max HP changes, sacrifices and legal availability. Active items declare target mode, cost, cooldown, recharge event and consumption; charge counts eligible committed attacks only for the initial spellbook, not elapsed pass/inspect actions. Scroll one use. Invalid/cancelled target leaves state, RNG, charge and journal unchanged. All actions produce authoritative combat/reward outcomes.

### 5. Presentation and acceptance

15-slot HUD, full viewport, large icons and stat figures, no overlap with foreground cards. Use two-offer overlay with stable focus, item rarity text (not color alone), slot/replacement/deltas, opening/reroll costs and souls. Reveal only known offers. Target flow highlight and accessible DOM buttons, confirm/cancel, modal focus restoration, independent visible outcomes. At 1024x768, 1440x900, narrow portrait/landscape and zoom, no mandatory control clipped. Use existing semantic actions, mouse/touch raycasts and reduced-motion tests. Retain keyboard-only/axe gates and physical assistive-tech limitations.

### 6. Verification and sequencing

Pure reducer transaction tests first, then item/active/stat integration, then UI, then economy simulation and hosted correctness tests. Retain M1 baselines for the deferred performance phase and plan explicit workloads for opening, reroll, replacement, target validation and replay mid-session; new metrics establish baselines and do not exempt existing regression gates. Run full GitHub OS/browser correctness matrix before deployment, no merging or archival until validated. Preserve M1 branch while proposal review is pending.
