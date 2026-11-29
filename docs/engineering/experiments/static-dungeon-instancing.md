# Static dungeon instancing experiment
Baseline be3226e (M1 candidate). No gameplay, camera, lighting, card geometry, save or content rule changes. Batch identical static stone, tick, column and cap meshes with original geometry and world transforms; memoize dungeon scene for unchanged room. Debug draw-call reporting is query-opt-in. This is an experiment, not an accepted release.

Supplementary same-host Chromium/SwiftShader observations, five identical samples each, seed 42, DPR 1:
- 1280x720: 100 -> 40 draw calls; 2011 -> 2011 triangles.
- 390x844: 86 -> 40 draw calls; 1667 -> 2011 triangles (batch-level frustum culling).
- Actual mesh raycast and viewport/foreground clearance tests passed locally; build and typecheck passed.
- Reduced draw calls are not a measured FPS or latency improvement. Verify visual composition, context lifecycle, mobile and native browser performance in hosted CI before integration. Existing timing thresholds stay unchanged. Added Chromium draw-call budget check and JSON artifact.
- Original M1 workflow 46211187291 reported first-attempt timing failures: mobile interaction 445 -> 1864 ms, Linux WebKit startup 540 -> 697 ms, macOS WebKit interaction 546 -> 798 ms. Other browser comparisons passed; rerun same commit per policy. Do not conflate this experiment with confirmation or erase initial failures.

## Follow-up: on-demand rendering
Separate experiment based on 3f720d3. The pinned React Spring Three integration requests R3F invalidation while animating; set the Canvas to demand mode and explicitly invalidate after camera projection changes. Diagnostic frame counting is opt-in. Require zero rendered frames during a settled 1.1-second idle interval, a strictly increasing frame count on a committed equip, and subsequent return to idle. Preserve pointer raycasts and the static draw-call budget.

Supplementary local Chromium desktop/mobile: all six targeted tests pass (draw-call budget, idle/wake/settle and actual 3D raycasts on each profile), build and typecheck pass. The idle condition measures rendered WebGL frames, not display refresh or device power. Hosted comparison and visual checks remain mandatory. Do not infer native Windows performance or claim that original timing failures are fixed.
