# ADR-004: Deterministic mastery and scoring, no LLM in the learning loop

## Status

Accepted

## Context

Modern "AI training" tools are tempted to have an LLM grade open-ended responses. This build's non-negotiable constraints rule out any LLM call at runtime, but even without that constraint, this decision is separately motivated on learning-design grounds.

## Decision

XP, level, mastery, unlocks, adaptive difficulty, badges, and boss-challenge rubric scoring are all pure functions over the player's own recorded history. No response is ever graded by a model call.

## Reasoning

- An LLM-graded score is non-reproducible: the same answer can score differently on different days. A fixed rule set means the same history always produces the same mastery, which is a precondition for the game feeling fair and for the mastery number meaning anything consistent over time.
- It's fully testable. `src/engine/mastery.test.ts` asserts the exact grinding-cap value (48.3) a player reaches by only playing easy content; that assertion is only possible because the formula is closed-form, not a model's judgment call.
- It's fast and free to run entirely client-side, which is what makes the "no backend" constraint viable at all -- there's no grading service to call.
- Boss challenges still test open-ended-feeling work (assembling a workplace response from components and decisions), but the _scoring_ is a declarative, weighted rubric (`src/engine/rubric.ts`) evaluated against the player's structured submission, not a judgment call on free text.

## Consequences

- Boss challenges can't accept genuinely free-text answers; the player assembles a response from author-defined components and decision lanes instead of writing prose the app would need to grade. This trades some realism for total determinism and zero grading cost.
- Curriculum authors carry more of the design burden: a boss challenge's rubric has to anticipate what "good" and "risky" choices look like in advance, since nothing will judge an answer the author didn't foresee.
