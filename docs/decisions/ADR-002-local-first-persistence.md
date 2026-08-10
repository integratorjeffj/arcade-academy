# ADR-002: Local-first persistence behind a repository interface

## Status

Accepted

## Context

v0.1 has no backend, no accounts, and no API keys, by non-negotiable constraint. Progress still needs to survive a closed tab and a returning player.

## Decision

Define `PlayerRepository` as an interface (`load`, `save`, `clear`) in `src/persistence/`. Ship `LocalStoragePlayerRepository` as the only implementation the app actually uses, plus `InMemoryPlayerRepository` for tests. Every stored payload carries a `schemaVersion` and passes through a migration hook before zod validation.

## Reasoning

- Nothing calling `PlayerRepository` (the app-layer orchestration, the screens) needs to know or care that storage happens to be `localStorage`. That's exactly the seam a future enterprise backend would slot into.
- Versioning and a migration hook from day one means a future schema change has a defined upgrade path instead of quietly corrupting existing players' progress or requiring a breaking reset.
- Every storage access is wrapped in try/catch and degrades to in-memory-only operation rather than crashing, since `localStorage` can be unavailable (private browsing, storage quota, browser settings) for reasons outside the app's control.

## Consequences

- Progress is per-browser, not per-person. A player switching devices or clearing site data starts over; there is an explicit "export progress as JSON" escape hatch in Settings for a player who wants to keep a copy.
- Adding a real backend later is a new class implementing the same interface, not a rewrite of any screen or engine code.
