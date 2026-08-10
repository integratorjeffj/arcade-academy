import type { Course, GameMode, Level, PlayerProfile, Skill } from '../domain'
import { calculateMastery, isLevelUnlocked, isReviewDue, unlockRequirementText } from '../engine'
import { getChallengesForSkill } from '../content/registry'
import type { Challenge } from '../domain'

export function getSkillMastery(profile: PlayerProfile, skillId: string): number {
  const attemptsForSkill = profile.attempts.filter((a) => a.skillIds.includes(skillId))
  const bossForSkill = profile.bossAttempts
    .filter((b) => b.skillIds.includes(skillId))
    .reduce<(typeof profile.bossAttempts)[number] | undefined>(
      (latest, b) => (latest === undefined || b.timestamp > latest.timestamp ? b : latest),
      undefined,
    )
  return calculateMastery({ attemptsForSkill, mostRecentBossForSkill: bossForSkill })
}

export function getOverallMastery(profile: PlayerProfile, course: Course): number {
  const availableSkills = course.skills.filter((skill) => {
    const level = course.levels.find((l) => l.id === skill.levelId)
    return level?.status === 'available'
  })
  if (availableSkills.length === 0) return 0
  const total = availableSkills.reduce((sum, skill) => sum + getSkillMastery(profile, skill.id), 0)
  return Math.round((total / availableSkills.length) * 10) / 10
}

export interface LevelUnlockState {
  unlocked: boolean
  requirementText: string
}

export function getLevelUnlockState(
  profile: PlayerProfile,
  course: Course,
  level: Level,
): LevelUnlockState {
  const prerequisiteSkills = level.prerequisiteSkillIds.map(
    (id) => course.skills.find((s) => s.id === id)?.name ?? id,
  )
  const prerequisiteMasteries = level.prerequisiteSkillIds.map((id) => getSkillMastery(profile, id))
  const priorLevel = course.levels.find((l) => l.order === level.order - 1)
  const priorLevelHasBoss = priorLevel !== undefined && priorLevel.bossChallengeId !== null
  const priorLevelBossScore = priorLevel?.bossChallengeId
    ? profile.bossAttempts
        .filter((b) => b.bossChallengeId === priorLevel.bossChallengeId)
        .reduce<number | null>(
          (best, b) => (best === null || b.rubricScore > best ? b.rubricScore : best),
          null,
        )
    : null

  const unlocked = isLevelUnlocked({
    prerequisiteMasteries,
    priorLevelHasBoss,
    priorLevelBossScore,
  })

  const requirementText = unlockRequirementText({
    prerequisiteSkillNames: prerequisiteSkills,
    prerequisiteMasteries,
    priorLevelTitle: priorLevelHasBoss ? (priorLevel?.title ?? null) : null,
    priorLevelBossScore,
  })

  return { unlocked, requirementText }
}

export function getCurrentLevel(profile: PlayerProfile, course: Course): Level {
  const unlockedLevels = course.levels
    .filter((level) => getLevelUnlockState(profile, course, level).unlocked)
    .sort((a, b) => b.order - a.order)
  return unlockedLevels[0] ?? course.levels[0]
}

export function getSkillsForLevel(course: Course, level: Level): Skill[] {
  return course.skills.filter((skill) => level.skillIds.includes(skill.id))
}

export function pickRecommendedChallenge(
  profile: PlayerProfile,
  providerId: string,
  course: Course,
): Challenge | null {
  const currentLevel = getCurrentLevel(profile, course)
  const skills = getSkillsForLevel(course, currentLevel)

  for (const skill of skills) {
    const candidates = getChallengesForSkill(providerId, skill.id)
    if (candidates.length === 0) continue
    const currentDifficulty = profile.skillStates[skill.id]?.difficulty ?? 1
    const atDifficulty = candidates.find((c) => c.difficulty === currentDifficulty)
    const unattempted = candidates.find(
      (c) => !profile.attempts.some((a) => a.challengeId === c.id),
    )
    return atDifficulty ?? unattempted ?? candidates[0]
  }
  return null
}

export function getReviewsDue(profile: PlayerProfile, course: Course, now: number): Skill[] {
  const currentSessionCount = profile.sessionIds.length
  return course.skills.filter((skill) => {
    const state = profile.skillStates[skill.id]
    if (!state) return false
    return isReviewDue({ skillState: state, now, currentSessionCount })
  })
}

/** Best accuracy ever recorded for a game mode, as a whole percent, or null if never played. */
export function getBestAccuracyForGameMode(profile: PlayerProfile, gameMode: GameMode): number | null {
  const attempts = profile.attempts.filter((a) => a.gameMode === gameMode)
  if (attempts.length === 0) return null
  return Math.round(Math.max(...attempts.map((a) => a.accuracy)) * 100)
}

export function getRecentBadges(profile: PlayerProfile, count: number): string[] {
  return Object.entries(profile.badgesEarned)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([badgeId]) => badgeId)
}
