## 1. Foundation
- [x] Review reference combat spec and version boundary.
- [x] Implement deterministic autonomous phase, behavior metadata, typed events and forecasts.
- [x] Add pursuit, countdown bomb, ranged, blocker, fleeing behavior and original content.
- [x] Extend to at least 20 archetypes including stance, split, teleport, summoning, neutral, multi-hit.
## 2. Presentation
- [x] Show next intent and countdown on visual and semantic controls; expose blocked movement.
- [ ] Verify visual raycasts, keyboard/touch, freeze and reduced motion. (Desktop/mobile Chromium real-mesh summon/reposition and prior intent tests pass; full hosted input matrix remains.)
## 3. Verification
- [x] Run unit, replay, randomized legal actions and 200/2,000 distributed seeds per policy. (55 groups, 60 bounded randomized v12 runs, 4,000 v12 stress replays; earlier v11 4,000 replays retained.)
- [ ] Complete hosted correctness matrix and verify deployment. Performance deferred.
