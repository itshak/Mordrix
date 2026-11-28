# Contributing
Read AGENTS.md. Use Node.js 24 LTS and OpenSpec 1.13.0 (npm install -g @fission-ai/openspec@1.13.0). Run openspec validate --all --strict. The initial scaffold contains plans rather than executable gameplay; the demo change introduces npm workspaces, lockfile and build/test commands. Add regression tests for every rule and verify keyboard/touch parity for UI. Document external asset licenses before adding them.

## Rights and contributions
The repository is publicly visible for development, not open source. No project license is granted. Do not assume permission to reuse, redistribute or commercialize original project content. External code contributions require explicit owner authorization and a documented rights arrangement before acceptance. Third-party licenses remain applicable.

## CI
Every automated test and benchmark must be reproducible in GitHub Actions, with evidence attached to the relevant commit/PR. See docs/engineering/CI-BENCHMARKS.md. Do not merge or archive a change on local checks alone.
