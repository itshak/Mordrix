> Historical v0.5–v0.9 implementation notes, not authoritative reference rules. See [SPECIFICATION.md](SPECIFICATION.md) for the researched baseline and corrections.

# Ring of Pain mechanics research — independent Mordrix implementation
Sources (public reference, not source code): 
- https://ring-of-pain.fandom.com/wiki/Stats
- https://ring-of-pain.fandom.com/wiki/Mechanics
- https://ring-of-pain.fandom.com/wiki/Category:Items
- https://ring-of-pain.fandom.com/wiki/Damage_Types
- https://ring-of-pain.fandom.com/wiki/Category:Spellbooks
- https://ring-of-pain.fandom.com/wiki/Poison_Damage
- https://steamcommunity.com/sharedfiles/filedetails/?id=2850127298
- https://store.steampowered.com/app/998740/Ring_of_Pain/

## Rules and implementation status
- Ring traversal: choose either adjacent encounter; passing a creature risks a free attack. Stealth prevents the attack; dodge may avoid it independently. Implemented.
- Player stats: health, attack, defense, speed, clarity. Attack order determined by speed. Player damage is at least one; ordinary melee subtracts defense. Implemented.
- Secondary attributes: dodge and stealth grow with speed, crit grows with clarity and doubles positive unblocked damage, all capped at 80% in demo. Excess defense gives a stepped chance to block piercing; piercing is currently limited to the boss. Implemented with Mordrix-specific starting values.
- Clarity affects healing and kill currency; current scaling is approximate, not exact original rounding. Souls accrue on kills; spending, curses and curse resistance remain pending.
- Equipment: light, head, body, hands, legs, feet, off-hand, weapon, mask, necklace, charm, spellbook, scroll. All slots have inventory representation and original content definitions; only a subset appears in the four-room demo. Spellbook and scroll currently have passive prototype stats, not active use. Item comparison, treasure choices, rerolls, rarity, pricing and active cooldowns remain pending.
- Damage effects: melee, piercing, poison and explosion present. The original also has curse, soul damage, ranged attacks and more status interactions. Need individual rules and test fixtures. Do not infer exact undocumented values.
- Campaign: original has branching routes, varied encounters, event rooms, multiple endings, unlocks and difficulty modes; current Mordrix has four rooms and a boss. Content and behavior parity not achieved.
- Visual: reserve a distinct movement control strip; health bar, compact stat icons, framed equipment slots, 2.8s floating numbers, independent overlapping lifetimes. Original Mordrix illustrations and frames only.
- Save compatibility: rules version 2 uses separate storage key; v1 saves are retained but not loaded automatically. 
- References: screenshots are research-only; no third-party assets in the production game. The community wiki is not an official exhaustive rules spec; some pages failed to load. Future implementation should validate exact values against actual play.

V0.8 implementation decisions (Mordrix balance, not asserted original formulas): common/rare/epic shop prices 5/8/12 souls, one purchase per merchant; cursed chalice 50% + 5 percentage points per positive clarity, cap 90%, heals up to 7 or loses 3 health directly. Eight original relics added.

V0.9: original alternate-path room layouts, exclusive permanent stat blessings and challenge room exit lock. New monster mechanics: contact thorns even on lethal strike, health drain limited to actual HP lost, always-on piercing. Values and routes are Mordrix design choices, not exact reference parity.
