# Browser demo
From repository root: Node 24, `npm ci`, `npm run dev` (open the displayed localhost URL). Production: `npm run build && npm run preview`.
Choose adjacent cards, inspect their forecast, then activate the action. Pass enemies to move around the ring, equip or decline items, heal when needed, and descend through three rooms to defeat the Hollow Crown. Seed 0 has a verified winning scripted path. Arrow keys select neighbors, Tab navigates, Enter/Space activates, Escape returns selection; optional large text, reduced motion, sound and DOM-only mode. Save automatically after actions; reload resumes. Offline mode requires one successful production load.


V0.2: hover any 3D card for inspection; click an adjacent card to attack, equip, collect or descend. Right-click an adjacent card or click the arena arrows to pass. All actions also have semantic DOM equivalents. React Spring supplies circular motion and hover animations.

V0.3: the default visual mode places the two active cards directly in front of the player, with a receding arc and bottom inventory. Open detailed controls or disable 3D for semantic alternatives.

V0.4: visual mode fills the browser without page scrolling; the Fullscreen button hides browser chrome on supported browsers. Settings contains seed, new run, sound, motion, text size and Disable 3D. Detailed action controls open as an in-game overlay.
