import { z } from 'zod'

export const difficultySchema = z.union([z.literal(1), z.literal(2), z.literal(3)])
export type Difficulty = z.infer<typeof difficultySchema>

export const gameModeSchema = z.enum(['prompt-stack', 'context-crossing', 'hallucination-defender'])
export type GameMode = z.infer<typeof gameModeSchema>

export const masteryBandSchema = z.enum([
  'exposed',
  'developing',
  'proficient',
  'strong',
  'mastered',
])
export type MasteryBand = z.infer<typeof masteryBandSchema>

export const providerStatusSchema = z.enum(['available', 'preview'])
export type ProviderStatus = z.infer<typeof providerStatusSchema>

/**
 * Feedback that satisfies the never-say-"wrong" rule: names the principle,
 * explains why the choice was weaker, and describes a stronger approach.
 * "What the player chose" is not part of content -- it is filled in at
 * runtime from the player's own decision.
 */
export const coachingSchema = z.object({
  principle: z.string().min(1),
  whyItMatters: z.string().min(1),
  strongerApproach: z.string().min(1),
})
export type Coaching = z.infer<typeof coachingSchema>
