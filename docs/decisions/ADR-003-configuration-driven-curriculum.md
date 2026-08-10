# ADR-003: Configuration-driven curriculum, engine and content separation

## Status

Accepted

## Context

The product needs to serve curriculum for multiple AI providers (General AI, ChatGPT today; Claude and Gemini as future packs) without duplicating or forking the scoring, mastery, or progression logic per provider.

## Decision

`src/engine/` contains only provider-agnostic logic and never imports from `src/content/`. Every provider's curriculum, challenges, and boss challenges live in `src/content/{providerId}/` as typed data validated against the shared zod schemas in `src/domain/`, registered with `src/content/registry.ts` at import time.

## Reasoning

- The engine doesn't know what a "prompt" or a "claim" means semantically; it only knows the shapes defined in `src/domain/` (a `PromptToken` has a `correctSlot`, a `Claim` has `correctCategories`). Any content pack that produces those shapes is playable, regardless of which AI product it's about.
- This is enforced, not just conventional: `src/content/chatgpt/index.test.ts` asserts the ChatGPT pack has a different level count, different skill IDs (no collisions with General AI), and a working `chatgpt-explorer` badge, all through the same unmodified engine and registry code used by General AI.
- Content authors (see `docs/CONTENT-GUIDE.md`) never need to open `src/engine/`. That boundary is what keeps curriculum iteration cheap.

## Consequences

- Every new provider pack repeats some boilerplate (a `Provider` record, a `Course`, coaching text) rather than inheriting from a shared curriculum. Acceptable, since curricula are supposed to differ in terminology and scenario even when the underlying skill is similar.
- A genuinely new _kind_ of game mechanic (not just new content) still requires an engine change; this ADR only guarantees content-only changes stay content-only.
