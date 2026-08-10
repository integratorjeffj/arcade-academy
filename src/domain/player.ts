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
  reviewDueAt: z.number().nullable(),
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
