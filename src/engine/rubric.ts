import type { BossChallenge, BossSubmission, RubricCriterion, RubricTest } from '../domain'

export const BOSS_PASS_THRESHOLD = 0.7

function testMet(test: RubricTest, submission: BossSubmission): boolean {
  switch (test.type) {
    case 'containsComponent':
      return submission.selectedComponentIds.includes(test.component)

    case 'excludesComponent':
      return !submission.selectedComponentIds.includes(test.component)

    case 'orderBefore': {
      const beforeIndex = submission.selectedComponentIds.indexOf(test.before)
      const afterIndex = submission.selectedComponentIds.indexOf(test.after)
      if (beforeIndex === -1 || afterIndex === -1) return false
      return beforeIndex < afterIndex
    }

    case 'minComponentCount': {
      // Countable groups are authored as component ids sharing a prefix,
      // e.g. "evidence-1", "evidence-2" counted by test.component === "evidence".
      const count = submission.selectedComponentIds.filter((id) =>
        id.startsWith(test.component),
      ).length
      return count >= test.min
    }

    case 'selectedOption':
      return submission.decisionSelections[test.laneId] === test.optionId
  }
}

export interface RubricEvaluation {
  rubricScore: number
  metCriteriaIds: string[]
  missedCriteriaIds: string[]
}

/** rubricScore = sum(weight * met) / sum(weight). Deterministic, no LLM in the loop. */
export function evaluateRubric(
  rubric: RubricCriterion[],
  submission: BossSubmission,
): RubricEvaluation {
  if (rubric.length === 0) return { rubricScore: 0, metCriteriaIds: [], missedCriteriaIds: [] }

  const metCriteriaIds: string[] = []
  const missedCriteriaIds: string[] = []
  let metWeight = 0
  let totalWeight = 0

  for (const criterion of rubric) {
    totalWeight += criterion.weight
    if (testMet(criterion.test, submission)) {
      metWeight += criterion.weight
      metCriteriaIds.push(criterion.id)
    } else {
      missedCriteriaIds.push(criterion.id)
    }
  }

  return { rubricScore: metWeight / totalWeight, metCriteriaIds, missedCriteriaIds }
}

export function isBossPass(rubricScore: number): boolean {
  return rubricScore >= BOSS_PASS_THRESHOLD
}

export function evaluateBossChallenge(
  bossChallenge: BossChallenge,
  submission: BossSubmission,
): RubricEvaluation {
  return evaluateRubric(bossChallenge.rubric, submission)
}
