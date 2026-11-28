## ADDED Requirements

### Requirement: Versioned saves
App SHALL persist resolved state, schema/content version, seed and command log, validate resume and offer explicit recovery.

#### Scenario: Resume
- **GIVEN** valid save
- **WHEN** reload
- **THEN** restore identical state and actions

#### Scenario: Corruption
- **GIVEN** invalid/incompatible save
- **WHEN** resume
- **THEN** report error and offer restart without silent overwrite

### Requirement: Offline gameplay
Demo SHALL be installable and work without backend/account after successful caching.

#### Scenario: Offline
- **GIVEN** app cached
- **WHEN** remove network and reopen
- **THEN** start or resume and play locally
