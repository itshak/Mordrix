# Painted artwork packs
Original AI-generated game images can be supplied as ZIP packs with a versioned manifest and source PNG atlases. The runtime images are 384×384 WebP, indexed by the existing registry identities. The original vectors remain available on failure.

From a checkout, with Python 3.10+ and Pillow installed:
```sh
python3 scripts/import-painted-assets.py /path/to/pack.zip --dry-run
python3 scripts/import-painted-assets.py /path/to/pack.zip
npm run assets:generate
npm run lint
npm test
npm run build
```
Do not manually change generated painted-index.ts or the bundled asset manifest. The importer verifies all source and image checksums, actual decoded sizes, registry IDs, crop bounds and rejects conflicting assets and traversal. Validate the full browser suite after adding art, and retain original source files in assets/painted-source (not served to clients). Keep alpha save profiles unchanged. The expanded artwork budget is 6 MB including vector fallbacks and audio; it is not a claim of completed painted artwork.
