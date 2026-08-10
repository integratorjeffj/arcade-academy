import { describe, expect, it } from 'vitest'
import type { BossSubmission, RubricCriterion } from '../domain'
import { evaluateRubric, isBossPass } from './rubric'

function submission(overrides: Partial<BossSubmission> = {}): BossSubmission {
  return {
    bossChallengeId: 'boss-1',
    selectedComponentIds: [],
    decisionSelections: {},
    ...overrides,
  }
}

describe('evaluateRubric', () => {
  it('returns 0 for an empty rubric', () => {
    expect(evaluateRubric([], submission())).toEqual({
      rubricScore: 0,
      metCriteriaIds: [],
      missedCriteriaIds: [],
    })
  })

  it('containsComponent: met when the component was selected', () => {
    const rubric: RubricCriterion[] = [
      {
        id: 'r1',
        label: 'Has decisions',
        weight: 1,
        test: { type: 'containsComponent', component: 'decisions' },
      },
    ]
    const result = evaluateRubric(rubric, submission({ selectedComponentIds: ['decisions'] }))
    expect(result.rubricScore).toBe(1)
    expect(result.metCriteriaIds).toEqual(['r1'])
  })

  it('containsComponent: missed when the component was not selected', () => {
    const rubric: RubricCriterion[] = [
      {
        id: 'r1',
        label: 'Has decisions',
        weight: 1,
        test: { type: 'containsComponent', component: 'decisions' },
      },
    ]
    const result = evaluateRubric(rubric, submission())
    expect(result.rubricScore).toBe(0)
    expect(result.missedCriteriaIds).toEqual(['r1'])
  })

  it('excludesComponent: met when the component was left out', () => {
    const rubric: RubricCriterion[] = [
      {
        id: 'r1',
        label: 'No transcript',
        weight: 1,
        test: { type: 'excludesComponent', component: 'transcript' },
      },
    ]
    const result = evaluateRubric(rubric, submission({ selectedComponentIds: ['decisions'] }))
    expect(result.rubricScore).toBe(1)
  })

  it('excludesComponent: missed when the excluded component was included', () => {
    const rubric: RubricCriterion[] = [
      {
        id: 'r1',
        label: 'No transcript',
        weight: 1,
        test: { type: 'excludesComponent', component: 'transcript' },
      },
    ]
    const result = evaluateRubric(rubric, submission({ selectedComponentIds: ['transcript'] }))
    expect(result.rubricScore).toBe(0)
  })

  it('orderBefore: met when the components appear in the required order', () => {
    const rubric: RubricCriterion[] = [
      {
        id: 'r1',
        label: 'Decisions before next steps',
        weight: 1,
        test: { type: 'orderBefore', before: 'decisions', after: 'next-steps' },
      },
    ]
    const result = evaluateRubric(
      rubric,
      submission({ selectedComponentIds: ['decisions', 'next-steps'] }),
    )
    expect(result.rubricScore).toBe(1)
  })

  it('orderBefore: missed when the order is reversed', () => {
    const rubric: RubricCriterion[] = [
      {
        id: 'r1',
        label: 'Decisions before next steps',
        weight: 1,
        test: { type: 'orderBefore', before: 'decisions', after: 'next-steps' },
      },
    ]
    const result = evaluateRubric(
      rubric,
      submission({ selectedComponentIds: ['next-steps', 'decisions'] }),
    )
    expect(result.rubricScore).toBe(0)
  })

  it('orderBefore: missed when either component is absent', () => {
    const rubric: RubricCriterion[] = [
      {
        id: 'r1',
        label: 'Decisions before next steps',
        weight: 1,
        test: { type: 'orderBefore', before: 'decisions', after: 'next-steps' },
      },
    ]
    const result = evaluateRubric(rubric, submission({ selectedComponentIds: ['decisions'] }))
    expect(result.rubricScore).toBe(0)
  })

  it('minComponentCount: met once enough matching components are selected', () => {
    const rubric: RubricCriterion[] = [
      {
        id: 'r1',
        label: 'At least 2 pieces of evidence',
        weight: 1,
        test: { type: 'minComponentCount', component: 'evidence', min: 2 },
      },
    ]
    const short = submission({ selectedComponentIds: ['evidence-1'] })
    const enough = submission({ selectedComponentIds: ['evidence-1', 'evidence-2'] })
    expect(evaluateRubric(rubric, short).rubricScore).toBe(0)
    expect(evaluateRubric(rubric, enough).rubricScore).toBe(1)
  })

  it('selectedOption: met when the chosen lane option matches', () => {
    const rubric: RubricCriterion[] = [
      {
        id: 'r1',
        label: 'Neutral tone',
        weight: 1,
        test: { type: 'selectedOption', laneId: 'tone', optionId: 'neutral' },
      },
    ]
    const result = evaluateRubric(rubric, submission({ decisionSelections: { tone: 'neutral' } }))
    expect(result.rubricScore).toBe(1)
  })

  it('selectedOption: missed when a different option was chosen', () => {
    const rubric: RubricCriterion[] = [
      {
        id: 'r1',
        label: 'Neutral tone',
        weight: 1,
        test: { type: 'selectedOption', laneId: 'tone', optionId: 'neutral' },
      },
    ]
    const result = evaluateRubric(rubric, submission({ decisionSelections: { tone: 'casual' } }))
    expect(result.rubricScore).toBe(0)
  })

  it('weights criteria proportionally, not just by count met', () => {
    const rubric: RubricCriterion[] = [
      {
        id: 'heavy',
        label: 'Heavy',
        weight: 3,
        test: { type: 'containsComponent', component: 'a' },
      },
      {
        id: 'light',
        label: 'Light',
        weight: 1,
        test: { type: 'containsComponent', component: 'b' },
      },
    ]
    const result = evaluateRubric(rubric, submission({ selectedComponentIds: ['a'] }))
    expect(result.rubricScore).toBe(0.75) // 3 of 4 total weight
  })
})

describe('isBossPass', () => {
  it('passes at exactly 70%', () => {
    expect(isBossPass(0.7)).toBe(true)
  })

  it('fails below 70%', () => {
    expect(isBossPass(0.69)).toBe(false)
  })
})
