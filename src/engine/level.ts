/**
 * level = floor(sqrt(totalXP / 100)) + 1
 * Thresholds: L1@0, L2@100, L3@400, L4@900, L5@1600, L6@2500.
 * Levels are cosmetic progression only; they do not unlock content.
 */
export function calculateLevel(totalXp: number): number {
  return Math.floor(Math.sqrt(totalXp / 100)) + 1
}

/** XP required to reach a given level, inverse of calculateLevel. */
export function xpForLevel(level: number): number {
  return 100 * (level - 1) ** 2
}

export function xpToNextLevel(totalXp: number): number {
  const currentLevel = calculateLevel(totalXp)
  return xpForLevel(currentLevel + 1) - totalXp
}
