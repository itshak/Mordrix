# Mordrix
**Death comes full circle.**

An original dark-fantasy circular card dungeon roguelike for desktop and mobile browsers. Fight or evade creatures, gather equipment, and descend through a living ring of encounters. Inspired by Ring of Pain's spatial tactics, with independent content and visual identity.

Status: integrated asset-backed alpha candidate (v0.22), pending consolidated verification. Run with Node 24: `npm ci && npm run dev`. The root route launches the 16-depth campaign; `?rules=6` opens the original four-room demo. Rule profiles 6–16 retain independent saves. See [release candidate](openspec/changes/finish-playable-campaign/proposal.md).

[Documentation index](docs/README.md) · [Roadmap](docs/ROADMAP.md) · [Contributing](CONTRIBUTING.md)

## Repository visibility and rights
Public during development; this does not grant an open-source license. No project license is provided. Original project rights are reserved; third-party components remain governed by their own terms. The owner may make the repository private later.

## Quality gates
All automated testing and benchmarking must run in GitHub Actions during public development. See [CI and benchmarking policy](docs/engineering/CI-BENCHMARKS.md). Local checks are supplementary, not substitutes for CI evidence.
