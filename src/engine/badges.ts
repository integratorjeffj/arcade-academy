import type { Attempt, BadgeCriteria, BossAttempt } from '../domain'

export interface BadgeEvaluationContext {
  attempts: Attempt[]
  bossAttempts: BossAttempt[]
  /** bossChallengeId -> providerId, supplied by the caller so this stays decoupled from content. */
  bossChallengeProviderId: Record<string, string>
}

export function evaluateBadgeCriteria(
  criteria: BadgeCriteria,
  ctx: BadgeEvaluationContext,
): boolean {
  switch (criteria.type) {
    case 'challengeCount': {
      const qualifying = ctx.attempts.filter(
        (a) => a.gameMode === criteria.gameMode && a.difficulty >= criteria.minDifficulty,
      )
      const distinctChallengeIds = new Set(qualifying.map((a) => a.challengeId))
      return distinctChallengeIds.size >= criteria.count
    }
    case 'perfectRun':
      return ctx.attempts.some((a) => a.gameMode === criteria.gameMode && a.accuracy === 1)
    case 'errorRateThreshold':
      return ctx.attempts.some(
        (a) =>
          a.gameMode === criteria.gameMode &&
          a.falsePositiveRate !== null &&
          a.falseNegativeRate !== null &&
          a.falsePositiveRate < criteria.maxFalsePositiveRate &&
          a.falseNegativeRate < criteria.maxFalseNegativeRate,
      )
    case 'difficultyNoHints':
      return ctx.attempts.some((a) => a.difficulty === criteria.difficulty && a.hintsUsed === 0)
    case 'retryImprovement':
      return hasRetryImprovement(ctx.attempts, criteria.minAccuracyDeltaPoints)
    case 'bossPass':
      return ctx.bossAttempts.some((b) => b.rubricScore >= criteria.minScore)
    case 'providerBossComplete':
      return ctx.bossAttempts.some(
        (b) => ctx.bossChallengeProviderId[b.bossChallengeId] === criteria.providerId,
      )
    case 'locked':
      return false
  }
}

function hasRetryImprovement(attempts: Attempt[], minDelta: number): boolean {
  const byChallengeId = new Map<string, Attempt[]>()
  for (const attempt of attempts) {
    const list = byChallengeId.get(attempt.challengeId) ?? []
    list.push(attempt)
    byChallengeId.set(attempt.challengeId, list)
  }
  for (const list of byChallengeId.values()) {
    const sorted = [...list].sort((a, b) => a.timestamp - b.timestamp)
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].accuracy - sorted[i - 1].accuracy >= minDelta) return true
    }
  }
  return false
}
