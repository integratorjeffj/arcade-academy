import { z } from 'zod'
import { difficultySchema } from './common'

export const rubricTestSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('containsComponent'), component: z.string().min(1) }),
  z.object({ type: z.literal('excludesComponent'), component: z.string().min(1) }),
  z.object({
    type: z.literal('orderBefore'),
    before: z.string().min(1),
    after: z.string().min(1),
  }),
  z.object({
    type: z.literal('minComponentCount'),
    component: z.string().min(1),
    min: z.number().int().min(1),
  }),
  z.object({
    type: z.literal('selectedOption'),
    laneId: z.string().min(1),
    optionId: z.string().min(1),
  }),
])
export type RubricTest = z.infer<typeof rubricTestSchema>

export const rubricCriterionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  weight: z.number().positive(),
  test: rubricTestSchema,
})
export type RubricCriterion = z.infer<typeof rubricCriterionSchema>

export const bossComponentOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string().min(1),
})
export type BossComponentOption = z.infer<typeof bossComponentOptionSchema>

export const bossDecisionLaneSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().min(1),
  options: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) })).min(2),
})
export type BossDecisionLane = z.infer<typeof bossDecisionLaneSchema>

export const bossChallengeSchema = z.object({
  id: z.string().min(1),
  levelId: z.string().min(1),
  providerId: z.string().min(1),
  scenario: z.string().min(1),
  instructions: z.string().min(1),
  difficulty: difficultySchema,
  componentOptions: z.array(bossComponentOptionSchema).min(1),
  decisionLanes: z.array(bossDecisionLaneSchema),
  rubric: z.array(rubricCriterionSchema).min(1),
  improvedExample: z.string().min(1),
  improvedExplanation: z.string().min(1),
})
export type BossChallenge = z.infer<typeof bossChallengeSchema>

export const bossSubmissionSchema = z.object({
  bossChallengeId: z.string().min(1),
  selectedComponentIds: z.array(z.string().min(1)),
  decisionSelections: z.record(z.string(), z.string()),
})
export type BossSubmission = z.infer<typeof bossSubmissionSchema>

export const bossResultSchema = z.object({
  bossChallengeId: z.string().min(1),
  levelId: z.string().min(1),
  skillIds: z.array(z.string().min(1)),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  rubricScore: z.number().min(0).max(1),
  metCriteriaIds: z.array(z.string().min(1)),
  missedCriteriaIds: z.array(z.string().min(1)),
})
export type BossResult = z.infer<typeof bossResultSchema>
