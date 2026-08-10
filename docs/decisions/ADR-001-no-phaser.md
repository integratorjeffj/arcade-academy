# ADR-001: No Phaser, custom reducer-based game loop

## Status

Accepted

## Context

The original brief called for Phaser 3. All three microgames are lane, grid, or falling-token games: none need a physics engine, sprite atlas, tilemap, or scene manager.

## Decision

Build each game as a pure reducer, `(state, action) => state`, in `src/engine/games/`, rendered by a React component using plain DOM and CSS, driven by a shared `useGameLoop` hook wrapping `requestAnimationFrame`.

## Reasoning

- Phaser adds roughly 1.3 MB to the bundle and a second rendering runtime that has to be bridged to React state for no mechanical benefit here.
- The accessibility requirement (untimed mode, keyboard-only play, reaction time never being the sole path to mastery) is far easier when the game tick is a variable the app controls than a framework's internal loop. Untimed mode is implemented as "the loop simply never dispatches `TICK`," not a second code path.
- Deterministic unit testing of game logic is trivial when logic is a pure function and rendering is a separate concern -- every game reducer is fully covered by tests that never touch the DOM.
- Component tokens/claims/lanes are simple document-flow UI (buttons, panels, lists), not physics bodies. CSS transitions cover the "descending" visual on their own.

## Consequences

- No built-in sprite/physics tooling if a future game genuinely needs it; that game would need its own justification and likely its own rendering approach.
- Visual polish (particle effects, complex animation) takes more manual CSS/JS work than it would with a game framework's built-in tooling. Acceptable for this content's visual ambition.
