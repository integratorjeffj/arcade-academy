import type { Difficulty } from '../domain'

export const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = {
  1: 1.0,
  2: 1.5,
  3: 2.0,
}

export const FIRST_COMPLETION_BONUS = 25

export interface ChallengeXpInput {
  difficulty: Difficulty
  accuracy: number
  hintsUsed: number
  isFirstCompletion: boolean
}

/**
 * challengeXP = round(50 * difficultyMultiplier + 40 * accuracy) - 10 * hintsUsed
 * plus a one-time first-completion bonus. XP floors at 0 and never decreases.
 */
export function calculateChallengeXp(input: ChallengeXpInput): number {
  const base = Math.round(50 * DIFFICULTY_MULTIPLIER[input.difficulty] + 40 * input.accuracy)
  const withHints = base - 10 * input.hintsUsed
  const withBonus = withHints + (input.isFirstCompletion ? FIRST_COMPLETION_BONUS : 0)
  return Math.max(0, withBonus)
}

export interface BossXpInput {
  difficulty: Difficulty
  rubricScore: number
}

/** bossChallengeXP = round(150 * difficultyMultiplier * rubricScore) */
export function calculateBossXp(input: BossXpInput): number {
  const raw = Math.round(150 * DIFFICULTY_MULTIPLIER[input.difficulty] * input.rubricScore)
  return Math.max(0, raw)
}
