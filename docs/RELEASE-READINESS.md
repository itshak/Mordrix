# Mordrix release readiness — v0.47 candidate
This is a candidate, not v1.0 or a claim of exact Ring of Pain conformance.

## Implemented and locally verified
- Default rules 19: 16-depth campaign, 25 side-dungeon templates, both endings, 7-floor daily, 111 relics and 33 distinct creature breeds. Preserve historical replay profiles.
- 175 original paintings: 111 relics, 22 base creatures, 33 breeds, nine primary encounter families. All 25 side routes and special interaction types have semantic visual cues with readable inspection. Individual special-route paintings still share families; four existing painted/concept-crop regional backdrops and textured floors retained.
- 142 compacted vector fallbacks rasterized pixel-identically using FFmpeg/librsvg. Nine obsolete textured encounter images retired. 5,976,698 runtime asset bytes, unchanged 6,000,000-byte gate.
- Versioned offline cache with bounded precache batches, cache-first immutable art/hashed bundles, network-first navigation and old Mordrix cache cleanup. Offline assets and locally synthesized audio work after actual server shutdown.
- Terser production minification replaces esbuild minification; combined compressed JS/CSS 387,755 bytes locally, vs 398,867 bytes from previous hosted candidate and 362,035 from hosted reference. 10% comparison ceiling unchanged (398,238.5 bytes for that reference).
- Turn-change demand-render invalidation; current-rule production browser benchmark added as new baseline, not a claimed speedup.
- 109 local unit tests, nine Python importer tests, 26 targeted desktop/mobile browser checks on the candidate before final turn-invalidation change, 14 strict OpenSpec validations and production build.
- Permanent default-rule release study: 240 local runs, 59,669 actions, 2,040 matching sampled bounded forecasts, no stalls or replay/summary-currency mismatches. Both endings reached; normal main 21/40 wins per ending, normal detours 17/40 each, harsh detours 4/40, daily 24/40. These are automated-policy outcomes, not human win rates. Extended 1,800-run release study added to hosted stress matrix.

## Mandatory open acceptance
- Exact final commit hosted matrix and comparable-base performance results. Prior v0.46 six browser comparison failures traced to gzip size, and Windows asset-backed performance collection failed waiting for rendered turn. Candidate fixes target those causes; no timing regression thresholds relaxed. Functional readiness wait now 30 seconds, actual measured latency retained. Historical and new baseline workloads both retained.
- Actual human complete-run playtest and representative physical device/assistive-technology acceptance. Software rendering cannot certify physical hardware.
- Reference mechanics black-box traces for undocumented formulas, status/priority ordering, generation weights, boss exceptions and scoring/time bonus (see reference PARITY-AUDIT.md). Do not call exact parity established.
- Individual special-interaction/path art and final environmental/animation polish. Primary families are painted and special cues work, but generated mockup posters are not real game screenshots/assets.
- Deployment verification on exact candidate commit; merge/archive only after mandatory gates or explicit owner-approved exceptions.

Default-rules Chromium production benchmark completed locally with five measured repetitions after correcting the test's collapsed-list selector; the earlier invocation was stopped because it could not reach the hidden list. This is a new software-rendered baseline, not a hardware-performance claim. Dependency audit reported zero vulnerabilities.

## v0.48 follow-up
v0.47 exact hosted suite passed 16/16. v0.48 changes default to rules 20 and adds tactical behaviors and motion choreography, with independent historical save keys. 114 unit and 16 targeted browser tests passed. Initial 240-run rules-20 study completed, but harsh policy won 0/40; do not certify harsh balance. Full hosted performance, full-motion 3D effects lifecycle acceptance and individual special artwork remain open; human gameplay and physical-device/screen-reader review deferred at owner's instruction. See refine-tactical-enemy-ecology OpenSpec.

## v0.49 follow-up
Tactical telegraph consistency, exact preview reuse, mobile HUD geometry, and transient explosion lifecycle now locally verified. 116 unit tests; 20 targeted browser checks plus two layout checks and a mobile layout recheck. All 1,800 previous hosted stress runs terminated, with 13,020 bounded forecasts across 376,618 actions; harsh 8/300 policy victories. Previous v0.48 hosted Windows simulation and Linux mobile interaction confirmed timing regressions, two macOS jobs canceled. Current performance acceptance pending; thresholds unchanged. No rules 20 replay changes. Human/device/screen-reader evaluation remains deferred to owner.

