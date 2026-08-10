export const MASTERY_UNLOCK_THRESHOLD = 60
export const BOSS_UNLOCK_THRESHOLD = 0.7

/**
 * A level unlocks when every prerequisite skill is at mastery 60 or higher
 * AND the prior level's boss challenge scored 70 percent or higher.
 * `priorLevelHasBoss` is false when the prior level has no boss challenge at
 * all (including Level 1, which has no prior level), which makes the boss
 * clause vacuously true. When it's true, a null `priorLevelBossScore` means
 * the boss challenge exists but has not been attempted yet, so the clause
 * fails.
 */
export function isLevelUnlocked(params: {
  prerequisiteMasteries: number[]
  priorLevelHasBoss: boolean
  priorLevelBossScore: number | null
}): boolean {
  const prerequisitesMet = params.prerequisiteMasteries.every((m) => m >= MASTERY_UNLOCK_THRESHOLD)
  const bossMet =
    !params.priorLevelHasBoss ||
    (params.priorLevelBossScore !== null && params.priorLevelBossScore >= BOSS_UNLOCK_THRESHOLD)
  return prerequisitesMet && bossMet
}

/** Human-readable statement of what's missing, for the "locked" progression map copy. */
export function unlockRequirementText(params: {
  prerequisiteSkillNames: string[]
  prerequisiteMasteries: number[]
  priorLevelTitle: string | null
  priorLevelBossScore: number | null
}): string {
  const missingSkills = params.prerequisiteSkillNames.filter(
    (_, index) => params.prerequisiteMasteries[index] < MASTERY_UNLOCK_THRESHOLD,
  )
  const parts: string[] = []
  if (missingSkills.length > 0) {
    parts.push(`Reach mastery 60 in ${missingSkills.join(', ')}`)
  }
  if (
    params.priorLevelTitle !== null &&
    (params.priorLevelBossScore === null || params.priorLevelBossScore < BOSS_UNLOCK_THRESHOLD)
  ) {
    parts.push(`Score 70 percent or higher on the ${params.priorLevelTitle} boss challenge`)
  }
  if (parts.length === 0) return 'Unlocked.'
  return parts.join('. ') + '.'
}
