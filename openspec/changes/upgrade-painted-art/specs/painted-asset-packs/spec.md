## ADDED Requirements
### Requirement: Verified painted pack
Each imported artwork SHALL have a known registry identity, local path, SHA-256, byte size, dimensions and original source provenance.
#### Scenario: Invalid pack
- **WHEN** an archive contains an unknown identity, unverified bytes or path traversal
- **THEN** the importer refuses it before changing any project file.
### Requirement: Progressive asset selection
The current campaign SHALL use installed painted artwork while preserving original vector art as fallback.
#### Scenario: Missing painted asset
- **WHEN** no installed painted asset exists or loading fails
- **THEN** the equivalent vector art remains visible and the card remains usable.
