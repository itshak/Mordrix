## 1. Workspace and contracts
- [ ] 1.1 Initialize workspace, pinned deps/lockfile and runnable Vite shell with scripts.
- [ ] 1.2 Define state/commands/events/forecasts, PRNG, serialization, content schema and phase order.
- [ ] 1.3 Test deterministic replay, topology and illegal actions.

## 2. Gameplay
- [ ] 2.1 Implement adjacent selection, traversal, removal and wrap.
- [ ] 2.2 Implement combat, armor, speed, evasion, healing and forecasts.
- [ ] 2.3 Implement poison, shields, explosions and stable chained effects.
- [ ] 2.4 Implement equipment offers, replace/decline, derived stats.
- [ ] 2.5 Implement seeded room generation, progression, boss and terminal summaries.

## 3. Original content
- [ ] 3.1 Six creature archetypes incl. boss, twelve items in four slots, supplies, hazards, exits.
- [ ] 3.2 Original card art, motifs and audio, record provenance.
- [ ] 3.3 Seeded simulations, balance metrics, reachability and representative seeds.

## 4. Three.js experience
- [ ] 4.1 Build real R3F ring, card geometry, camera, depth, lighting and rotation.
- [ ] 4.2 Render combat/forecast feedback, animations and reduced motion.
- [ ] 4.3 Accessible DOM HUD, keyboard, focus, announcements, pointer/touch parity.
- [ ] 4.4 Portrait/landscape, scaling, contrast, touch targets and WebGL fallback.

## 5. Lifecycle
- [ ] 5.1 New game/seed, resume, terminal summary, restart/settings.
- [ ] 5.2 Versioned saves, validation, recovery, replay.
- [ ] 5.3 Installable PWA and offline caching; verify offline reload.

## 6. Verification
- [ ] 6.1 Unit/property tests for all invariants and failure paths.
- [ ] 6.2 Browser acceptance in Chromium/Firefox/WebKit and mobile viewport, keyboard/touch/zoom/offline/reduced motion.
- [ ] 6.3 Build required GitHub Actions correctness matrix (Linux/macOS/Windows), static checks, coverage, build and browser matrix (Chromium/Firefox/WebKit, mobile profiles, offline/accessibility).
- [ ] 6.4 Implement reproducible headless microbenchmarks and seeded end-to-end simulations, with fixed corpus, warmup, repeated samples, p50/p95 and throughput.
- [ ] 6.5 Implement browser performance harness for production bundle size, startup, interaction/rotation frame timing and repeated-run resource retention; export JSON with platform/browser/seed/commit metadata.
- [ ] 6.6 Run benchmark suite in GitHub Actions for every PR and main push; add paired baseline/candidate comparison, documented noise tolerances, baseline bootstrap policy and regression gates.
- [ ] 6.7 Publish CI artifacts (coverage, benchmark data, comparison summaries, failure traces), configure scheduled full stress suites and verify real hosted runs; do not merge/archive before required evidence passes.
- [ ] 6.8 Measure representative real-device GPU performance/resource disposal and resolve blockers; record gaps separately from hosted CI.
- [ ] 6.9 Playtest complete runs, record real device and VoiceOver/NVDA/JAWS evidence or gaps.
- [ ] 6.10 Final verification, confirm all mandatory GitHub CI checks and benchmark reports, update status/roadmap/provenance; archive only when accepted.
