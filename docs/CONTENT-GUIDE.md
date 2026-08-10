# Content Guide

This is a guide for adding curriculum content -- a provider, a skill, a lesson, a challenge, a badge, or a boss challenge -- without touching anything under `src/engine/`. If a change you're making requires editing an engine file, stop: that usually means the change belongs in `src/domain/` (a new declarative shape the engine can already interpret) rather than new engine logic.

## The rule content authors follow

Everything under `src/content/` is data: TypeScript objects validated against the zod schemas in `src/domain/`. There is no code in a content pack beyond assembling those objects and calling `registerContentPack`. If you find yourself writing an `if` statement that changes _how_ a challenge is scored, that logic belongs in `src/engine/games/`, not in content.

## Adding a new provider

1. Create `src/content/{providerId}/` (or a single `src/content/{providerId}/index.ts` for a small pack, following `src/content/chatgpt/index.ts`).
2. Define a `Provider` record: `id`, `name`, `status` (`'available'` or `'preview'`), `tagline`, `badgeIds`.
3. Define a `Course`: `levels`, `skills`, `lessons`. Skill IDs must be unique across the whole app (they're namespaced by convention, e.g. `chatgpt-tool-selection`), so a single player profile can hold history for multiple providers without collision.
4. Define `Challenge[]` and `BossChallenge[]` for the games you want playable (see below).
5. Call `registerContentPack({ provider, course, challenges, bossChallenges })` at the bottom of the file.
6. Import the new module once, for its registration side effect, from `src/content/index.ts`.
7. If the provider is real but not ready for full content, list it in `src/content/previewProviders.ts` instead of registering a pack -- it'll render as a locked "Curriculum in development" card with no course underneath it.

## Adding a skill

A `Skill` belongs to exactly one `Level` (via `levelId`) and needs an `id`, `name`, and `description`. Add it to the course's `skills` array and reference its `id` from the owning level's `skillIds` array. Mastery, difficulty, and spaced review all key off `skillId` automatically once a `Challenge` references it -- there's nothing else to wire up.

## Adding a lesson

A `Lesson` is shown before a player's first attempt on a skill and after a demotion. It needs `skillId`, `principle` (one sentence, the concept name), and `workedExample` (a short before/after or worked-through example). Add it to the course's `lessons` array.

## Adding a challenge

Every challenge shares the same envelope regardless of game:

```ts
{
  id: string
  skillIds: string[]
  gameMode: 'prompt-stack' | 'context-crossing' | 'hallucination-defender'
  difficulty: 1 | 2 | 3
  payload: /* shape depends on gameMode, see below */
}
```

- **Prompt Stack** payload: `{ scenario, tokens: PromptToken[] }`. Each token needs `correctSlot` (one of the 7 prompt-frame slots, or `'discard'`) and a `coaching` block (`principle`, `whyItMatters`, `strongerApproach`). Mark verbosity-padding tokens with `isVerbosityPadding: true`.
- **Context Crossing** payload: `{ taskDescription, lanes: Lane[] }`. Each lane needs 3-4 `options` with `correct` and `consequence`, plus a lane-level `coaching` block. If `lane.type === 'informationClassification'`, every option's `consequence` text **must** contain the literal string `EMPLOYER_POLICY_PLACEHOLDER` -- this is enforced by a zod refinement, not just a convention, so a pack that forgets it will fail to register.
- **Hallucination Defender** payload: `{ workProductSummary, claims: Claim[] }`. Each claim needs `correctCategories: ClaimCategory[]` -- normally one category, but list two (e.g. `['needsVerification', 'opinion']`) for a genuinely ambiguous difficulty-3 claim, and both will be accepted as correct.

## Adding a badge

Badges live in one global list, `src/content/badges.ts`, not per provider (except the three provider-explorer badges, which set `providerId`). A badge needs `id`, `name`, `description`, an `icon` (one of the shape keywords in `src/components/ui/BadgeIcon.tsx`), and a declarative `criteria` object matching one of the `BadgeCriteria` variants in `src/domain/badge.ts` (`challengeCount`, `perfectRun`, `errorRateThreshold`, `difficultyNoHints`, `retryImprovement`, `bossPass`, `providerBossComplete`, or `locked` for content that isn't buildable yet). `src/engine/badges.ts` evaluates all of these already; a new badge never needs a new evaluator unless it needs a genuinely new _kind_ of criterion.

## Adding a boss challenge

A `BossChallenge` needs `scenario`, `instructions`, `difficulty`, a set of `componentOptions` (the pieces a player can select, some correct, some distractors), optional `decisionLanes` (single-choice prompts), a `rubric: RubricCriterion[]`, and `improvedExample` / `improvedExplanation` text for the results screen. Each rubric criterion is `{ id, label, weight, test }`, where `test` is one of:

- `{ type: 'containsComponent', component }` -- the player selected this component.
- `{ type: 'excludesComponent', component }` -- the player did _not_ select this component.
- `{ type: 'orderBefore', before, after }` -- both components were selected, and `before` came first in selection order.
- `{ type: 'minComponentCount', component, min }` -- at least `min` selected component IDs start with the `component` prefix (the convention for "select at least N of this type," e.g. component IDs `evidence-1`, `evidence-2`).
- `{ type: 'selectedOption', laneId, optionId }` -- the player picked this specific option in this decision lane.

`rubricScore = sum(weight for criteria met) / sum(all weights)`, computed by `src/engine/rubric.ts`. A score of 0.70 or higher passes and (if this boss challenge is a level's `bossChallengeId`) unlocks the next level.

## Worked example: adding a new Prompt Stack challenge

Say a curriculum designer wants a new difficulty-2 Prompt Stack challenge for the General AI pack: drafting an internal Slack announcement.

```ts
// in src/content/general/promptStackChallenges.ts, added to the exported array
{
  id: 'prompt-stack-slack-announcement',
  skillIds: ['prompt-structure', 'prompt-precision'],
  gameMode: 'prompt-stack',
  difficulty: 2,
  payload: {
    scenario: 'Draft an internal Slack announcement about a scheduled maintenance window.',
    tokens: [
      token({
        id: 'psa-1',
        label: 'Announcement goal',
        text: 'Tell the team what will be unavailable and when.',
        correctSlot: 'objective',
        coaching: COACH_OBJECTIVE,
      }),
      token({
        id: 'psa-2',
        label: 'Maintenance window',
        text: 'Maintenance runs Saturday 10pm to 2am ET.',
        correctSlot: 'context',
        coaching: COACH_CONTEXT,
      }),
      token({
        id: 'psa-3',
        label: 'Format rule',
        text: 'One paragraph, no more than 3 sentences.',
        correctSlot: 'outputFormat',
        coaching: COACH_OUTPUT_FORMAT,
      }),
      token({
        id: 'psa-4',
        label: 'General instruction',
        text: 'Make sure everyone reads it.',
        correctSlot: 'discard',
        coaching: COACH_DISCARD_VAGUE,
      }),
    ],
  },
},
```

That's the entire change. No file under `src/engine/` was touched: `computePromptStackResult` already knows how to score any token list against its `correctSlot`s, the mastery engine already knows how to fold a new `prompt-structure` attempt into that skill's history, and the dashboard/progression map already surface the new challenge the moment `getChallengesForSkill` finds it registered for the player's current level.
