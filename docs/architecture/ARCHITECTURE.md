# Architecture
## Stack
TypeScript, npm workspaces, Vite, React, Three.js via React Three Fiber (Drei where useful). Semantic DOM HUD and input alongside canvas; CSS/R3F interpolation before adding extra animation libraries. Vitest and Playwright; PWA cache and versioned local save. Native Capacitor deferred. Pin compatible versions during M1.
## Boundaries
- apps/web: shell, DOM HUD, input, 3D renderer, persistence/PWA.
- packages/engine: pure model, commands, queries, seeded PRNG, rules, generation, serialization; no DOM, React, Three, IO, timers or ambient randomness.
- packages/content: validated typed original content.
- packages/presentation: view-models, tokens and animation event contracts, not authoritative rules.
- assets: original/licensed artwork and audio.
- tests/e2e and tests/fixtures: browser acceptance, generated replay fixtures.
- scripts: validation, simulation, performance tools.
## Data flow
Input -> validate command -> deterministic transition -> next state + ordered events -> derived view-model -> render and save. Invalid commands never consume randomness or advance turns. Stable encounter IDs and logical angles drive rotation, raycast and accessible controls. Duplicate inputs rejected; animations are cancellable and cannot change rules. Run saves include seed, schema/content versions, resolved snapshot and command log. Invalid saves have explicit recovery.
## Rendering
Perspective camera, card meshes, light and depth; state drives circular geometry. Focus/zoom are presentation only. Avoid per-frame React state churn, reuse geometry/materials, dispose resources, cap pixel ratio and adapt effects. WebGL failure leaves usable semantic DOM alternative. No backend in demo.

CI architecture: every package exposes repeatable test/benchmark commands. Engine benchmarks run headless without rendering; browser benchmarks exercise production builds and realistic seeded interactions. GitHub-hosted CI produces versioned JSON results and reports for both. Never rely on production telemetry for demo benchmarks.
