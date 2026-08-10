import { z } from 'zod'
import { providerStatusSchema } from './common'

export const providerThemeOverridesSchema = z
  .object({
    accent: z.string().optional(),
    marqueeLabel: z.string().optional(),
  })
  .optional()

export const providerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  status: providerStatusSchema,
  tagline: z.string().min(1),
  themeOverrides: providerThemeOverridesSchema,
  badgeIds: z.array(z.string()),
})
export type Provider = z.infer<typeof providerSchema>

export const lessonSchema = z.object({
  id: z.string().min(1),
  skillId: z.string().min(1),
  workedExample: z.string().min(1),
  principle: z.string().min(1),
})
export type Lesson = z.infer<typeof lessonSchema>

export const skillSchema = z.object({
  id: z.string().min(1),
  levelId: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
})
export type Skill = z.infer<typeof skillSchema>

export const levelSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().min(1),
  title: z.string().min(1),
  objective: z.string().min(1),
  skillIds: z.array(z.string().min(1)),
  prerequisiteSkillIds: z.array(z.string().min(1)),
  bossChallengeId: z.string().min(1).nullable(),
  status: z.enum(['available', 'in-development']),
})
export type Level = z.infer<typeof levelSchema>

export const courseSchema = z.object({
  providerId: z.string().min(1),
  levels: z.array(levelSchema),
  skills: z.array(skillSchema),
  lessons: z.array(lessonSchema),
})
export type Course = z.infer<typeof courseSchema>
