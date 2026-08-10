import { z } from 'zod'
import { difficultySchema, gameModeSchema } from './common'

export const badgeCriteriaSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('challengeCount'),
    gameMode: gameModeSchema,
    minDifficulty: difficultySchema,
    count: z.number().int().positive(),
  }),
  z.object({
    type: z.literal('perfectRun'),
    gameMode: gameModeSchema,
  }),
  z.object({
    type: z.literal('errorRateThreshold'),
    gameMode: gameModeSchema,
    maxFalsePositiveRate: z.number().min(0).max(1),
    maxFalseNegativeRate: z.number().min(0).max(1),
  }),
  z.object({
    type: z.literal('difficultyNoHints'),
    difficulty: difficultySchema,
  }),
  z.object({
    type: z.literal('retryImprovement'),
    minAccuracyDeltaPoints: z.number().positive(),
  }),
  z.object({
    type: z.literal('bossPass'),
    minScore: z.number().min(0).max(1),
  }),
  z.object({
    type: z.literal('providerBossComplete'),
    providerId: z.string().min(1),
  }),
  z.object({
    type: z.literal('locked'),
    reason: z.string().min(1),
  }),
])
export type BadgeCriteria = z.infer<typeof badgeCriteriaSchema>

export const badgeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  criteria: badgeCriteriaSchema,
  icon: z.string().min(1),
  providerId: z.string().min(1).optional(),
})
export type Badge = z.infer<typeof badgeSchema>
