# ADR 0001: Authoritative engine separate from rendering
Accepted direction. Pure deterministic TS state/commands/events; content registry separate; R3F renderer and semantic DOM control surface consume the same state. Reject rules in components or animation callbacks because they compromise reproducibility and input parity. Tradeoff: explicit mapping contracts.
