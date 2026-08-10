import { describe, expect, it } from 'vitest'
import type { Attempt, BadgeCriteria, BossAttempt } from '../domain'
import { evaluateBadgeCriteria, type BadgeEvaluationContext } from './badges'

function attempt(overrides: Partial<Attempt>): Attempt {
  return {
    challengeId: 'c1',
    skillIds: ['skill-1'],
    gameMode: 'prompt-stack',
    difficulty: 1,
    accuracy: 1,
    hintsUsed: 0,
    timestamp: 0,
    sessionId: 's1',
    isDelayedReview: false,
    falsePositiveRate: null,
    falseNegativeRate: null,
    ...overrides,
  }
}

function bossAttempt(overrides: Partial<BossAttempt>): BossAttempt {
  return {
    bossChallengeId: 'boss-1',
    levelId: 'level-1',
    skillIds: ['skill-1'],
    difficulty: 1,
    rubricScore: 1,
    timestamp: 0,
    ...overrides,
  }
}

function context(overrides: Partial<BadgeEvaluationContext>): BadgeEvaluationContext {
  return { attempts: [], bossAttempts: [], bossChallengeProviderId: {}, ...overrides }
}

describe('evaluateBadgeCriteria', () => {
  it('challengeCount: prompt-builder needs 5 distinct challenges at difficulty >= 2', () => {
    const criteria: BadgeCriteria = {
      type: 'challengeCount',
      gameMode: 'prompt-stack',
      minDifficulty: 2,
      count: 5,
    }
    const fourChallenges = context({
      attempts: [1, 2, 3, 4].map((n) =>
        attempt({ challengeId: `c${n}`, gameMode: 'prompt-stack', difficulty: 2 }),
      ),
    })
    expect(evaluateBadgeCriteria(criteria, fourChallenges)).toBe(false)

    const fiveChallenges = context({
      attempts: [1, 2, 3, 4, 5].map((n) =>
        attempt({ challengeId: `c${n}`, gameMode: 'prompt-stack', difficulty: 2 }),
      ),
    })
    expect(evaluateBadgeCriteria(criteria, fiveChallenges)).toBe(true)
  })

  it('perfectRun: context-keeper needs a zero-error Context Crossing run', () => {
    const criteria: BadgeCriteria = { type: 'perfectRun', gameMode: 'context-crossing' }
    expect(
      evaluateBadgeCriteria(
        criteria,
        context({ attempts: [attempt({ gameMode: 'context-crossing', accuracy: 0.8 })] }),
      ),
    ).toBe(false)
    expect(
      evaluateBadgeCriteria(
        criteria,
        context({ attempts: [attempt({ gameMode: 'context-crossing', accuracy: 1 })] }),
      ),
    ).toBe(true)
  })

  it('errorRateThreshold: verification-scout needs both FP and FN rates under 10%', () => {
    const criteria: BadgeCriteria = {
      type: 'errorRateThreshold',
      gameMode: 'hallucination-defender',
      maxFalsePositiveRate: 0.1,
      maxFalseNegativeRate: 0.1,
    }
    expect(
      evaluateBadgeCriteria(
        criteria,
        context({
          attempts: [
            attempt({
              gameMode: 'hallucination-defender',
              falsePositiveRate: 0.15,
              falseNegativeRate: 0.05,
            }),
          ],
        }),
      ),
    ).toBe(false)
    expect(
      evaluateBadgeCriteria(
        criteria,
        context({
          attempts: [
            attempt({
              gameMode: 'hallucination-defender',
              falsePositiveRate: 0.05,
              falseNegativeRate: 0.05,
            }),
          ],
        }),
      ),
    ).toBe(true)
  })

  it('difficultyNoHints: clean-signal needs a difficulty-3 clear with zero hints', () => {
    const criteria: BadgeCriteria = { type: 'difficultyNoHints', difficulty: 3 }
    expect(
      evaluateBadgeCriteria(
        criteria,
        context({ attempts: [attempt({ difficulty: 3, hintsUsed: 1 })] }),
      ),
    ).toBe(false)
    expect(
      evaluateBadgeCriteria(
        criteria,
        context({ attempts: [attempt({ difficulty: 3, hintsUsed: 0 })] }),
      ),
    ).toBe(true)
  })

  it('retryImprovement: second-look needs a 20-point accuracy jump on a retry', () => {
    const criteria: BadgeCriteria = { type: 'retryImprovement', minAccuracyDeltaPoints: 0.2 }
    const smallImprovement = context({
      attempts: [
        attempt({ challengeId: 'c1', accuracy: 0.5, timestamp: 1 }),
        attempt({ challengeId: 'c1', accuracy: 0.6, timestamp: 2 }),
      ],
    })
    expect(evaluateBadgeCriteria(criteria, smallImprovement)).toBe(false)

    const bigImprovement = context({
      attempts: [
        attempt({ challengeId: 'c1', accuracy: 0.5, timestamp: 1 }),
        attempt({ challengeId: 'c1', accuracy: 0.75, timestamp: 2 }),
      ],
    })
    expect(evaluateBadgeCriteria(criteria, bigImprovement)).toBe(true)
  })

  it('bossPass: transfer-complete needs any boss attempt at 70% or higher', () => {
    const criteria: BadgeCriteria = { type: 'bossPass', minScore: 0.7 }
    expect(
      evaluateBadgeCriteria(
        criteria,
        context({ bossAttempts: [bossAttempt({ rubricScore: 0.6 })] }),
      ),
    ).toBe(false)
    expect(
      evaluateBadgeCriteria(
        criteria,
        context({ bossAttempts: [bossAttempt({ rubricScore: 0.7 })] }),
      ),
    ).toBe(true)
  })

  it('providerBossComplete: chatgpt-explorer needs the ChatGPT boss challenge completed', () => {
    const criteria: BadgeCriteria = { type: 'providerBossComplete', providerId: 'chatgpt' }
    const generalOnly = context({
      bossAttempts: [bossAttempt({ bossChallengeId: 'boss-general' })],
      bossChallengeProviderId: { 'boss-general': 'general' },
    })
    expect(evaluateBadgeCriteria(criteria, generalOnly)).toBe(false)

    const chatgptDone = context({
      bossAttempts: [bossAttempt({ bossChallengeId: 'boss-chatgpt' })],
      bossChallengeProviderId: { 'boss-chatgpt': 'chatgpt' },
    })
    expect(evaluateBadgeCriteria(criteria, chatgptDone)).toBe(true)
  })

  it('locked: always evaluates to false in v0.1', () => {
    const criteria: BadgeCriteria = { type: 'locked', reason: 'Level 4 content in development' }
    expect(evaluateBadgeCriteria(criteria, context({}))).toBe(false)
  })
})