## v0.50 follow-up
v0.49 full hosted matrix passed 16/16, clearing its previously reported comparison failures. v0.50 adds bounded particle choreography, static regional floor accents and seven new synthesized tactical cues; all twelve original PCM hashes preserved, no asset payload increase. 118 unit tests and strict OpenSpec/build/ledger checks passed. Current hosted performance acceptance and physical-device/aesthetic review remain open. No change to rules 20 balance or journal semantics.
All 12 targeted desktop/mobile Chromium checks passed on v0.50, including actual offline reload, distinct real-action ranged cue, explosion lifecycle and reduced-motion suppression.

## v0.51 follow-up
Nine independent special interaction paintings and registry/fallback pipeline verified. 119 unit tests, ten Python artwork tests, eight targeted desktop/mobile browser checks and 15 OpenSpec validations passed. Original 6 MB core artwork cap preserved; separately bounded 1.5 MB supplemental artwork tier, both fully precached (6.303 MB combined actual). Prior v0.50 Windows hosted startup/frame timing regressions remain open; no performance timing thresholds changed. Current hosted and owner acceptance pending. Independent side-route gate art and harsh-mode tuning remain open.

## v0.52 follow-up
Eight of 25 side-route gate paintings integrated, registry/fallback coverage for all 25. 120 unit, ten Python artwork and eight desktop/mobile targeted browser checks passed. 192 total paintings, 6.624 MB offline artwork within both tier budgets. Previous v0.51 Windows engine comparison failed while hosted matrix still running; current exact-commit performance acceptance pending. 17 route paintings, environmental and difficulty refinements remain open; human review deferred.

## v0.53 follow-up
Nine additional individually painted optional-route gates. 17/25 side paths illustrated; all 25 have exact IDs and safe fallbacks. 201 total paintings, 7.054 MB total offline artwork (core 5.977 MB, supplemental 1.077 MB). Unit/artwork/strict spec/lint/build/ledger checks passed. Windows hosted browser gate currently exposed an invalid demand-rendering test fixture (gear-only initial state); correcting the fixture to use a real enemy attack. Hosted rerun pending; no thresholds weakened.


## v0.54 follow-up
All 25 side-route entrances now have distinct original art. 209 total paintings, 7.420 MB offline artwork, within core and supplemental caps. Prior local expanded Chromium desktop/mobile artwork suite passed 8/8; exact-commit hosted CI pending. Windows stationary-renderer test now selects the seeded legal target by stable card identity; performance thresholds unchanged. Human visual/device acceptance remains outstanding.

## v0.55 follow-up
Rules-20 renderer draw calls reduced from 51 to 43 on desktop/mobile Chromium without changing geometry or relaxing the 45-call ceiling. Four renderer tests and 120 unit tests passed. Prior v0.54 production deployment confirmed ready; hosted Linux legacy simulation comparison failed twice despite correctness passing. Full hosted and owner acceptance remain open.

## v0.56 follow-up
Distinct Dawn/Dusk environmental grading verified in four actual finale browser scenarios. Both standard renderer budget checks still measure 43 calls. 121 unit tests, lint/build passed. Harsh forecast-guard research improved 8/300 to 29/300 policy victories without rules changes; one Normal stall prevents promotion of experimental policy. Human visual acceptance, dedicated finale art, exact hosted gates and difficulty tuning remain open.

## v0.57 follow-up
Oracle phase flourish and explicit marked-position warnings validated against real journal transitions on desktop/mobile Chromium with and without reduced motion. 122 unit tests, six targeted browser checks, unchanged draw budget. Research-only bounded tactical guard eliminates the observed stall on 600 runs (29/300 Harsh and 133/300 Normal wins), without changing game rules. Full hosted CI and owner visual acceptance pending.

