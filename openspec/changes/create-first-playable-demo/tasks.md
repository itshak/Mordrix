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
- [ ] 6.3 Extend public CI to npm ci, lint, typecheck, tests, build, E2E and strict OpenSpec.
- [ ] 6.4 Measure performance against documented targets and resource disposal; resolve blockers.
- [ ] 6.5 Playtest complete runs, record real device and VoiceOver/NVDA/JAWS evidence or gaps.
- [ ] 6.6 Final verification, update status/roadmap/provenance; archive only when accepted.
