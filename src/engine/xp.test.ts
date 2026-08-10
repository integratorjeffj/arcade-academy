import { describe, expect, it } from 'vitest'
import { calculateBossXp, calculateChallengeXp } from './xp'

describe('calculateChallengeXp', () => {
  it.each([
    // difficulty, accuracy, hints, firstCompletion, expected
    [1, 1.0, 0, false, 90], // round(50*1.0 + 40*1.0) = 90
    [2, 1.0, 0, false, 115], // round(50*1.5 + 40*1.0) = 115
    [3, 1.0, 0, false, 140], // round(50*2.0 + 40*1.0) = 140
    [1, 0.5, 0, false, 70], // round(50 + 20) = 70
    [1, 0, 0, false, 50], // round(50 + 0) = 50
    [1, 1.0, 2, false, 70], // 90 - 20
    [1, 1.0, 0, true, 115], // 90 + 25 bonus
    [3, 1.0, 3, true, 135], // 140 - 30 + 25
  ] as const)(
    'difficulty=%s accuracy=%s hints=%s firstCompletion=%s -> %s',
    (difficulty, accuracy, hintsUsed, isFirstCompletion, expected) => {
      expect(calculateChallengeXp({ difficulty, accuracy, hintsUsed, isFirstCompletion })).toBe(
        expected,
      )
    },
  )

  it('floors at 0 when hints outweigh the base award', () => {
    const xp = calculateChallengeXp({
      difficulty: 1,
      accuracy: 0,
      hintsUsed: 10,
      isFirstCompletion: false,
    })
    expect(xp).toBe(0)
  })

  it('never returns a negative value regardless of inputs', () => {
    const xp = calculateChallengeXp({
      difficulty: 1,
      accuracy: 0,
      hintsUsed: 100,
      isFirstCompletion: false,
    })
    expect(xp).toBeGreaterThanOrEqual(0)
  })
})

describe('calculateBossXp', () => {
  it.each([
    [1, 1.0, 150],
    [2, 1.0, 225],
    [3, 1.0, 300],
    [3, 0.7, 210], // round(150*2.0*0.7) = 210
    [1, 0, 0],
  ] as const)('difficulty=%s rubricScore=%s -> %s', (difficulty, rubricScore, expected) => {
    expect(calculateBossXp({ difficulty, rubricScore })).toBe(expected)
  })

  it('floors at 0', () => {
    expect(calculateBossXp({ difficulty: 1, rubricScore: 0 })).toBe(0)
  })
})
