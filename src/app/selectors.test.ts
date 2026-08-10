import { describe, expect, it } from 'vitest'
import { createPlayerProfile, type Attempt, type PlayerProfile } from '../domain'
import { getCourse } from '../content/registry'
import '../content'
import {
  getCurrentLevel,
  getLevelUnlockState,
  getOverallMastery,
  getRecentBadges,
  getReviewsDue,
  pickRecommendedChallenge,
} from './selectors'

const course = getCourse('general')!

function attempt(overrides: Partial<Attempt>): Attempt {
  return {
    challengeId: 'c1',
    skillIds: ['prompt-structure'],
    gameMode: 'prompt-stack',
    difficulty: 3,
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

function masteredAttempts(skillId: string): Attempt[] {
  return Array.from({ length: 5 }, (_, i) =>
    attempt({ skillIds: [skillId], timestamp: i, challengeId: `${skillId}-${i}` }),
  )
}

function freshProfile(): PlayerProfile {
  return createPlayerProfile({
    playerId: 'p1',
    displayName: null,
    providerId: 'general',
    sessionId: 'session-1',
  })
}

describe('getLevelUnlockState / getCurrentLevel', () => {
  it('level 1 is always unlocked', () => {
    const level1 = course.levels.find((l) => l.id === 'level-1')!
    expect(getLevelUnlockState(freshProfile(), course, level1).unlocked).toBe(true)
  })

  it('level 2 stays locked until level 1 skills reach mastery 60', () => {
    const level2 = course.levels.find((l) => l.id === 'level-2')!
    expect(getLevelUnlockState(freshProfile(), course, level2).unlocked).toBe(false)
  })

  it('level 2 unlocks once level 1 skills reach mastery 60, with no boss required', () => {
    const level2 = course.levels.find((l) => l.id === 'level-2')!
    const profile: PlayerProfile = {
      ...freshProfile(),
      attempts: [...masteredAttempts('prompt-structure'), ...masteredAttempts('prompt-precision')],
    }
    expect(getLevelUnlockState(profile, course, level2).unlocked).toBe(true)
  })

  it('level 3 stays locked without a passing level-2 boss score, even with level-2 skills mastered', () => {
    const level3 = course.levels.find((l) => l.id === 'level-3')!
    const profile: PlayerProfile = {
      ...freshProfile(),
      attempts: [
        ...masteredAttempts('claim-classification'),
        ...masteredAttempts('calibrated-trust'),
      ],
    }
    expect(getLevelUnlockState(profile, course, level3).unlocked).toBe(false)
    expect(getLevelUnlockState(profile, course, level3).requirementText).toContain(
      'Verification & Trust',
    )
  })

  it('level 3 unlocks once the level-2 boss also passes at 70%+', () => {
    const level3 = course.levels.find((l) => l.id === 'level-3')!
    const profile: PlayerProfile = {
      ...freshProfile(),
      attempts: [
        ...masteredAttempts('claim-classification'),
        ...masteredAttempts('calibrated-trust'),
      ],
      bossAttempts: [
        {
          bossChallengeId: 'boss-meeting-summary',
          levelId: 'level-2',
          skillIds: ['claim-classification'],
          difficulty: 2,
          rubricScore: 0.75,
          timestamp: 1,
        },
      ],
    }
    expect(getLevelUnlockState(profile, course, level3).unlocked).toBe(true)
  })

  it('getCurrentLevel returns level 1 for a fresh profile', () => {
    expect(getCurrentLevel(freshProfile(), course).id).toBe('level-1')
  })
})

describe('getOverallMastery', () => {
  it('is 0 for a fresh profile', () => {
    expect(getOverallMastery(freshProfile(), course)).toBe(0)
  })

  it('averages mastery only across skills in available (non-stub) levels', () => {
    const profile: PlayerProfile = {
      ...freshProfile(),
      attempts: masteredAttempts('prompt-structure'),
    }
    const overall = getOverallMastery(profile, course)
    expect(overall).toBeGreaterThan(0)
    expect(overall).toBeLessThan(65) // averaged with 5 other untouched available-level skills
  })
})

describe('pickRecommendedChallenge', () => {
  it('recommends a challenge from the current level once content is registered', () => {
    const challenge = pickRecommendedChallenge(freshProfile(), 'general', course)
    expect(challenge).not.toBeNull()
    expect(challenge?.skillIds).toContain('prompt-structure')
  })

  it('returns null when the provider has no registered content at all', () => {
    expect(pickRecommendedChallenge(freshProfile(), 'nonexistent-provider', course)).toBeNull()
  })
})

describe('getReviewsDue', () => {
  it('returns no skills when nothing is pending', () => {
    expect(getReviewsDue(freshProfile(), course, Date.now())).toEqual([])
  })

  it('returns a skill once its scheduled review is due', () => {
    const profile: PlayerProfile = {
      ...freshProfile(),
      skillStates: {
        'prompt-structure': {
          skillId: 'prompt-structure',
          difficulty: 1,
          reviewScheduledAt: 0,
          reviewSessionCountAtScheduling: 0,
        },
      },
    }
    const due = getReviewsDue(profile, course, 24 * 60 * 60 * 1000)
    expect(due.map((s) => s.id)).toContain('prompt-structure')
  })
})

describe('getRecentBadges', () => {
  it('orders badges by most recently earned first', () => {
    const profile: PlayerProfile = {
      ...freshProfile(),
      badgesEarned: { 'prompt-builder': 100, 'clean-signal': 200 },
    }
    expect(getRecentBadges(profile, 5)).toEqual(['clean-signal', 'prompt-builder'])
  })
})
