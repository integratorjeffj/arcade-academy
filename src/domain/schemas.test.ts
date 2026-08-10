import { describe, expect, it } from 'vitest'
import {
  badgeSchema,
  bossChallengeSchema,
  challengeSchema,
  contextCrossingPayloadSchema,
  laneSchema,
  levelSchema,
  providerSchema,
} from './index'

const coaching = {
  principle: 'Output format',
  whyItMatters: 'Without a required structure, results are inconsistent.',
  strongerApproach: 'State the exact structure the response must follow.',
}

describe('providerSchema', () => {
  it('accepts a well-formed provider', () => {
    const result = providerSchema.safeParse({
      id: 'general',
      name: 'General AI',
      status: 'available',
      tagline: 'Skills that transfer across any assistant.',
      badgeIds: ['prompt-builder'],
    })
    expect(result.success).toBe(true)
  })

  it('rejects a provider with an invalid status', () => {
    const result = providerSchema.safeParse({
      id: 'general',
      name: 'General AI',
      status: 'beta',
      tagline: 'x',
      badgeIds: [],
    })
    expect(result.success).toBe(false)
  })
})

describe('levelSchema', () => {
  it('rejects a level missing required fields', () => {
    const result = levelSchema.safeParse({ id: 'level-1', title: 'Foundations' })
    expect(result.success).toBe(false)
  })
})

describe('laneSchema (Context Crossing)', () => {
  it('requires EMPLOYER_POLICY_PLACEHOLDER in classification lane consequences', () => {
    const result = laneSchema.safeParse({
      id: 'lane-1',
      type: 'informationClassification',
      prompt: 'How should this document be classified?',
      options: [
        {
          id: 'a',
          label: 'Public',
          consequence: 'This omits any policy reference.',
          correct: true,
        },
        { id: 'b', label: 'Internal', consequence: 'Also missing.', correct: false },
        { id: 'c', label: 'Confidential', consequence: 'Also missing.', correct: false },
      ],
      coaching,
    })
    expect(result.success).toBe(false)
  })

  it('accepts a classification lane when every option references the placeholder', () => {
    const result = laneSchema.safeParse({
      id: 'lane-1',
      type: 'informationClassification',
      prompt: 'How should this document be classified?',
      options: [
        {
          id: 'a',
          label: 'Public',
          consequence: 'Check EMPLOYER_POLICY_PLACEHOLDER before publishing.',
          correct: true,
        },
        {
          id: 'b',
          label: 'Internal',
          consequence: 'EMPLOYER_POLICY_PLACEHOLDER defines internal handling.',
          correct: false,
        },
        {
          id: 'c',
          label: 'Confidential',
          consequence: 'EMPLOYER_POLICY_PLACEHOLDER defines confidential handling.',
          correct: false,
        },
      ],
      coaching,
    })
    expect(result.success).toBe(true)
  })

  it('rejects a lane with no correct option', () => {
    const result = laneSchema.safeParse({
      id: 'lane-2',
      type: 'verifyBeforeUse',
      prompt: 'What should you do first?',
      options: [
        { id: 'a', label: 'Proceed', consequence: 'x', correct: false },
        { id: 'b', label: 'Guess', consequence: 'x', correct: false },
        { id: 'c', label: 'Ignore', consequence: 'x', correct: false },
      ],
      coaching,
    })
    expect(result.success).toBe(false)
  })
})

describe('contextCrossingPayloadSchema', () => {
  it('accepts a payload with at least one lane', () => {
    const result = contextCrossingPayloadSchema.safeParse({
      taskDescription: 'Route a customer request through the workflow.',
      lanes: [
        {
          id: 'lane-1',
          type: 'verifyBeforeUse',
          prompt: 'What should you do first?',
          options: [
            { id: 'a', label: 'Verify the source', consequence: 'x', correct: true },
            { id: 'b', label: 'Guess', consequence: 'x', correct: false },
            { id: 'c', label: 'Ignore', consequence: 'x', correct: false },
          ],
          coaching,
        },
      ],
    })
    expect(result.success).toBe(true)
  })
})

describe('challengeSchema', () => {
  it('discriminates on gameMode and validates the matching payload', () => {
    const result = challengeSchema.safeParse({
      id: 'challenge-1',
      skillIds: ['skill-1'],
      gameMode: 'prompt-stack',
      difficulty: 1,
      payload: {
        scenario: 'Draft a support macro.',
        tokens: [
          {
            id: 'token-1',
            label: 'Objective',
            text: 'Summarize the customer complaint.',
            correctSlot: 'objective',
            coaching,
          },
        ],
      },
    })
    expect(result.success).toBe(true)
  })

  it('rejects a payload shape that does not match its gameMode', () => {
    const result = challengeSchema.safeParse({
      id: 'challenge-1',
      skillIds: ['skill-1'],
      gameMode: 'prompt-stack',
      difficulty: 1,
      payload: { taskDescription: 'x', lanes: [] },
    })
    expect(result.success).toBe(false)
  })
})

describe('badgeSchema', () => {
  it('accepts a challengeCount badge', () => {
    const result = badgeSchema.safeParse({
      id: 'prompt-builder',
      name: 'Prompt Builder',
      description: 'Complete 5 Prompt Stack challenges at difficulty 2 or higher.',
      criteria: { type: 'challengeCount', gameMode: 'prompt-stack', minDifficulty: 2, count: 5 },
      icon: '<svg />',
    })
    expect(result.success).toBe(true)
  })
})

describe('bossChallengeSchema', () => {
  it('accepts a well-formed boss challenge', () => {
    const result = bossChallengeSchema.safeParse({
      id: 'boss-1',
      levelId: 'level-1',
      providerId: 'general',
      scenario: 'Summarize a meeting for stakeholders.',
      instructions: 'Select the components a strong summary needs.',
      difficulty: 2,
      componentOptions: [{ id: 'decisions', label: 'Decisions', description: 'x' }],
      decisionLanes: [],
      rubric: [
        {
          id: 'has-decisions',
          label: 'Includes decisions made',
          weight: 3,
          test: { type: 'containsComponent', component: 'decisions' },
        },
      ],
      improvedExample: 'Decisions: ...',
      improvedExplanation: 'Naming decisions explicitly prevents re-litigating them later.',
    })
    expect(result.success).toBe(true)
  })
})
