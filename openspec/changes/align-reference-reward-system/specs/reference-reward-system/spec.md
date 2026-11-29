## ADDED Requirements

### Requirement: Versioned reward sessions
The engine SHALL validate immutable session, revision and offer identities and apply economic operations atomically.
#### Scenario: Reopen paid treasure after reload
- **WHEN** a paid treasure is opened and saved before selecting an offer
- **THEN** restore reproduces its offers, cost history and balance exactly, and reopening charges nothing.
#### Scenario: Reject stale or unaffordable purchase
- **WHEN** a command uses an old revision, consumed offer, wrong session or insufficient souls
- **THEN** no state, RNG, turn, journal or resource change occurs.
#### Scenario: Reroll and inspection
- **WHEN** a valid reroll is committed
- **THEN** debit its profile-defined escalating cost exactly once and generate a new revision deterministically; inspecting does not roll or debit.

### Requirement: Equipment and build identity
The content registry SHALL define at least 50 original items across 15 slots, four rarity tiers and four build roles.
#### Scenario: Replace an occupied slot
- **WHEN** a legal offer is chosen
- **THEN** replace exactly that slot atomically and apply the previewed stat/effect changes, with no duplicate effects or stale bonuses.

### Requirement: Independent economy profiles
The engine SHALL separate enemy soul yields from HP and kill credit and retain a short-demo economy distinct from an experimental 16-depth ledger.
#### Scenario: Reference pricing calibration
- **WHEN** the candidate full-depth prices are evaluated
- **THEN** report affordability, reward usage, balance and build diversity over distributed seeds before changing default demo pricing.

### Requirement: Explicit stat and active-item choices
The engine SHALL preview permanent stat deltas and enforce declared active-item target, charge and consumption rules.
#### Scenario: Cancel or invalidate target
- **WHEN** a target selection is cancelled or invalid
- **THEN** no action, resource, charge or RNG is consumed.
#### Scenario: Recharge on qualifying attack
- **WHEN** a spellbook is cooling down
- **THEN** only declared qualifying committed events recharge it; unrelated passes and inspection do not.
#### Scenario: Stat sacrifice
- **WHEN** a compromise or specialist offer is selected
- **THEN** all displayed positive and negative deltas apply once atomically.

### Requirement: Accessible reward interaction
The UI SHALL present offers, replacement, costs, rarity, sacrifices and active targets through both visual and semantic controls.
#### Scenario: Rapid input and reload
- **WHEN** a user double-clicks a choice or restores a run mid-session
- **THEN** selection cannot purchase twice, focus remains valid and the authoritative state is restored.
#### Scenario: Viewport and input parity
- **WHEN** the user interacts by keyboard, mouse or touch at supported sizes with reduced motion
- **THEN** choices, costs and target controls remain readable, reachable and equivalent.

### Requirement: Hosted validation
The project SHALL run deterministic fixtures, economy simulations, replay checks, accessibility tests, complete browser/OS correctness matrix on GitHub Actions; performance acceptance is deferred until the original asset-backed demo.
#### Scenario: Release gate
- **WHEN** any mandatory verification remains unpassed
- **THEN** the reward milestone is not merged, archived or deployed as accepted.
