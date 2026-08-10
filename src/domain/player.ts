import { z } from 'zod'
import { difficultySchema, gameModeSchema } from './common'

export const PLAYER_SCHEMA_VERSION = 1

export const attemptSchema = z.object({
  challengeId: z.string().min(1),
  skillIds: z.array(z.string().min(1)),
  gameMode: gameModeSchema,
  difficulty: difficultySchema,
  accuracy: z.number().min(0).max(1),
  hintsUsed: z.number().int().min(0),
  timestamp: z.number(),
  sessionId: z.string().min(1),
  isDelayedReview: z.boolean(),
  falsePositiveRate: z.number().min(0).max(1).nullable(),
  falseNegativeRate: z.number().min(0).max(1).nullable(),
})
export type Attempt = z.infer<typeof attemptSchema>

export const bossAttemptSchema = z.object({
  bossChallengeId: z.string().min(1),
  levelId: z.string().min(1),
  skillIds: z.array(z.string().min(1)),
  difficulty: difficultySchema,
  rubricScore: z.number().min(0).max(1),
  timestamp: z.number(),
})
export type BossAttempt = z.infer<typeof bossAttemptSchema>

export const skillStateSchema = z.object({
  skillId: z.string().min(1),
  difficulty: difficultySchema,
  // A spaced review is pending after a demotion. It becomes due at whichever
  // comes first: 24 hours elapsed, or 2 more sessions started. Both fields
  // are null when no review is pending.
  reviewScheduledAt: z.number().nullable(),
  reviewSessionCountAtScheduling: z.number().int().min(0).nullable(),
})
export type SkillState = z.infer<typeof skillStateSchema>

export const playerSettingsSchema = z.object({
  untimedMode: z.boolean(),
  reducedMotion: z.boolean(),
  muted: z.boolean(),
  highContrast: z.boolean(),
})
export type PlayerSettings = z.infer<typeof playerSettingsSchema>

export const playerProfileSchema = z.object({
  schemaVersion: z.literal(PLAYER_SCHEMA_VERSION),
  playerId: z.string().min(1),
  displayName: z.string().min(1).nullable(),
  createdAt: z.number(),
  providerId: z.string().min(1),
  totalXp: z.number().min(0),
  attempts: z.array(attemptSchema),
  bossAttempts: z.array(bossAttemptSchema),
  skillStates: z.record(z.string(), skillStateSchema),
  badgesEarned: z.record(z.string(), z.number()),
  settings: playerSettingsSchema,
  sessionIds: z.array(z.string().min(1)),
})
export type PlayerProfile = z.infer<typeof playerProfileSchema>

export function createPlayerProfile(params: {
  playerId: string
  displayName: string | null
  providerId: string
  sessionId: string
  now?: number
}): PlayerProfile {
  const now = params.now ?? Date.now()
  return {
    schemaVersion: PLAYER_SCHEMA_VERSION,
    playerId: params.playerId,
    displayName: params.displayName,
    createdAt: now,
    providerId: params.providerId,
    totalXp: 0,
    attempts: [],
    bossAttempts: [],
    skillStates: {},
    badgesEarned: {},
    settings: {
      untimedMode: false,
      reducedMotion: false,
      muted: true,
      highContrast: false,
    },
    sessionIds: [params.sessionId],
  }
}
