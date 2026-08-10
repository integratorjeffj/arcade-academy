# Architecture

AI Arcade Academy is a static, client-only React application. There is no server component in v0.1: every score, unlock, and mastery calculation runs in the player's browser, and progress persists to `localStorage`. This document walks through the layers, in the order data flows through them, and the boundaries that keep them independent.

## Layer map

```
src/
  domain/       Types and zod schemas. No logic, no React, no imports from anywhere else.
  engine/       Pure functions: XP, level, mastery, unlocks, difficulty, badges, rubric, game reducers.
  persistence/  PlayerRepository interface + LocalStorage implementation.
  analytics/    Typed events + in-memory/console sinks.
  content/      Per-provider curriculum, challenges, and boss challenges.
  app/          Orchestration: turns a game's raw result into profile updates.
  components/   Shared UI: design system primitives, Shell.
  screens/      The 8 top-level screens.
  games/        Per-game React renderers (Prompt Stack, Context Crossing, Hallucination Defender, Boss).
  audio/        Web Audio API tone generation.
  App.tsx       The state machine and screen router.
```

Each layer only imports from layers above it in this list. `engine/` never imports from `content/`; `content/` never imports from `screens/`. That ordering is what makes the provider-isolation guarantee in `docs/CONTENT-GUIDE.md` possible: content is a leaf, not a hub.

## The React and game-loop boundary

Per ADR-001, there is no physics or scene-graph library underneath the three games. Each game is a pure reducer living in `src/engine/games/`:

```ts
type GameReducer<S, A> = (state: S, action: A) => S
```

The reducer never touches the DOM, never calls `Date.now()` internally except through an injected value, and is fully unit-testable without rendering anything. A shared hook, `useGameLoop` (`src/games/useGameLoop.ts`), wraps `requestAnimationFrame` and dispatches a `TICK` action with the real elapsed time each frame. The per-game React component (`src/games/promptStack/PromptStackGame.tsx` and its two siblings) owns a `useReducer` instance, renders the current state as DOM and CSS, and translates clicks into actions.

Untimed accessibility mode is implemented at exactly one point: `useGameLoop` is told to pause, so `TICK` is never dispatched. Every timing-dependent path in a reducer (Hallucination Defender's auto-accept-on-timeout is the only one) simply never fires. No parallel "untimed" code path exists to fall out of sync with the timed one.

## Content architecture

A `ContentPack` bundles a `Provider`, a `Course` (levels, skills, lessons), a list of `Challenge`s, and a list of `BossChallenge`s. Packs register themselves with `src/content/registry.ts` on import, and every piece is validated against its zod schema at registration time -- a malformed pack throws immediately at startup, not silently at runtime three screens later.

The registry exposes only read functions (`getCourse`, `getChallenge`, `getBossChallenge`, `getChallengesForSkill`, ...). Nothing in `engine/` or `app/` imports a content pack directly; everything goes through the registry, keyed by `providerId`. This is what lets `src/content/chatgpt/index.ts` exist as a same-shaped sibling to `src/content/general/` with completely different levels, skills, and challenge text, and be picked up automatically.

## Progression engine

Unlock logic (`src/engine/unlock.ts`) is a single pure function: given a level's prerequisite skill masteries and the prior level's boss score (if any), it returns whether the level is unlocked, plus a human-readable explanation of what's missing. It has no knowledge of _which_ level or skill it's evaluating -- the caller (`src/app/selectors.ts`) resolves the actual skill IDs and boss challenge IDs from the course before calling it. This keeps the rule ("mastery 60, boss 70%") in exactly one place, tested in isolation from any specific curriculum.

## Mastery engine

`src/engine/mastery.ts` computes each of the four mastery components independently (`computeAccuracyScore`, `computeDifficultyScore`, `computeRetentionScore`, `computeTransferScore`, `computeIndependence`) and combines them with `calculateMastery`. See `docs/LEARNING-DESIGN.md` for the instructional reasoning and worked arithmetic; this document is about the boundary: the function takes a flat list of `Attempt` records and an optional most-recent `BossAttempt`, and returns a number. It does not know about React, does not know about the current screen, and does not read from `localStorage` itself.

## Persistence abstraction

```ts
interface PlayerRepository {
  load(): PlayerProfile | null
  save(profile: PlayerProfile): void
  clear(): void
}
```

`LocalStoragePlayerRepository` is the only implementation shipped today. Every read is wrapped in try/catch and falls back to `null` (never throws into the app), and every stored payload is versioned (`schemaVersion`) and passed through `migrateToCurrentVersion` before schema validation, so a future schema change has a defined upgrade path instead of corrupting existing players' progress. `InMemoryPlayerRepository` exists as a second implementation used in tests, which is also the proof that swapping storage backends doesn't require touching any calling code.

## Provider system

A `Provider` is a small record (id, name, status, tagline, badge IDs) plus a full `ContentPack`. `general` and `chatgpt` are registered today; `claude` and `gemini` exist only as `status: 'preview'` cards with no backing content pack, rendered from `src/content/previewProviders.ts`. Switching providers (from Settings or the initial provider-select screen) does one thing: it changes `profile.providerId`. Because skill IDs are namespaced per provider (`prompt-structure` vs. `chatgpt-custom-instructions`), a single player profile can hold attempt history across multiple providers without collision, and switching back to a previously-played provider resumes exactly where mastery left off.

## Analytics

`src/analytics/` defines a closed union of ten event types (`challenge_started`, `challenge_completed`, `mastery_changed`, `badge_earned`, ...) and two sinks: `ConsoleAnalyticsSink` (logs to the browser console) and `InMemoryAnalyticsSink` (used in tests). `MultiAnalyticsSink` fans a single `track()` call out to both in the running app. There is no network call anywhere in this module -- adding a real analytics backend later means writing one more `AnalyticsSink` implementation.

## The future backend path

Nothing in this v0.1 build assumes `localStorage` specifically. The two interfaces that would need new implementations for an enterprise deployment are `PlayerRepository` (swap to an API-backed store) and `AnalyticsSink` (swap to a real collector). Everything upstream of those two interfaces -- every game, every screen, the entire engine -- is unaware storage or telemetry exist as a concept, let alone which backend serves them.
