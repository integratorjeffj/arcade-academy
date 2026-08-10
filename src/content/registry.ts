import {
  bossChallengeSchema,
  challengeSchema,
  courseSchema,
  providerSchema,
  type BossChallenge,
  type Challenge,
  type Course,
  type Provider,
} from '../domain'

export interface ContentPack {
  provider: Provider
  course: Course
  challenges: Challenge[]
  bossChallenges: BossChallenge[]
}

const packs = new Map<string, ContentPack>()

/** Validates every piece of a content pack against its domain schema before registering it. */
export function registerContentPack(pack: ContentPack): void {
  const providerResult = providerSchema.safeParse(pack.provider)
  if (!providerResult.success) {
    throw new Error(`Invalid provider "${pack.provider.id}": ${providerResult.error.message}`)
  }

  const courseResult = courseSchema.safeParse(pack.course)
  if (!courseResult.success) {
    throw new Error(
      `Invalid course for provider "${pack.provider.id}": ${courseResult.error.message}`,
    )
  }

  for (const challenge of pack.challenges) {
    const result = challengeSchema.safeParse(challenge)
    if (!result.success) {
      throw new Error(`Invalid challenge "${challenge.id}": ${result.error.message}`)
    }
  }

  for (const boss of pack.bossChallenges) {
    const result = bossChallengeSchema.safeParse(boss)
    if (!result.success) {
      throw new Error(`Invalid boss challenge "${boss.id}": ${result.error.message}`)
    }
  }

  packs.set(pack.provider.id, pack)
}

export function getContentPack(providerId: string): ContentPack | undefined {
  return packs.get(providerId)
}

export function getAllProviders(): Provider[] {
  return [...packs.values()].map((pack) => pack.provider)
}

export function getCourse(providerId: string): Course | undefined {
  return packs.get(providerId)?.course
}

export function getChallengesForSkill(providerId: string, skillId: string): Challenge[] {
  const pack = packs.get(providerId)
  if (!pack) return []
  return pack.challenges.filter((challenge) => challenge.skillIds.includes(skillId))
}

export function getChallenge(providerId: string, challengeId: string): Challenge | undefined {
  return packs.get(providerId)?.challenges.find((c) => c.id === challengeId)
}

export function getBossChallenge(
  providerId: string,
  bossChallengeId: string,
): BossChallenge | undefined {
  return packs.get(providerId)?.bossChallenges.find((b) => b.id === bossChallengeId)
}

/** For badge evaluation: maps every registered boss challenge id to its provider id. */
export function getBossChallengeProviderMap(): Record<string, string> {
  const map: Record<string, string> = {}
  for (const pack of packs.values()) {
    for (const boss of pack.bossChallenges) {
      map[boss.id] = pack.provider.id
    }
  }
  return map
}

/** Test-only escape hatch to reset the module-level registry between test files. */
export function __resetRegistryForTests(): void {
  packs.clear()
}
