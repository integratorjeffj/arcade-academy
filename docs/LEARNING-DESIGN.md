# Learning Design

This document explains the instructional reasoning behind AI Arcade Academy: which principles it's built on, where each one shows up in the product, and how the mastery model actually computes a number.

## Instructional principles and where they live

| Principle                                                  | Where it appears                                                                                                                                                                                                                        |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feedback names the principle, never just says "wrong"      | Every game's `DecisionRecord` carries `principle`, `whyItMatters`, and `strongerApproach`. Correct choices get the principle named too, so the concept is reinforced on success, not only failure. See `src/screens/ResultsScreen.tsx`. |
| Mastery is banded evidence, not a score                    | The segmented mastery bar (`src/components/ui/MasteryBar.tsx`) renders 10 discrete blocks, not a smooth fill. A player is "Proficient," not "63%."                                                                                      |
| Practicing easy content forever should not equal expertise | The mastery formula weights difficulty ceiling and transfer alongside accuracy; see the grinding-cap arithmetic below.                                                                                                                  |
| Retrieval fades without spaced review                      | `retentionScore` is 0 until a delayed review is attempted, and only reaches 1.0 once one is passed. A skill can sit at "Developing" indefinitely on raw accuracy alone.                                                                 |
| Struggle should trigger support, not just a lower score    | Adaptive difficulty demotes a skill after 3 weak attempts and schedules a spaced review with the worked-example lesson, rather than just letting the player keep failing at the same level.                                             |
| Calibration, not blanket suspicion, is the target skill    | Hallucination Defender scores false positives (rejecting good claims) and false negatives (accepting bad ones) separately and reports both. Rejecting everything scores badly on purpose.                                               |
| Real transfer requires an unscaffolded task                | Boss challenges are the only source of `transferScore`. Practicing the base game alone caps mastery well below the level-unlock threshold.                                                                                              |

## The mastery model, with worked arithmetic

```
mastery = 100 * independence * (
    0.40 * accuracyScore
  + 0.25 * difficultyScore
  + 0.20 * retentionScore
  + 0.15 * transferScore
)
```

- **accuracyScore** -- mean accuracy across the last 5 attempts on the skill, 0 to 1.
- **difficultyScore** -- highest difficulty tier ever cleared at 80%+ accuracy, divided by 3. Difficulty 1 cleared = 0.33; difficulty 3 cleared = 1.0.
- **retentionScore** -- 1.0 if a delayed review (a later session, or 20+ minutes after the prior attempt) was passed at 80%+; 0.5 if one was attempted and failed; 0 if never attempted.
- **transferScore** -- rubric score (0 to 1) of the most recent boss challenge covering this skill; 0 if never attempted.
- **independence** -- `clamp(1 - 0.05 * hintsUsedAcrossLast5, 0.70, 1.00)`. Leaning on hints caps how much credit accuracy alone can buy, down to a floor of 70%.

### The grinding-cap property

A player who only plays difficulty-1 challenges, with perfect accuracy, no hints, and never attempts a delayed review or a boss challenge:

- `accuracyScore = 1.0` (perfect, by construction)
- `difficultyScore = 1/3 = 0.333...` (only difficulty 1 has ever been cleared)
- `retentionScore = 0` (no delayed review attempted)
- `transferScore = 0` (no boss challenge attempted)
- `independence = 1.0` (no hints used)

```
mastery = 100 * 1.0 * (0.40 * 1.0 + 0.25 * 0.333... + 0.20 * 0 + 0.15 * 0)
        = 100 * 0.48333...
        = 48.3
```

That's below the 60-mastery threshold a level requires to unlock. This is asserted exactly in `src/engine/mastery.test.ts` (`toBe(48.3)`), and it's the single most load-bearing test in the codebase: it's the proof that the game cannot be won by grinding the easy path.

## Adaptive difficulty

Difficulty moves on a rolling window of the last 3 attempts on a skill (`src/engine/difficulty.ts`):

- Mean accuracy >= 0.85 **and** hints used <= 1 across the window: promote, capped at difficulty 3.
- Mean accuracy < 0.55: demote, floored at difficulty 1, and schedule a spaced review.
- Otherwise: hold.

The demotion path also queues the skill's worked-example lesson to surface before the player's next attempt (handled by the app layer, `src/app/applyChallengeResult.ts`), so a demotion isn't just a quieter difficulty setting, it's an intervention.

## Transfer assessment

Boss challenges are deliberately not another round of the base game. They present a workplace-shaped scenario (a vendor negotiation call to summarize, a payment-change request to route) and ask the player to assemble a response from components and decisions, scored by a declarative, weighted rubric (`src/engine/rubric.ts`) rather than the same reducer used for practice. Passing a boss challenge is the only way `transferScore` moves off 0, and it's a hard gate on unlocking the next level, independent of how strong practice-mode accuracy looks.

## Game mechanic to learning objective

| Mechanic                                                                                          | Learning objective                                                                                                     |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Prompt Stack: routing tokens into 7 slots or discard                                              | Recognizing prompt structure as discrete, nameable parts, not a single blob of text                                    |
| Prompt Stack difficulty 3: conflicting constraints, verbosity padding, misfiled-by-wording tokens | Reading a token's function, not its surface phrasing; noticing when instructions actually conflict                     |
| Context Crossing: lane-by-lane workflow decisions, wrong choices retried with coaching            | Practicing the judgment call itself (verify vs. assume, classify, escalate) without the run ending on a single mistake |
| Context Crossing: `EMPLOYER_POLICY_PLACEHOLDER` in every classification lane                      | Internalizing that classification rules come from an actual policy, not instinct, without embedding any real policy    |
| Hallucination Defender: 4-way claim sort with separate false-positive/false-negative scoring      | Calibrated trust -- catching unsupported claims without over-rejecting supported ones                                  |
| Hallucination Defender difficulty 3: claims with two valid categories                             | Comfort with genuine ambiguity instead of forcing a single "correct" answer where none exists                          |
| Boss challenges: component assembly + decision lanes, rubric-scored                               | Applying the skill to an unscaffolded, workplace-shaped task -- the actual transfer test                               |
| Segmented mastery bar                                                                             | Framing mastery as banded evidence the player can see accumulate, not a leaderboard number to chase                    |

## Future learning evaluation

This v0.1 build computes mastery from a single player's local history. A next phase focused on _evaluating whether the learning design works_ would want to answer:

- **Which skills are hardest?** Aggregate first-attempt accuracy and demotion frequency per skill across many players to find where the curriculum itself needs a stronger worked example, not just more repetitions.
- **Does retry actually improve performance, or just accuracy on that one item?** Compare accuracy on a skill's _next distinct challenge_ after a Second Look-triggering retry, not just the retried challenge itself.
- **Does in-game skill transfer to the boss challenge?** Correlate practice-mode accuracy with boss rubric score per skill; a large gap would mean the practice games are teaching something the boss challenge isn't actually testing (or vice versa).
- **Which misconceptions recur?** Tag `DecisionRecord.principle` values by frequency of failure across players to find the 2-3 principles that account for most wrong answers, and prioritize new content there.
- **Which mechanics produce mastery, not just high scores?** Compare `accuracyScore` alone (contamination-prone by grinding) against full `mastery` (grinding-resistant by construction) per player, per skill, to check the model is actually doing its job of separating "played a lot" from "learned it."

None of this requires changing the client-side scoring model; it requires an aggregation layer reading the same `Attempt` and `BossAttempt` shapes this build already produces.
