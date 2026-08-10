# ADR-005: No router, state-machine screens

## Status

Accepted

## Context

This app has 8 screens and no shareable deep links in v0.1 (there's nothing to link to that isn't reachable from the welcome flow). GitHub Pages also 404s on a hard refresh of a client-side route unless a `404.html` redirect hack is added.

## Decision

Screens are a discriminated union (`ScreenState` in `src/app/screenState.ts`) held in a `useReducer` inside `App.tsx`, dispatched via `NAVIGATE` actions. There is no `react-router` or equivalent, and no URL ever changes as the player moves between screens.

## Reasoning

- Avoiding the problem is simpler than patching it. A `404.html` redirect trick works, but it's a workaround for a routing feature this app doesn't need yet.
- The screen state machine is exhaustively typed: every `ScreenState` variant carries exactly the data that screen needs (`{ name: 'game', challengeId }`, `{ name: 'results', kind: 'boss', result, outcome, bossChallenge }`), so `App.tsx`'s switch statement is checked by the compiler for completeness.
- Screens compose naturally with the `Shell` component (persistent nav for dashboard/progression/profile/settings) without needing route-level layout configuration.

## Consequences

- No shareable URL for "the progression map" or "this specific challenge." If deep-linkable state becomes a real requirement (e.g. sharing a specific boss-challenge result), this decision would need revisiting alongside a GitHub Pages routing strategy.
- Browser back/forward doesn't navigate between app screens today; `NAVIGATE` actions don't touch `history`. Acceptable for a single-session arcade experience, worth reconsidering if usage patterns show people expect it.
