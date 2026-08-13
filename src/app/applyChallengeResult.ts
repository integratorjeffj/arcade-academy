import type { Attempt, ChallengeResult, PlayerProfile } from '../domain'
import {
  calculateChallengeXp,
  calculateLevel,
  calculateMastery,
  clearSpacedReview,
  evaluateBadgeCriteria,
  isDelayedReview,
  nextDifficulty,
  scheduleSpacedReview,
  type DifficultyDecision,
} from '../engine'
import { badges as allBadges } from '../content/badges'

export const ATTEMPTS_HISTORY_CAP = 300

export interface SkillMasteryChange {
  skillId: string
  previousMastery: number
  newMastery: number
}

export interface SkillDifficultyChange {
  skillId: string
  decision: DifficultyDecision
}

export interface ChallengeOutcome {
  isFirstCompletion: boolean
  xpAwarded: number
  previousLevel: number
  newLevel: number
  masteryChanges: SkillMasteryChange[]
  difficultyChanges: SkillDifficultyChange[]
  badgesEarned: string[]
  /** Best accuracy for this game mode before this run, or null if this is the first attempt at it. */
  previousBestAccuracyForGameMode: number | null
}

function mostRecentAttempt(attempts: Attempt[], skillId: string): Attempt | null {
  const matching = attempts.filter((a) => a.skillIds.includes(skillId))
  if (matching.length === 0) return null
  return matching.reduce((latest, a) => (a.timestamp > latest.timestamp ? a : latest))
}

function mostRecentBossForSkill(profile: PlayerProfile, skillId: string) {
  const matching = profile.bossAttempts.filter((b) => b.skillIds.includes(skillId))
  if (matching.length === 0) return undefined
  return matching.reduce((latest, b) => (b.timestamp > latest.timestamp ? b : latest))
}

export function applyChallengeResult(params: {
  profile: PlayerProfile
  result: ChallengeResult
  sessionId: string
  now: number
  bossChallengeProviderId: Record<string, string>
}): { profile: PlayerProfile; outcome: ChallengeOutcome } {
  const { result, sessionId, now, bossChallengeProviderId } = params
  const primarySkillId = result.skillIds[0]

  const isFirstCompletion = !params.profile.attempts.some(
    (a) => a.challengeId === result.challengeId,
  )
  const previousAttemptForPrimarySkill = mostRecentAttempt(params.profile.attempts, primarySkillId)

  const priorAttemptsForGameMode = params.profile.attempts.filter(
    (a) => a.gameMode === result.gameMode,
  )
  const previousBestAccuracyForGameMode =
    priorAttemptsForGameMode.length === 0
      ? null
      : Math.max(...priorAttemptsForGameMode.map((a) => a.accuracy))

  const totalClaims = result.decisions.length || 1
  const newAttempt: Attempt = {
    challengeId: result.challengeId,
    skillIds: result.skillIds,
    gameMode: result.gameMode,
    difficulty: result.difficulty,
    accuracy: result.accuracy,
    hintsUsed: result.hintsUsed,
    timestamp: now,
    sessionId,
    isDelayedReview: isDelayedReview({
      previousAttempt: previousAttemptForPrimarySkill,
      newAttempt: { timestamp: now, sessionId },
    }),
    falsePositiveRate:
      result.falsePositives !== undefined ? result.falsePositives / totalClaims : null,
    falseNegativeRate:
      result.falseNegatives !== undefined ? result.falseNegatives / totalClaims : null,
  }

  const attempts = [...params.profile.attempts, newAttempt].slice(-ATTEMPTS_HISTORY_CAP)

  const baseXp = calculateChallengeXp({
    difficulty: result.difficulty,
    accuracy: result.accuracy,
    hintsUsed: result.hintsUsed,
    isFirstCompletion,
  })
  const xpAwarded = Math.max(0, baseXp + (result.bonusXp ?? 0))
  const previousLevel = calculateLevel(params.profile.totalXp)
  const totalXp = params.profile.totalXp + xpAwarded
  const newLevel = calculateLevel(totalXp)

  const masteryChanges: SkillMasteryChange[] = []
  const difficultyChanges: SkillDifficultyChange[] = []
  const skillStates = { ...params.profile.skillStates }

  for (const skillId of result.skillIds) {
    const attemptsBefore = params.profile.attempts.filter((a) => a.skillIds.includes(skillId))
    const attemptsAfter = attempts.filter((a) => a.skillIds.includes(skillId))
    const bossForSkill = mostRecentBossForSkill(params.profile, skillId)

    const previousMastery = calculateMastery({
      attemptsForSkill: attemptsBefore,
      mostRecentBossForSkill: bossForSkill,
    })
    const newMastery = calculateMastery({
      attemptsForSkill: attemptsAfter,
      mostRecentBossForSkill: bossForSkill,
    })
    masteryChanges.push({ skillId, previousMastery, newMastery })

    const currentState = skillStates[skillId] ?? {
      skillId,
      difficulty: result.difficulty,
      reviewScheduledAt: null,
      reviewSessionCountAtScheduling: null,
    }

    const decision = nextDifficulty({
      currentDifficulty: currentState.difficulty,
      recentAttempts: attemptsAfter,
    })
    difficultyChanges.push({ skillId, decision })

    let nextState = { ...currentState, difficulty: decision.difficulty }
    if (newAttempt.isDelayedReview && newAttempt.accuracy >= 0.8) {
      nextState = { ...nextState, ...clearSpacedReview() }
    }
    if (decision.scheduleReview) {
      nextState = {
        ...nextState,
        ...scheduleSpacedReview({
          scheduledAt: now,
          sessionCountAtScheduling: params.profile.sessionIds.length,
        }),
      }
    }
    skillStates[skillId] = nextState
  }

  const badgesEarned: string[] = []
  const badgesEarnedMap = { ...params.profile.badgesEarned }
  const badgeContext = {
    attempts,
    bossAttempts: params.profile.bossAttempts,
    bossChallengeProviderId,
  }
  for (const badge of allBadges) {
    if (badgesEarnedMap[badge.id] !== undefined) continue
    if (evaluateBadgeCriteria(badge.criteria, badgeContext)) {
      badgesEarnedMap[badge.id] = now
      badgesEarned.push(badge.id)
    }
  }

  const profile: PlayerProfile = {
    ...params.profile,
    attempts,
    totalXp,
    skillStates,
    badgesEarned: badgesEarnedMap,
  }

  return {
    profile,
    outcome: {
      isFirstCompletion,
      xpAwarded,
      previousLevel,
      newLevel,
      masteryChanges,
      difficultyChanges,
      badgesEarned,
      previousBestAccuracyForGameMode,
    },
  }
}