## v0.58 follow-up
Distinct two-batch 3D finale architecture verified on desktop/mobile; current ordinary scene remains at 43 calls. Idle-renderer test now requires complete artwork readiness and passes with deliberately delayed background loading (zero idle/DOM-only extra frames unchanged). Prior hosted one-extra-frame failure not proven to have been caused by delayed art; exact hosted acceptance remains pending. No new paintings or changes to gameplay.

## v0.59 follow-up
Distinct bounded combat motion, sweeping strike/recoil, defeat dissolve, room arrival and richer reward choreography. 123 unit tests, 28 distinct desktop/mobile cases passed across split runs (initial 180s timeout after 23 passes; remaining cases completed). Unchanged standard draw/idle budgets and no rule/save changes. Full exact-commit hosted validation and human visual acceptance pending.

## v0.60 follow-up
Ten distinct actor animations on existing card geometry, limited to visible resolved outcomes, bounded concurrent motion and reduced-motion suppression. Reproduced and corrected numerical-noise angle spring causing persistent drawing after a teleport; four repeat cases passed after root-cause fix. Legacy rules-6 optimization preserves all 400 seeded terminal states, with pinned journal digests. Local paired elapsed-time improvement 29.2% simulation / 31.0% branch simulation; full hosted Linux engine performance and macOS startup gates remain open. 126 unit tests, strict OpenSpec 15/15. No new art or game mechanics.

## v0.61 follow-up
Six original regional ambience beds, bounded crossfade/mute and rarity/outcome sound layers; finite rarity discovery decoration with reduced-motion alternative. 127 unit tests and 16 distinct browser cases passed across corrected split runs; prior audio test label timeout corrected without loosening assertions. Existing waveform bytes, save replay and artwork budget preserved. Hosted engines for v0.60 passed across Linux, macOS and Windows; legacy Linux Chromium interaction comparison and native macOS startup performance still require investigation. Human visual/audio acceptance remains outstanding; remote screenshot viewing restricted.

## v0.62 follow-up
Screenshot-led reward, HUD, environment, inspection and ending presentation refinement. Local gallery 21/21 twice, four targeted final cases, 22/22 browser regressions and 127 unit tests passed. CI now captures and publishes real journal screenshots and geometry metadata with HTML index. Fixed stale offline audio-registry assertion. Exact hosted matrix and physical-device aesthetic/audio acceptance remain pending.

## v0.63 follow-up
Visual-first default with detailed labels setting, explicit glyph recipes for current relic effects, independent touch/keyboard relic inspection, compact HUD and card previews, progressive disclosure of summary/forecast details. 128 unit tests, 24 distinct targeted browser cases across corrected runs, two 21-case gallery passes and five final targeted screenshot checks. Prior performance gates remain unchanged; exact hosted matrix and human glyph comprehension/device acceptance pending.


## Rules 30 — beta acceptance checkpoint
The current candidate consolidates the tactical campaign, authored encounters, 450 fresh-seed calibration runs, illustrated reward screens, differentiated endings, responsive animation, deferred renderer, bounded decoded artwork cache and accessibility fixes. Historical rules retain distinct save keys. The game is not certified as exact Ring of Pain parity.

Hosted evidence for f277d38: GitHub Actions run 47113336101 and PR #9 reported 21 successful check runs and one failed Windows Chromium job (Vercel preview status successful separately). Engine jobs on Linux, Windows and macOS, six other browser configurations, visual review, stress studies, bot league and OpenSpec passed. Windows browser correctness passed 107 cases and failed one: the artwork offline reload test timed out awaiting worker readiness. The trace did not capture the exact worker installation error; it does not prove a specific root cause.

This follow-up removes dependency on the window load event for worker registration, reports registration/installation errors, and retries each failed precache asset up to two times while limiting concurrent loads to six. Activation still requires the entire catalogue. The actual server-outage regression injects a transient HTTP 503 for the Oracle illustration and verifies complete artwork/audio availability after recovery. No performance thresholds, gameplay rules, save formats or offline completeness requirements were relaxed.

Production release remains gated on the exact follow-up commit's hosted checks and owner acceptance; see BETA-PLAYTEST.md. Do not treat Linux browser evidence as proof that the Windows incident is resolved.
