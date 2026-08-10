import type { Attempt, Difficulty } from '../domain'

export type DifficultyAdjustment = 'promote' | 'demote' | 'hold'

export interface DifficultyDecision {
  difficulty: Difficulty
  adjustment: DifficultyAdjustment
  scheduleReview: boolean
}

/**
 * Deterministic ladder over the rolling window of the last 3 attempts on
 * a skill (at most 3; fewer attempts just use what exists and hold).
 * - mean accuracy >= 0.85 and hints used <= 1 across the window: promote (capped at 3)
 * - mean accuracy < 0.55: demote (floored at 1), and schedule a spaced review
 * - otherwise: hold
 */
export function nextDifficulty(params: {
  currentDifficulty: Difficulty
  recentAttempts: Attempt[]
}): DifficultyDecision {
  const window = [...params.recentAttempts].sort((a, b) => a.timestamp - b.timestamp).slice(-3)

  if (window.length === 0) {
    return { difficulty: params.currentDifficulty, adjustment: 'hold', scheduleReview: false }
  }

  const meanAccuracy = window.reduce((sum, a) => sum + a.accuracy, 0) / window.length
  const hintsUsed = window.reduce((sum, a) => sum + a.hintsUsed, 0)

  if (meanAccuracy >= 0.85 && hintsUsed <= 1) {
    const promoted = Math.min(3, params.currentDifficulty + 1) as Difficulty
    return { difficulty: promoted, adjustment: 'promote', scheduleReview: false }
  }

  if (meanAccuracy < 0.55) {
    const demoted = Math.max(1, params.currentDifficulty - 1) as Difficulty
    return { difficulty: demoted, adjustment: 'demote', scheduleReview: true }
  }

  return { difficulty: params.currentDifficulty, adjustment: 'hold', scheduleReview: false }
}
