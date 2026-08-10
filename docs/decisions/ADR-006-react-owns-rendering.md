# ADR-006: React owns rendering, engine owns rules

## Status

Accepted

## Context

With three games, a progression system, and a rubric engine all needing to render _and_ compute, it would be easy to let scoring logic leak into components (a common failure mode: an `onClick` handler that both updates local UI state and decides whether an answer is "right").

## Decision

Every rule that determines correctness, XP, mastery, unlocks, or difficulty lives in `src/engine/` as a function that takes plain data and returns plain data, with zero React imports anywhere in that directory. React components (`src/games/`, `src/screens/`) call these functions and render their output; they never re-implement or duplicate the rule itself.

## Reasoning

- It makes the rules independently testable. Every engine function in this codebase has direct unit tests that never render a component (`src/engine/**/*.test.ts`, 200+ tests total); a bug in mastery math is caught without needing React Testing Library at all.
- It prevents drift between "what the UI shows" and "what actually got scored." A game component computes its live `score` display by re-deriving from the same reducer state that produces the final `ChallengeResult` -- there's exactly one source of truth for correctness, not a UI copy and an engine copy that could disagree.
- It keeps components honest about their job: a game component's `onClick` handler dispatches an action and (optionally) plays a sound; it does not decide whether the choice was correct. `promptStackReducer` decides that, once, and the component reads the answer back out of state.

## Consequences

- Some state that feels "just for display" (like the visual descent animation progress) still has to live in the reducer, since the reducer is the single state owner for a game. This is a minor overhead in exchange for the guarantee above.
- Adding a new interaction to a game means touching two files (the reducer, for the rule; the component, for the rendering) rather than one, which is the intended friction: it makes "which file has the rule" always unambiguous.
