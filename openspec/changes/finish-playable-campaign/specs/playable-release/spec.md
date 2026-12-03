## ADDED Requirements
### Requirement: Integrated campaign launch
The default route SHALL launch the latest full campaign and preserve explicit legacy replay routes.
#### Scenario: Earlier save exists
- **WHEN** an earlier rule profile is saved
- **THEN** launching the current campaign does not overwrite it and the player can reopen it.
### Requirement: Accessible presentation
The latest campaign SHALL support persistent presentation settings, help and explicit visual outcome feedback.
#### Scenario: Reduced motion or flat mode
- **WHEN** a player selects accessible presentation
- **THEN** the preference survives reload and authoritative actions remain available.
### Requirement: Comparable performance evidence
The release candidate SHALL collect asset-backed measurements in addition to correctness checks and identify incompatible benchmark baselines.
#### Scenario: New workload
- **WHEN** no equivalent baseline exists
- **THEN** measurements establish an explicitly labeled candidate baseline, not a claimed regression pass.
