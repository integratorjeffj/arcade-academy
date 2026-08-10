import { describe, expect, it } from 'vitest'
import type { Attempt } from '../domain'
import { nextDifficulty } from './difficulty'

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

describe('nextDifficulty', () => {
  it('holds with no attempts', () => {
    const decision = nextDifficulty({ currentDifficulty: 2, recentAttempts: [] })
    expect(decision).toEqual({ difficulty: 2, adjustment: 'hold', scheduleReview: false })
  })

  it('promotes when mean accuracy >= 0.85 and hints <= 1 across the window', () => {
    const attempts = [
      attempt({ accuracy: 0.9, hintsUsed: 0, timestamp: 1 }),
      attempt({ accuracy: 0.85, hintsUsed: 1, timestamp: 2 }),
      attempt({ accuracy: 0.9, hintsUsed: 0, timestamp: 3 }),
    ]
    const decision = nextDifficulty({ currentDifficulty: 1, recentAttempts: attempts })
    expect(decision).toEqual({ difficulty: 2, adjustment: 'promote', scheduleReview: false })
  })

  it('caps promotion at difficulty 3', () => {
    const attempts = [attempt({ accuracy: 1, hintsUsed: 0, timestamp: 1 })]
    const decision = nextDifficulty({ currentDifficulty: 3, recentAttempts: attempts })
    expect(decision.difficulty).toBe(3)
  })

  it('does not promote when hints across the window exceed 1', () => {
    const attempts = [
      attempt({ accuracy: 0.9, hintsUsed: 1, timestamp: 1 }),
      attempt({ accuracy: 0.9, hintsUsed: 1, timestamp: 2 }),
    ]
    const decision = nextDifficulty({ currentDifficulty: 1, recentAttempts: attempts })
    expect(decision.adjustment).toBe('hold')
  })

  it('demotes and schedules a review when mean accuracy < 0.55', () => {
    const attempts = [
      attempt({ accuracy: 0.4, timestamp: 1 }),
      attempt({ accuracy: 0.5, timestamp: 2 }),
    ]
    const decision = nextDifficulty({ currentDifficulty: 2, recentAttempts: attempts })
    expect(decision).toEqual({ difficulty: 1, adjustment: 'demote', scheduleReview: true })
  })

  it('floors demotion at difficulty 1', () => {
    const attempts = [attempt({ accuracy: 0.1, timestamp: 1 })]
    const decision = nextDifficulty({ currentDifficulty: 1, recentAttempts: attempts })
    expect(decision.difficulty).toBe(1)
    expect(decision.adjustment).toBe('demote')
  })

  it('holds for accuracy in the middle band', () => {
    const attempts = [attempt({ accuracy: 0.7, hintsUsed: 0, timestamp: 1 })]
    const decision = nextDifficulty({ currentDifficulty: 2, recentAttempts: attempts })
    expect(decision).toEqual({ difficulty: 2, adjustment: 'hold', scheduleReview: false })
  })

  it('only considers the last 3 attempts in the window', () => {
    const attempts = [
      attempt({ accuracy: 0, timestamp: 1 }),
      attempt({ accuracy: 0, timestamp: 2 }),
      attempt({ accuracy: 0.9, hintsUsed: 0, timestamp: 3 }),
      attempt({ accuracy: 0.9, hintsUsed: 0, timestamp: 4 }),
      attempt({ accuracy: 0.9, hintsUsed: 0, timestamp: 5 }),
    ]
    const decision = nextDifficulty({ currentDifficulty: 1, recentAttempts: attempts })
    expect(decision.adjustment).toBe('promote')
  })
})
