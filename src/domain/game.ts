import { z } from 'zod'
import { coachingSchema, difficultySchema, gameModeSchema } from './common'

// ---------------------------------------------------------------------------
// Game 1: Prompt Stack
// ---------------------------------------------------------------------------

export const promptSlotSchema = z.enum([
  'objective',
  'context',
  'sourceMaterial',
  'constraints',
  'examples',
  'outputFormat',
  'qualityCriteria',
  'discard',
])
export type PromptSlot = z.infer<typeof promptSlotSchema>

export const promptTokenSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  text: z.string().min(1),
  correctSlot: promptSlotSchema,
  isVerbosityPadding: z.boolean().default(false),
  coaching: coachingSchema,
})
export type PromptToken = z.infer<typeof promptTokenSchema>

export const promptStackPayloadSchema = z.object({
  scenario: z.string().min(1),
  tokens: z.array(promptTokenSchema).min(1),
})
export type PromptStackPayload = z.infer<typeof promptStackPayloadSchema>

// ---------------------------------------------------------------------------
// Game 2: Context Crossing
// ---------------------------------------------------------------------------

export const laneTypeSchema = z.enum([
  'informationClassification',
  'verifyBeforeUse',
  'clarifyVsAssume',
  'addMissingContext',
  'chooseTool',
  'obtainApproval',
  'checkSources',
])
export type LaneType = z.infer<typeof laneTypeSchema>

export const laneOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  consequence: z.string().min(1),
  correct: z.boolean(),
})
export type LaneOption = z.infer<typeof laneOptionSchema>

export const laneSchema = z
  .object({
    id: z.string().min(1),
    type: laneTypeSchema,
    prompt: z.string().min(1),
    options: z.array(laneOptionSchema).min(3).max(4),
    coaching: coachingSchema,
  })
  .refine((lane) => lane.options.some((option) => option.correct), {
    message: 'Every lane must have at least one correct option',
  })
  .refine(
    (lane) =>
      lane.type !== 'informationClassification' ||
      lane.options.every((option) => option.consequence.includes('EMPLOYER_POLICY_PLACEHOLDER')),
    {
      message: 'Information classification lane options must reference EMPLOYER_POLICY_PLACEHOLDER',
    },
  )
export type Lane = z.infer<typeof laneSchema>

export const contextCrossingPayloadSchema = z.object({
  taskDescription: z.string().min(1),
  lanes: z.array(laneSchema).min(1),
})
export type ContextCrossingPayload = z.infer<typeof contextCrossingPayloadSchema>

// ---------------------------------------------------------------------------
// Game 3: Hallucination Defender
// ---------------------------------------------------------------------------

export const claimCategorySchema = z.enum([
  'supported',
  'needsVerification',
  'unsupported',
  'opinion',
])
export type ClaimCategory = z.infer<typeof claimCategorySchema>

export const claimSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  correctCategories: z.array(claimCategorySchema).min(1),
  coaching: coachingSchema,
})
export type Claim = z.infer<typeof claimSchema>

export const hallucinationDefenderPayloadSchema = z.object({
  workProductSummary: z.string().min(1),
  claims: z.array(claimSchema).min(1),
})
export type HallucinationDefenderPayload = z.infer<typeof hallucinationDefenderPayloadSchema>

// ---------------------------------------------------------------------------
// Challenge (union over the three games)
// ---------------------------------------------------------------------------

export const challengeSchema = z.discriminatedUnion('gameMode', [
  z.object({
    id: z.string().min(1),
    skillIds: z.array(z.string().min(1)).min(1),
    gameMode: z.literal('prompt-stack'),
    difficulty: difficultySchema,
    payload: promptStackPayloadSchema,
  }),
  z.object({
    id: z.string().min(1),
    skillIds: z.array(z.string().min(1)).min(1),
    gameMode: z.literal('context-crossing'),
    difficulty: difficultySchema,
    payload: contextCrossingPayloadSchema,
  }),
  z.object({
    id: z.string().min(1),
    skillIds: z.array(z.string().min(1)).min(1),
    gameMode: z.literal('hallucination-defender'),
    difficulty: difficultySchema,
    payload: hallucinationDefenderPayloadSchema,
  }),
])
export type Challenge = z.infer<typeof challengeSchema>

// ---------------------------------------------------------------------------
// Result contract shared by every game reducer
// ---------------------------------------------------------------------------

export const decisionRecordSchema = z.object({
  itemId: z.string().min(1),
  chosenLabel: z.string().min(1),
  chosenValue: z.string().min(1),
  correctValues: z.array(z.string().min(1)).min(1),
  correct: z.boolean(),
  principle: z.string().min(1),
  whyItMatters: z.string().min(1),
  strongerApproach: z.string().min(1),
})
export type DecisionRecord = z.infer<typeof decisionRecordSchema>

export const challengeResultSchema = z.object({
  challengeId: z.string().min(1),
  skillIds: z.array(z.string().min(1)),
  gameMode: gameModeSchema,
  difficulty: difficultySchema,
  accuracy: z.number().min(0).max(1),
  hintsUsed: z.number().int().min(0),
  durationMs: z.number().min(0),
  decisions: z.array(decisionRecordSchema),
  falsePositives: z.number().int().min(0).optional(),
  falseNegatives: z.number().int().min(0).optional(),
  /** Game-specific XP-only bonus (e.g. Prompt Stack's structure bonus). Never affects accuracy. */
  bonusXp: z.number().int().optional(),
  /** Context Crossing's signal meter (0-100) at run end, used for its rank calculation. */
  signalRemaining: z.number().min(0).max(100).optional(),
})
export type ChallengeResult = z.infer<typeof challengeResultSchema>
