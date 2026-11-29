# Current reference baseline

Read [SPECIFICATION.md](SPECIFICATION.md) first. It supersedes the early prototype notes below and links the complete research and implementation plan.

# Ring of Pain: visual research reference pack

Reference only. All screenshots remain the property of their respective rights holders. Do not distribute them with Mordrix, embed them in the game, crop them into sprites, use them as textures, or add them to GitHub/CI fixtures. The original sources are linked below; run the downloader to keep a local research copy. This directory documents design observations, not a claim to any third-party rights.

| Local screenshot | Original source | Design observation |
|---|---|---|
| 01-encounter.jpg | [Official Steam screenshot](https://cdn.cloudflare.steamstatic.com/steam/apps/998740/ss_852825088636f3af186d58092bf4d27219fb0295.1920x1080.jpg) | Two dominant upright foreground cards, tight central gap, overlapping encounters receding into the scene, movement controls immediately outside the pair, bottom player HUD. |
| 02-loot.jpg | [Official Steam screenshot](https://cdn.akamai.steamstatic.com/steam/apps/998740/ss_5ddd9b06b70a30eaf5be17befef8e2ef09ceb993.1920x1080.jpg) | Item selection emphasizes equipment art, stat differences and explicit accept/discard decisions. |
| 03-creatures.jpg | [IGDB press kit](https://images.igdb.com/igdb/image/upload/t_original/sc65bp.jpg) | Creature health above card art, silhouette contrast, layered darkness, primary cards at eye level. |
| 04-combat.jpg | [Official Steam screenshot](https://cdn.cloudflare.steamstatic.com/steam/apps/998740/ss_ac4e03bf21619de70fac3def5179dfff0f5b66e9.1920x1080.jpg) | Effect preview, target indication, combat-readable foreground, persistent equipment strip. |

Source pages: [Steam](https://store.steampowered.com/app/998740/Ring_of_Pain/) · [IGDB press kit](https://www.igdb.com/games/ring-of-pain/presskit).

## Mordrix visual acceptance direction

- Keep the first two encounters large, close together, upright, and accessible by direct pointer interaction. Preserve the spatial ring and receding overlaps; avoid a bird's-eye tabletop look.
- Use a lower camera with perspective and fading distant scenery. Use original creature art, color palettes, frames, and environments.
- Keep health, stats, gear, and status information below the arena; the header must not consume gameplay space.
- Place left/right traversal at the flanks of the foreground pair, with pass risk visible. Use hover for exact outcomes and tap/click for actions.
- Make hits, damage numbers, healing, equipment acquisition, card removal and rotation visually legible. Use React Spring and Three.js, with reduced-motion support.
- Retain accessible semantic controls as an alternative, not the dominant visual mode.
- Compare screenshots at desktop and portrait sizes. Verify a full mouse-only winning run and touch controls before acceptance. Manual visual quality and real-device testing remain necessary.

Additional reference URLs: [combat effects](https://media.hrkgame.com/screens/ring-of-pain_20201015174702/.thumbnails/ss_e4c77ae69099fb26d9ad56239bbceb7c6601f144.600x338.jpg/ss_e4c77ae69099fb26d9ad56239bbceb7c6601f144.600x338-800x500.jpg), [equipment reward](https://cdn.mobygames.com/screenshots/18522911-ring-of-pain-windows-finders-keepers-a-guaranteed-room-where-owl.jpg), [stat bar](https://blog-uploads.eneba.games/uploads/2024/12/image-9.jpeg). See MECHANICS.md.
