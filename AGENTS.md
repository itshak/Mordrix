# Mordrix project constitution
- All artifacts and code comments in English. Use OpenSpec spec-driven workflow for substantive changes: propose, review, apply, verify, archive.
- Read docs/STATUS.md, architecture, and the relevant proposal/design/tasks/specs before implementation. Do not archive incomplete work. Prefix commits with [change-id].
- A genuine Three.js circular dungeon is central; not a flat card grid. Game rules are authoritative in a deterministic pure TypeScript engine; renderer and input adapters do not decide outcomes.
- Accessible semantic DOM controls independent of WebGL; keyboard and touch parity, readable text, focus, announcements, high contrast, reduced motion. Design for low vision from day one.
- Local-first web/PWA, no account/backend for demo. Defer native packaging.
- Original art, audio, text and content; never copy proprietary source or extracted assets. Record licenses/provenance. No proprietary fixtures in CI.
- Pin dependencies, commit lockfiles, minimize complexity. Public repo uses GitHub Actions; run strict OpenSpec validation and all applicable checks, record evidence and limitations.
- Update docs/STATUS.md after milestones. No unsupported claims of performance, accessibility or completion.
