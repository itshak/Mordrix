# Screenshot-led visual review

## Repeatable review workflow

Run `npm run build`, then `npm run test:visual` and `npm run visual:gallery`.
The dedicated GitHub Actions visual-review job runs the same Playwright gallery
on Chromium and publishes the PNG captures, per-scene JSON geometry/replay
reports, HTML review index and any failure traces as **mordrix-visual-review**
(retained for 30 days). Open the downloaded visual/index.html for review.
The screenshot checks use real deterministic saved journals, wait for artwork
and environment readiness, and assert that review-only interaction never
changes the saved state. Screenshots are stabilized after finite entrance motion;
these are not pixel-snapshot golden tests or physical-device certification.

| Profile | Size | Coverage |
| --- | --- | --- |
| Desktop | 1440 × 900 | All nine scenes |
| Phone | 412 × 839 | All nine scenes |
| Compact | 360 × 640 | Opening ring, legendary merchant, victory |

## v0.62 review findings

Actual before and after captures were visually reviewed, not merely generated.

| Screen | Critique | Applied refinement |
| --- | --- | --- |
| Merchant desktop | Uneven heights, dark disabled artwork, weak slot icons, ghosting of game underneath | Equal comparison cards, emphasized slot medallions, opaque backdrop, explicit affordability and per-item rarity |
| Phone merchant | Uneven cards and excessive unused space | Larger item art, aligned cards and compact discard action |
| Compact merchant | Inventory extended beyond fold by 57 px | Reduced stage/footer spacing and art height; explicit inventory viewport gate |
| Opening ring | Compact toolbar and cramped mobile stat row, abrupt ground horizon, arrows covering side cards | Short visible controls with unchanged accessible name; two mobile stat rows, concise Crit label; wider desktop arrow separation; radial ground fade |
| Dawn and Dusk | Block-and-diamond finale decorations appeared primitive | Two instanced carved pillar/crown batches, muted floor color and seamless background transition |
| Inspection | Dense forecast prose | Larger portrait, structured outcome emblems and exact text forecast |
| Victory and defeat | Generic reporting-table feel | Illustrated ending banner, larger rarity-framed build portraits and prioritized final equipment; defeat portrait reflects journal-identified cause where known |

The gallery has passed two complete 21-case runs; the final compact layout
and defeat portrait adjustments passed four additional targeted screenshot
cases. The 22-case browser regression run passed, including actual offline
reload, renderer idle/draw-call gates, both finales, reward, summary and audio.
Existing historical save behavior and gameplay rules are unchanged.

Remaining aesthetic issues: mobile ring can still use available vertical space
more effectively; small rear cards are partly occluded by design, and the
finale backdrops are still regional paintings with palette/geometry changes.
Dedicated original finale paintings and physical-device visual/audio acceptance
are outstanding. The gallery cannot substitute for human aesthetic review.

## v0.63 visual-first review
Inspected new desktop and phone screenshots: replaced routine stat/status/location text with emblems; fixed inherited mobile labels and vertical status stacking; aligned large art and icon effect recipes with direct per-relic inspection; summary build now art-led with stat badges and collapsed detail. Added rarity pips, explicit lock/shortfall and expandable exact combat forecast. All current relic effects have explicit recipe coverage, with authoritative text available on demand. Two complete 21-scene gallery runs passed, followed by five final merchant/inspection screenshot checks. Existing screenshot gallery cannot measure player comprehension, so human acceptance is still required.
