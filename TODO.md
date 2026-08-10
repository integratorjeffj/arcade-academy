# AI Arcade Academy: Build Checklist

Mirrors Section 9 of the build mission. Check off at each commit.

- [x] 1. Scaffold: Vite + React + TS, ESLint, Prettier, Vitest, .gitignore
- [x] 2. Domain types + zod schemas (`src/domain/`)
- [x] 3. Engine core: XP, level, mastery, unlocks, adaptive difficulty, badges, spaced review (+ 48.3 grinding-cap test)
- [x] 4. Persistence: PlayerRepository, LocalStorage impl, versioned schema, migration hook
- [x] 5. Analytics: typed events, in-memory sink
- [x] 6. Design system: CSS tokens, type scale, segmented mastery bar, buttons, panels, focus states
- [x] 7. Shell + screens: Welcome, Provider select, Dashboard, Progression map, Game host, Results/coaching, Profile, Settings
- [x] 8. Game 1: Prompt Stack (reducer, tests, renderer, content)
- [x] 9. Game 2: Context Crossing (reducer, tests, renderer, content)
- [x] 10. Game 3: Hallucination Defender (reducer, tests, renderer, content)
- [x] 11. Boss challenges + declarative rubric engine + tests
- [x] 12. ChatGPT provider pack (verify zero engine changes)
- [x] 13. Accessibility pass: keyboard, focus order, ARIA, contrast, reduced motion, untimed mode, mute
- [x] 14. Audio: Web Audio API generated tones, muted by default
- [x] 15. Docs: README, ARCHITECTURE, LEARNING-DESIGN, CONTENT-GUIDE, ROADMAP, ADRs
- [x] 16. Deploy: GitHub Pages via Actions workflow committed; repo creation and push pending (needs `gh` auth or manual push, see README)

## Definition of done checks

- [x] `npm run typecheck && npm run lint && npm run test && npm run build` all pass
- [x] No console errors during full playthrough
- [x] No real employer data, no secrets, no runtime network calls
- [x] All docs in Section 13 present
