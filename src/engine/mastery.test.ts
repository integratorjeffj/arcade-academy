import { describe, expect, it } from 'vitest'
import type { Attempt, BossAttempt } from '../domain'
import {
  calculateMastery,
  computeAccuracyScore,
  computeDifficultyScore,
  computeIndependence,
  computeRetentionScore,
  computeTransferScore,
  masteryBand,
} from './mastery'

function attempt(overrides: Partial<Attempt>): Attempt {
  return {
    challengeId: 'challenge-1',
    skillIds: ['skill-1'],
    gameMode: 'prompt-stack',
    difficulty: 1,
    accuracy: 1,
    hintsUsed: 0,
    timestamp: 0,
    sessionId: 'session-1',
    isDelayedReview: false,
    falsePositiveRate: null,
    falseNegativeRate: null,
    ...overrides,
  }
}

describe('computeAccuracyScore', () => {
  it('averages accuracy across the given attempts', () => {
    const attempts = [attempt({ accuracy: 1 }), attempt({ accuracy: 0.5 })]
    expect(computeAccuracyScore(attempts)).toBe(0.75)
  })

  it('returns 0 for an empty list', () => {
    expect(computeAccuracyScore([])).toBe(0)
  })
})

describe('computeDifficultyScore', () => {
  it('divides the highest difficulty cleared at 80% or better by 3', () => {
    const attempts = [
      attempt({ difficulty: 1, accuracy: 0.9 }),
      attempt({ difficulty: 2, accuracy: 0.85 }),
      attempt({ difficulty: 3, accuracy: 0.5 }), // not cleared, below 0.8
    ]
    expect(computeDifficultyScore(attempts)).toBeCloseTo(2 / 3, 5)
  })

  it('returns 0 when nothing has ever cleared at 80%', () => {
    const attempts = [attempt({ difficulty: 3, accuracy: 0.5 })]
    expect(computeDifficultyScore(attempts)).toBe(0)
  })
})

describe('computeRetentionScore', () => {
  it('returns 0 when no delayed review was ever attempted', () => {
    expect(computeRetentionScore([attempt({ isDelayedReview: false })])).toBe(0)
  })

  it('returns 0.5 when a delayed review was attempted but never passed', () => {
    const attempts = [attempt({ isDelayedReview: true, accuracy: 0.6 })]
    expect(computeRetentionScore(attempts)).toBe(0.5)
  })

  it('returns 1.0 when a delayed review passed', () => {
    const attempts = [
      attempt({ isDelayedReview: true, accuracy: 0.6 }),
      attempt({ isDelayedReview: true, accuracy: 0.9 }),
    ]
    expect(computeRetentionScore(attempts)).toBe(1.0)
  })
})

describe('computeTransferScore', () => {
  it('returns 0 when no boss attempt exists', () => {
    expect(computeTransferScore(undefined)).toBe(0)
  })

  it('returns the rubric score of the most recent boss attempt', () => {
    const boss: BossAttempt = {
      bossChallengeId: 'boss-1',
      levelId: 'level-1',
      skillIds: ['skill-1'],
      difficulty: 1,
      rubricScore: 0.82,
      timestamp: 0,
    }
    expect(computeTransferScore(boss)).toBe(0.82)
  })
})

describe('computeIndependence', () => {
  it('is 1.0 with no hints used', () => {
    expect(computeIndependence([attempt({ hintsUsed: 0 })])).toBe(1.0)
  })

  it('reduces by 0.05 per hint across the window', () => {
    const attempts = [attempt({ hintsUsed: 2 }), attempt({ hintsUsed: 1 })]
    expect(computeIndependence(attempts)).toBeCloseTo(0.85, 5)
  })

  it('floors at 0.70 no matter how many hints were used', () => {
    expect(computeIndependence([attempt({ hintsUsed: 20 })])).toBe(0.7)
  })
})

describe('calculateMastery', () => {
  it('returns 0 with no attempts', () => {
    expect(calculateMastery({ attemptsForSkill: [] })).toBe(0)
  })

  it('the grinding cap: perfect difficulty-1 accuracy with no reviews or boss attempts caps at 48.3', () => {
    const attempts = Array.from({ length: 5 }, (_, i) =>
      attempt({ difficulty: 1, accuracy: 1, hintsUsed: 0, timestamp: i }),
    )
    const mastery = calculateMastery({ attemptsForSkill: attempts })
    expect(mastery).toBe(48.3)
    expect(mastery).toBeLessThan(60) // below the level-unlock gate
  })

  it('reaches a high mastery when every component is maxed', () => {
    const attempts = Array.from({ length: 5 }, (_, i) =>
      attempt({ difficulty: 3, accuracy: 1, hintsUsed: 0, timestamp: i, isDelayedReview: i === 4 }),
    )
    const boss: BossAttempt = {
      bossChallengeId: 'boss-1',
      levelId: 'level-1',
      skillIds: ['skill-1'],
      difficulty: 3,
      rubricScore: 1,
      timestamp: 5,
    }
    const mastery = calculateMastery({ attemptsForSkill: attempts, mostRecentBossForSkill: boss })
    expect(mastery).toBe(100)
  })

  it('only considers the last 5 attempts for the accuracy component', () => {
    const oldBadAttempts = Array.from({ length: 3 }, (_, i) =>
      attempt({ accuracy: 0, timestamp: i }),
    )
    const recentGoodAttempts = Array.from({ length: 5 }, (_, i) =>
      attempt({ accuracy: 1, timestamp: i + 10 }),
    )
    const mastery = calculateMastery({
      attemptsForSkill: [...oldBadAttempts, ...recentGoodAttempts],
    })
    // accuracyScore should be 1.0 (only the 5 recent), difficultyScore 1/3 (diff 1 cleared)
    expect(mastery).toBe(48.3)
  })
})

describe('masteryBand', () => {
  it.each([
    [0, 'exposed'],
    [24, 'exposed'],
    [25, 'developing'],
    [49, 'developing'],
    [50, 'proficient'],
    [74, 'proficient'],
    [75, 'strong'],
    [89, 'strong'],
    [90, 'mastered'],
    [100, 'mastered'],
  ] as const)('mastery=%s -> %s', (mastery, expected) => {
    expect(masteryBand(mastery)).toBe(expected)
  })
})
