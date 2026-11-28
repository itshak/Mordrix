## Context
Foundation only. See ADR 0001/0002 and docs/game/GAME-DESIGN.md.

## Goals / Non-Goals
Goals: complete reproducible run, spatial decisions, polished responsive 3D, accessible inputs and original content. Non-goals: full game, exact proprietary content, backend or native packaging.

## Decisions
1. npm workspaces: apps/web, packages/engine, content and presentation. Vite + TS + React + Three.js/R3F. Select compatible pinned dependencies and licenses; scripts dev/typecheck/lint/test/build/test:e2e/simulate.
2. Pure transition(state, command) returns typed state/events; explicit seeded PRNG. Stable encounter IDs. Invalid commands do not mutate or consume RNG. Forecast is non-mutating.
3. Resolution: validate, move/action, first strike/response, status ticks, explosion/death cleanup, terminal/exit evaluation. Stable ordering, finite event queue, ties favor player; document edge cases. Circular ordered IDs and player gap; preserve topology on removal and wrap.
4. Original registry: six creature archetypes including boss, twelve items in four slots, healing, hazards, exits; three regular rooms and boss. Seeded generation with reachable progression; simulate viability.
5. R3F card meshes, circular layout, perspective camera, light/depth, interpolated rotations. DOM HUD and raycast dispatch identical commands. No gameplay logic in rendering. Prevent duplicate turns; support reduced motion and WebGL fallback.
6. Arrows, Enter/Space, Escape, live announcements, focus restoration, scalable high-contrast text, 44px touch targets, portrait/landscape, forecast before commitment.
7. Versioned save at resolved action boundaries; seed/content/schema versions and command log; validate recovery. PWA cached app/content; offline after initial load.
8. Tests: engine/property, seeded simulation, Chromium/Firefox/WebKit, narrow screens and keyboard/touch. Measure targets in QUALITY.md; record device/AT coverage.

## Risks / Trade-offs
WebGL readability and device variance: scalable DOM HUD, adaptive quality and fallback. Unfair generation: seed fixtures and simulation. Art scope: original stylized assets, provenance. Manual device coverage may require owner involvement; no claims without evidence.

## Migration Plan
No previous users. Add workspace, engine, content, renderer, saves and CI incrementally; schema v1. Revert commits if necessary. Archive only after verified acceptance.
