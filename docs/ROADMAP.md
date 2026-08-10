# Roadmap

This is a direction, not a commitment. v0.1 is a complete, playable vertical slice; everything below is a candidate for a future phase, roughly ordered by how directly it builds on what already exists.

## Curriculum depth

- Full playable content for Levels 4 through 7 (tool selection, workflow architecture, governance and risk, responsible deployment), replacing today's typed-but-empty stubs.
- Claude and Gemini provider packs, moving them from locked preview cards to full courses alongside General AI and ChatGPT.
- A second boss challenge per level cluster where only one exists today, and boss challenges for Levels 4-7 once that curriculum lands.

## Content authoring

- An in-app admin authoring UI for curriculum designers: build challenges, lanes, claims, and boss rubrics through a form, instead of hand-writing TypeScript modules.
- A content linter that validates pedagogical shape (e.g. every skill has at least one lesson, every boss rubric's weights sum to a sane total) beyond what zod's structural validation already checks.
- Employer policy configuration: a real settings surface for what `EMPLOYER_POLICY_PLACEHOLDER` resolves to, instead of a placeholder string in every classification lane.

## Enterprise readiness

- SSO and multi-tenant support, so an organization can deploy this to their workforce under their own identity provider.
- Role-based paths: different recommended curriculum for an individual contributor vs. a manager vs. a curriculum admin.
- Manager dashboards aggregating mastery, badge progress, and skill gaps across a team, without exposing any one player's full attempt history.
- LMS and xAPI integration so mastery events (`mastery_changed`, `badge_earned`, `boss_challenge_completed`, ...) can flow into an organization's existing learning stack instead of staying local to this app.
- A real backend behind the existing `PlayerRepository` and `AnalyticsSink` interfaces -- both are already designed as swappable, per `docs/ARCHITECTURE.md`.

## Learning evaluation

- Aggregate analytics across players (opt-in, anonymized) to answer the questions posed in `docs/LEARNING-DESIGN.md`: which skills are hardest, whether retries transfer to new challenges, whether in-game accuracy predicts boss-challenge performance.
- Cohort-level reporting for L&D teams: mastery distribution by skill, time-to-mastery, and which misconceptions recur most.

## Further out

- AI-generated scenario variants for existing skills, reviewed by a human curriculum owner before publishing, to widen content without linearly scaling authoring time.
- Multiplayer or team-based modes (e.g. a shared boss challenge a team assembles together) once the single-player learning loop has enough real usage data to justify the added complexity.
