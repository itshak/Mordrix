# Asset provenance
All shipped game card faces are generated in code (original geometric frames, motifs, typography and Unicode symbols); no extracted or externally downloaded artwork. Logo/icon is an original SVG path and circle. Audio is an original synthesized oscillator envelope via Web Audio. Text, names and rules are original project content. System fonts and glyphs are supplied by the browser/OS, not bundled.
Third-party runtime packages: React, React DOM, Three.js and React Three Fiber; inspect their license files and lockfile before distribution. No project license is granted. The visual assets are prototype artwork, not final illustrations.


Card illustrations are original procedural vector silhouettes drawn in Canvas 2D; React Spring (MIT) supplies animation, not assets.

V0.6: original hand-authored SVG equipment silhouettes and gradients in apps/web/ArtifactArt.tsx. The supplied reference screenshot informs layout only; no pixels or assets from it are distributed.

## M6 first original asset library — art v0.21
All 97 bundled illustrations are original vector compositions authored specifically for Mordrix. Sources: assets/source/bestiary.ts (22 distinct creature compositions), assets/source/relics.ts (66 relics using fifteen slot anatomy families, specific overrides and individually keyed engravings, plus nine encounter illustrations). The shared gradients, motifs and tint treatments are original, with no downloaded references, extracted assets, third-party fonts or stock artwork. They are a first engraved-vector art direction for owner review, not final painted illustrations. Item variants still share substantial slot geometry. Four regional lighting palettes reuse the existing procedural dungeon geometry.

Audio: assets/source/audio.ts synthesizes eleven original cues and a sixteen-second seamless ambient loop; no samples, external recordings or copied compositions. Runtime uses independent Web Audio gain nodes and user-gesture activation. No background audio starts on page load.

Regenerate with npm run assets:generate. Committed public/art/manifest.json records exact file paths, sizes and SHA-256 checksums; correctness tests ensure coverage, unique bytes and local-only SVG. Service worker precaches all 109 assets. Runtime card and equipment art falls back to earlier original geometry on load failure. The 1.5 MB library is a working asset pack, not a final aesthetic acceptance. No license is granted.

V0.22 final batch: four original regional floor engravings (assets/source/regions.ts), eight individually refined relic silhouettes, revised original broken-ring icon. Manifest v2: 101 SVG and 12 WAV assets. No third-party art. Owner visual acceptance pending.

## Painted bestiary integration
The complete 22-portrait AI-generated bestiary is installed under public/art/painted/enemies. Original PNG atlases and exact crop provenance are retained under assets/painted-source. The validated v2 painted manifest records 22 entries; the combined asset manifest records 135 files. Painted portraits total 764,312 runtime bytes. The importer verifies source hashes, decoded dimensions, known registry identities and path safety. Existing vectors remain fallbacks. No gameplay rules or save migration. Equipment, encounter and environment painted assets remain outstanding.

## Beta v0.23 mixed-media asset set
The complete runtime artwork library comprises 22 AI-generated painted creature portraits, 66 material-textured original engraved relic illustrations, nine similarly textured encounter illustrations, four textured engraved floor assets, and four regional environment backdrops. The relics retain authored slot silhouettes with original item-specific overrides, material palettes, engraved details and deterministic patina. They are rasterized original designs, not independently painted AI illustrations. The environment backdrops use only four unlettered landscape panels cropped from the original AI-generated environment concept board; low-resolution source panels are intentionally subdued behind the 3D ring. The concept board is retained as source, not displayed as game UI. Original vector fallbacks and 12 synthesized audio files remain bundled. scripts/render-beta-art.py reproduces the additional WebP art with FFmpeg/librsvg and Pillow; the rendered manifest records source hashes, dimensions, rendering method and environment crop coordinates. Total combined manifest: 218 assets, 3,134,083 bytes; 206 visual assets and 12 audio files. No copied third-party art. Final aesthetic acceptance is distinct from asset coverage.

Rules 19 arsenal: 45 additional original equipment SVG compositions using individually keyed engraving/tint and shared slot geometry, textured WebP renditions and exact source hashes. 308 bundled files, 3,821,022 bytes total. Not independently painted relic illustrations. All image assets decode in desktop and mobile Chromium; offline image coverage also verified.
