import type { Attempt, BossAttempt, MasteryBand } from '../domain'

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function lastN<T>(items: T[], n: number): T[] {
  return [...items].sort((a, b) => timestampOf(a) - timestampOf(b)).slice(-n)
}

function timestampOf(item: unknown): number {
  return (item as { timestamp: number }).timestamp
}

/** Mean accuracy across the last 5 attempts on the skill, 0 to 1. */
export function computeAccuracyScore(last5Attempts: Attempt[]): number {
  if (last5Attempts.length === 0) return 0
  const sum = last5Attempts.reduce((total, attempt) => total + attempt.accuracy, 0)
  return sum / last5Attempts.length
}

/**
 * Highest difficulty tier ever cleared (accuracy >= 0.8) for this skill,
 * divided by 3. Considers full skill history, not just the last 5 attempts,
 * so it reflects demonstrated ceiling rather than recent grinding.
 */
export function computeDifficultyScore(allAttemptsForSkill: Attempt[]): number {
  const cleared = allAttemptsForSkill.filter((attempt) => attempt.accuracy >= 0.8)
  if (cleared.length === 0) return 0
  const highest = Math.max(...cleared.map((attempt) => attempt.difficulty))
  return highest / 3
}

/**
 * 1.0 if a delayed review ever passed (accuracy >= 0.8), 0.5 if a delayed
 * review was attempted but never passed, 0 if never attempted.
 */
export function computeRetentionScore(allAttemptsForSkill: Attempt[]): number {
  const delayedReviews = allAttemptsForSkill.filter((attempt) => attempt.isDelayedReview)
  if (delayedReviews.length === 0) return 0
  const passed = delayedReviews.some((attempt) => attempt.accuracy >= 0.8)
  return passed ? 1.0 : 0.5
}

/** Rubric score of the most recent boss challenge covering this skill, 0 if never attempted. */
export function computeTransferScore(mostRecentBossForSkill: BossAttempt | undefined): number {
  return mostRecentBossForSkill ? mostRecentBossForSkill.rubricScore : 0
}

/** independence = clamp(1 - 0.05 * hintsUsedAcrossLast5, 0.70, 1.00) */
export function computeIndependence(last5Attempts: Attempt[]): number {
  const hintsUsedAcrossLast5 = last5Attempts.reduce(
    (total, attempt) => total + attempt.hintsUsed,
    0,
  )
  return clamp(1 - 0.05 * hintsUsedAcrossLast5, 0.7, 1.0)
}

export interface MasteryComponents {
  accuracyScore: number
  difficultyScore: number
  retentionScore: number
  transferScore: number
  independence: number
}

export function computeMasteryComponents(params: {
  attemptsForSkill: Attempt[]
  mostRecentBossForSkill?: BossAttempt
}): MasteryComponents {
  const last5 = lastN(params.attemptsForSkill, 5)
  return {
    accuracyScore: computeAccuracyScore(last5),
    difficultyScore: computeDifficultyScore(params.attemptsForSkill),
    retentionScore: computeRetentionScore(params.attemptsForSkill),
    transferScore: computeTransferScore(params.mostRecentBossForSkill),
    independence: computeIndependence(last5),
  }
}

/**
 * mastery = 100 * independence * (
 *     0.40 * accuracyScore + 0.25 * difficultyScore
 *   + 0.20 * retentionScore + 0.15 * transferScore
 * )
 * Rounded to 1 decimal place.
 */
export function calculateMastery(params: {
  attemptsForSkill: Attempt[]
  mostRecentBossForSkill?: BossAttempt
}): number {
  if (params.attemptsForSkill.length === 0) return 0
  const c = computeMasteryComponents(params)
  const raw =
    100 *
    c.independence *
    (0.4 * c.accuracyScore +
      0.25 * c.difficultyScore +
      0.2 * c.retentionScore +
      0.15 * c.transferScore)
  return Math.round(raw * 10) / 10
}

export function masteryBand(mastery: number): MasteryBand {
  if (mastery >= 90) return 'mastered'
  if (mastery >= 75) return 'strong'
  if (mastery >= 50) return 'proficient'
  if (mastery >= 25) return 'developing'
  return 'exposed'
}

export const MASTERY_BAND_LABEL: Record<MasteryBand, string> = {
  exposed: 'Exposed',
  developing: 'Developing',
  proficient: 'Proficient',
  strong: 'Strong',
  mastered: 'Mastered',
}
