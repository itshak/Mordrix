# Mordrix beta — owner acceptance checklist

Target: Rules 30, the current default. Use the exact deployed candidate identified in the release report. Verify version and seed in the settings or run summary. Record device, OS/browser, viewport, seed, difficulty, rule version and reproduction steps for each issue. Automated replay and software-GPU testing do not replace subjective play or physical-device accessibility.

## Quick visual and input pass (desktop and phone)
- [ ] Fresh game: opening weapon offers are understandable without reading long descriptions; reward inspection does not equip the item.
- [ ] Rotate the ring both ways. Select neighboring cards by clicking/tapping their artwork. Arrows do not overlap the active card or cause accidental actions.
- [ ] Fight a regular creature, collect a potion, and equip a relic. Confirm distinct animation and sound; floating numbers are readable and remain visible long enough.
- [ ] Inspect an item and a monster. Confirm the critical information fits the viewport, close returns focus appropriately, and no unexpected turn is committed.
- [ ] Enter a safe optional room and a combat trial. Confirm their atmosphere and route reward/risk are distinguishable.
- [ ] Repeat with reduced motion, large text and flat mode. Verify no clipping or blocked controls; test keyboard focus and actual screen-reader speech.
- [ ] Toggle sound effects and ambience separately, check volumes, and verify mute is immediate.

## Campaign acceptance
- [ ] Complete at least one Normal run, including optional rooms and a finale. Record whether tactical decisions, relic synergies and resource scarcity feel meaningful.
- [ ] Try Story as a new player. Note where the difficulty first becomes frustrating or mechanics are unclear.
- [ ] Try Harsh after becoming familiar with the game. Note whether losses feel attributable to decisions rather than unknowable threats.
- [ ] Test ranged attacks, approaching explosives, pursuit, periodic shields, poison, freeze and spell/scroll targeting.
- [ ] Verify the Dawn and Dusk ending experiences where reached. On death, verify the ceremony, actual killer, statistics and retry seed.
- [ ] Confirm a pending reward and a mid-run save survive reload, and that a historical profile remains selectable.
- [ ] Once offline setup completes, disconnect the network, reload, and take a real action; then re-enable connectivity and check progress remains intact.

## Record defects
For each defect, include: severity (blocker/major/minor), rules version, seed, device/browser, current room/turn, expected and observed behavior, and screenshot or short recording if useful. Do not include private credentials or unrelated browser data.

## Production gate
- [ ] Exact candidate hosted engine, browser, visual, stress and spec checks pass or a specific exception is explicitly approved.
- [ ] Production deployment is confirmed by the actual serving URL and build/commit identity.
- [ ] Owner accepts human gameplay, audio, visual quality, physical-device responsiveness and assistive-technology results.
- [ ] Record known limitations and defer unsupported claims of reference parity or physical frame rates.
