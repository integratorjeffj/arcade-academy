import type { BossAttempt, BossResult, PlayerProfile } from '../domain'
import { calculateBossXp, calculateLevel, calculateMastery, evaluateBadgeCriteria } from '../engine'
import { badges as allBadges } from '../content/badges'
import { ATTEMPTS_HISTORY_CAP, type SkillMasteryChange } from './applyChallengeResult'

export interface BossOutcome {
  xpAwarded: number
  previousLevel: number
  newLevel: number
  masteryChanges: SkillMasteryChange[]
  badgesEarned: string[]
}

export function applyBossResult(params: {
  profile: PlayerProfile
  result: BossResult
  now: number
  bossChallengeProviderId: Record<string, string>
}): { profile: PlayerProfile; outcome: BossOutcome } {
  const { result, now, bossChallengeProviderId } = params

  const newBossAttempt: BossAttempt = {
    bossChallengeId: result.bossChallengeId,
    levelId: result.levelId,
    skillIds: result.skillIds,
    difficulty: result.difficulty,
    rubricScore: result.rubricScore,
    timestamp: now,
  }
  const bossAttempts = [...params.profile.bossAttempts, newBossAttempt].slice(-ATTEMPTS_HISTORY_CAP)

  const xpAwarded = calculateBossXp({
    difficulty: result.difficulty,
    rubricScore: result.rubricScore,
  })
  const previousLevel = calculateLevel(params.profile.totalXp)
  const totalXp = params.profile.totalXp + xpAwarded
  const newLevel = calculateLevel(totalXp)

  const masteryChanges: SkillMasteryChange[] = result.skillIds.map((skillId) => {
    const attemptsForSkill = params.profile.attempts.filter((a) => a.skillIds.includes(skillId))
    const previousBossForSkill = params.profile.bossAttempts
      .filter((b) => b.skillIds.includes(skillId))
      .reduce<BossAttempt | undefined>(
        (latest, b) => (latest === undefined || b.timestamp > latest.timestamp ? b : latest),
        undefined,
      )
    const previousMastery = calculateMastery({
      attemptsForSkill,
      mostRecentBossForSkill: previousBossForSkill,
    })
    const newMastery = calculateMastery({
      attemptsForSkill,
      mostRecentBossForSkill: newBossAttempt,
    })
    return { skillId, previousMastery, newMastery }
  })

  const badgesEarned: string[] = []
  const badgesEarnedMap = { ...params.profile.badgesEarned }
  const badgeContext = { attempts: params.profile.attempts, bossAttempts, bossChallengeProviderId }
  for (const badge of allBadges) {
    if (badgesEarnedMap[badge.id] !== undefined) continue
    if (evaluateBadgeCriteria(badge.criteria, badgeContext)) {
      badgesEarnedMap[badge.id] = now
      badgesEarned.push(badge.id)
    }
  }

  const profile: PlayerProfile = {
    ...params.profile,
    bossAttempts,
    totalXp,
    badgesEarned: badgesEarnedMap,
  }

  return { profile, outcome: { xpAwarded, previousLevel, newLevel, masteryChanges, badgesEarned } }
}
