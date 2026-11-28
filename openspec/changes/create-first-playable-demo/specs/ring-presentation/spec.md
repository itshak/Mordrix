## ADDED Requirements

### Requirement: Interactive 3D ring
Primary graphical view SHALL render actual Three.js card meshes in a circular scene with depth, camera, stable IDs and animated rotation. Renderer SHALL NOT decide outcomes.

#### Scenario: Movement
- **GIVEN** rendered ring and legal movement
- **WHEN** resolve action
- **THEN** ring rotates to new gap and HUD matches

#### Scenario: Reduced motion
- **GIVEN** setting enabled
- **WHEN** resolve turn
- **THEN** reach identical state without prolonged animation

### Requirement: Accessible equivalent inputs
App SHALL provide semantic DOM controls, visible focus, arrow/Enter/Space/Escape, focus restoration and live turn announcements. Pointer/touch SHALL dispatch same commands. No essential information solely via color, hover, audio or canvas.

#### Scenario: Keyboard
- **GIVEN** active run
- **WHEN** select and activate neighbor using keyboard
- **THEN** same command resolves with focus and announcement

#### Scenario: Narrow screen
- **GIVEN** 360px portrait viewport
- **WHEN** view card and forecast
- **THEN** core controls and stats readable without horizontal scroll

#### Scenario: Fallback
- **GIVEN** WebGL unavailable
- **WHEN** load app
- **THEN** clear status and playable semantic DOM alternative
