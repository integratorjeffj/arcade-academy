# AI Arcade Academy

**Master AI one game at a time: a deterministic, browser-based arcade that turns AI skills into measurable, banded mastery instead of a slide deck and a quiz.**

[**Live Demo →**](https://integratorjeffj.github.io/ai-arcade-academy)

## What it does

Most AI training is a slide deck and a quiz. It tests recall for a week and changes nobody's behavior at the keyboard. AI Arcade Academy takes a different bet: skills like structuring a prompt, verifying a claim, or routing a workflow decision are practiced through short, replayable games, scored by a fixed set of rules, and tracked as banded mastery that only moves when the evidence supports it.

Every score, unlock, and mastery band comes from pure functions over the player's own history. There is no LLM grading a response and no hidden judgment call. The mastery formula is explicit and testable:

```
mastery = 100 * independence * (
    0.40 * accuracyScore
  + 0.25 * difficultyScore
  + 0.20 * retentionScore
  + 0.15 * transferScore
)
```

- `accuracyScore`: mean accuracy across the last 5 attempts on that skill
- `difficultyScore`: highest difficulty tier ever cleared at 80%+, divided by 3
- `retentionScore`: 1.0 if a delayed review passed, 0.5 if attempted and failed, 0 if never attempted
- `transferScore`: rubric score of the most recent boss challenge covering that skill
- `independence`: clamp(1 − 0.05 × hints used across the last 5 attempts, 0.70, 1.00)

That weighting is deliberate. A player who only grinds difficulty-1 challenges with perfect accuracy and never attempts a delayed review or a boss challenge caps at **mastery 48.3**, below the 60 threshold a level requires to unlock. Grinding easy content cannot unlock advanced curriculum; only demonstrated retention and transfer can. This exact value is asserted in `src/engine/mastery.test.ts`.

## Features

**Three games, one shared contract**

- **Prompt Stack** teaches prompt anatomy as structure: route components into the right slot or discard bin.
- **Context Crossing** teaches workflow judgment: cross a task through classification, verification, and approval decisions, with wrong choices coached and retried rather than ending the run.
- **Hallucination Defender** teaches calibrated trust: sort claims by evidence, scored on false positives and false negatives separately, so over-rejecting is visibly costly, not "safe."

**Progression that means something**

- A segmented, ten-block mastery bar renders banded evidence instead of a smooth progress fill, at three sizes across the app.
- Levels unlock only when every prerequisite skill clears mastery 60 and the prior level's boss challenge scores 70%+.
- Adaptive difficulty promotes, demotes, and schedules spaced reviews from a rolling 3-attempt window, entirely deterministically.

**Boss challenges with a real rubric engine**

- Declarative, weighted rubric criteria (`containsComponent`, `excludesComponent`, `orderBefore`, `minComponentCount`, `selectedOption`) score assembled workplace tasks with no LLM involved.

**Runs entirely in the browser**

- No backend, no API keys, no tracking, no account. Progress lives in `localStorage` behind a repository interface. This is a deliberate architectural decision, not a limitation: see below.

**Built for every player**

- Every game is fully keyboard-playable, untimed mode carries no scoring penalty, WCAG AA contrast throughout, `prefers-reduced-motion` respected plus a manual override, and ARIA live regions announce results as they happen, not just progress.

## Why it's built this way

**Deterministic learning logic instead of an LLM judge.** Scoring, mastery, unlocks, and adaptive difficulty are pure functions with full unit test coverage. An LLM grading a player's work would make every score non-reproducible and untestable. A fixed rule set means the same history always produces the same mastery, and a bug in scoring is a bug you can actually find and fix.

**Configuration-driven curriculum, so the same engine serves any AI provider.** `src/engine/` never imports a specific provider's content; `src/content/{providerId}/` packs supply everything a course needs. Switching from the General AI pack to the ChatGPT pack changes every level title, skill, and challenge with zero changes to any engine file, verified directly in `src/content/chatgpt/index.test.ts`.

**Local-first persistence behind a repository interface, so an enterprise backend is a swap, not a rewrite.** `PlayerRepository` is an interface with a `localStorage` implementation today. Pointing the app at a real backend later means writing a new implementation of that interface, not touching anything that calls it.

## Running it locally

```bash
git clone https://github.com/integratorjeffj/ai-arcade-academy.git
cd ai-arcade-academy
npm install
npm run dev
```

## Roadmap

- [ ] Full curriculum for Levels 4 through 7 (tool selection, workflow architecture, governance, deployment)
- [ ] Claude and Gemini provider packs, past today's locked preview state
- [ ] Admin authoring UI for curriculum designers, replacing hand-written content modules
- [ ] Manager dashboards aggregating mastery and skill gaps across a team
- [ ] SSO and multi-tenant support for enterprise deployment
- [ ] LMS and xAPI integration so mastery events can flow into an existing learning stack

## Also built

**Flowline**: a visual workflow automation platform for mapping and running multi-step business processes without hand-rolled scripts for every handoff.

**AI Proposal Workflow**: an AI-assisted system for drafting and formatting customer-facing sales proposals and statements of work, cutting the time between a scoped deal and a sendable document.

**Guided Network Deployment Tools**: step-by-step guided tooling for field technicians configuring and validating network deployments, reducing setup errors on managed circuit and camera installs.

**QBO Invoicing Automation**: browser automation that reads a monthly billing tracker and drives QuickBooks Online's recurring invoice templates directly, replacing a manual, error-prone monthly invoicing pass.

**ProcessForge**: a framework for turning informal business processes into structured, repeatable workflows that a team can actually follow the same way twice.

**AI Employee Enablement Framework**: a structured approach to rolling AI tools out to a workforce with training, guardrails, and adoption tracking, instead of a one-time announcement and a hope.

## About

Built by Jeff Jenkins. AI integration and automation, currently focused on AI adoption and enablement roles.
