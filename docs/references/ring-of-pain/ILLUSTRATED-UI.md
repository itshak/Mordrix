# Illustrated selection and encounter interface
Observed design reference, 2026-11-29.

## References
- Official Steam screenshot: https://cdn.akamai.steamstatic.com/steam/apps/998740/ss_5ddd9b06b70a30eaf5be17befef8e2ef09ceb993.1920x1080.jpg — two enlarged item offers, stacked right-hand colored characteristic tokens, slot medallion, parchment title ribbon, effect description, smaller existing equipment and replacement arrows, discard and reroll, retained player HUD.
- Original developer demo gallery: https://twicedifferent.itch.io/ring-of-pain — enlarged choices and existing slot silhouettes; https://img.itch.zone/aW1hZ2UvNzIwNjgxLzM5OTUyODYuanBn/original/kFiAOa.jpg
- MobyGames screenshot collection: https://www.mobygames.com/game/151104/ring-of-pain/screenshots/windows/ — treasure, gifts, creature interactions and run end.
- Gameplay walkthrough: https://www.gigazine.net/gsc_news/en/20211226-ring-of-pain/ — circular placement and creature reward badges.
- Mechanics: https://ring-of-pain.fandom.com/wiki/Treasure — one selection per offer set, reroll using souls; https://steamcommunity.com/sharedfiles/filedetails/?id=2850127298 — use corner stat tokens for quick item evaluation.

## Implemented visual rules
- Rules 19 use an immersive native modal scene over the dimmed dungeon, rather than a generic text-heavy dialog. Two offer cards on desktop with responsive mobile layout, one card for a stray reward.
- Art occupies the principal card region; compact, original SVG icon-and-number stat tokens on the upper-right; rarity frame, circular slot medallion, title ribbon, compact special effects and equip/buy action.
- Current equipment or empty slot appears beside each offer (below on narrow devices). Hover and keyboard focus highlight the replacement slot and preview authoritative net stat changes in a persistent player HUD, including current/max health when it actually changes.
- Currency, reroll cost, discard and return/resume stay distinct. No simulated purchase or state mutation on hovering. Fatal health changes remain explicitly flagged.
- Main ring uses new art-first canvas textures, creature HP/attack/defense/speed and soul tokens, loot cost, rarity framing and short intent captions; foreground card enlarges on hover. No creature HP on unrelated items. Original Mordrix illustrations and icon paths, no reference image shipped.
- Stat boosts use large emblem cards, signed delta badges and current-stat preview; accessible list and keyboard activate the same chooser. Full textual inspection remains available on demand.
- Existing rule-6–18 presentation remains selectable; rule-19 engine and journal format unchanged. The reference layout is observed, not pixel-identical; touch arrangement, icon geometry, and text sizing are adapted for accessibility and original art.

## Acceptance
104 local engine/asset tests remain green. Eight final desktop/mobile Chromium UI checks cover offer art geometry, no horizontal clipping, 15-slot inventory, nonmutating focus comparison, close/resume, exact committed acquisition/reroll/discard, 3D artwork, detailed controls and stat choice. Two additional active-book desktop/mobile tests passed before the final readout/altar refinement. Screenshots are retained in Playwright test artifacts. Human visual/pacing review remains outstanding. Previous hosted v0.29 result 14/15: Windows offline artwork decode timed out; bounded decode batches and scoped 120-second offline test budget now applied, awaiting hosted validation.
