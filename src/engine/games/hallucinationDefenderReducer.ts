import type {
  Claim,
  ClaimCategory,
  ChallengeResult,
  DecisionRecord,
  HallucinationDefenderPayload,
} from '../../domain'

export const CLAIM_TIMEOUT_MS = 20000

export const CLAIM_CATEGORY_LABELS: Record<ClaimCategory, string> = {
  supported: 'Supported',
  needsVerification: 'Needs Verification',
  unsupported: 'Unsupported',
  opinion: 'Opinion',
}

/** A claim is "accepted" into the work product if it lands here; "unsorted" only happens via timeout. */
const ACCEPTING_CATEGORIES: ClaimCategory[] = ['supported', 'opinion']

/** Combo scoring: each correct-in-a-row raises the multiplier, capped; base points per correct pick is 10. */
const COMBO_BASE_POINTS = 10
const COMBO_STEP = 0.25
const COMBO_STEP_CAP = 6

export function comboMultiplier(combo: number): number {
  return 1 + Math.min(Math.max(combo - 1, 0), COMBO_STEP_CAP) * COMBO_STEP
}

export interface ClaimClassification {
  category: ClaimCategory | 'unsorted'
  autoAccepted: boolean
}

export interface HallucinationDefenderState {
  claims: Claim[]
  currentIndex: number
  classifications: Record<string, ClaimClassification>
  hintsUsed: number
  hintRequestedForCurrent: boolean
  descendProgress: number
  elapsedMs: number
  /** Consecutive correct classifications right now; resets on a miss or timeout. */
  combo: number
  bestCombo: number
  /** Points earned above the flat baseline purely from chaining combos, feeds bonusXp. */
  comboBonusPoints: number
  status: 'playing' | 'complete'
}

export type HallucinationDefenderAction =
  | { type: 'TICK'; deltaMs: number }
  | { type: 'CLASSIFY'; claimId: string; category: ClaimCategory }
  | { type: 'REQUEST_HINT' }

export function createInitialHallucinationDefenderState(
  payload: HallucinationDefenderPayload,
): HallucinationDefenderState {
  return {
    claims: payload.claims,
    currentIndex: 0,
    classifications: {},
    hintsUsed: 0,
    hintRequestedForCurrent: false,
    descendProgress: 0,
    elapsedMs: 0,
    combo: 0,
    bestCombo: 0,
    comboBonusPoints: 0,
    status: payload.claims.length === 0 ? 'complete' : 'playing',
  }
}

function advance(
  state: HallucinationDefenderState,
): Pick<
  HallucinationDefenderState,
  'currentIndex' | 'descendProgress' | 'hintRequestedForCurrent' | 'status'
> {
  const nextIndex = state.currentIndex + 1
  const isComplete = nextIndex >= state.claims.length
  return {
    currentIndex: nextIndex,
    descendProgress: 0,
    hintRequestedForCurrent: false,
    status: isComplete ? 'complete' : 'playing',
  }
}

/**
 * Pure reducer: (state, action) => state. In untimed mode the caller simply
 * never dispatches TICK, so descendProgress never reaches the timeout and a
 * claim never auto-accepts -- reaction time is never the only path through.
 * A correct classification chains into a combo multiplier; a miss (wrong
 * category or timeout) breaks the combo but never ends the run.
 */
export function hallucinationDefenderReducer(
  state: HallucinationDefenderState,
  action: HallucinationDefenderAction,
): HallucinationDefenderState {
  if (state.status === 'complete') return state

  switch (action.type) {
    case 'TICK': {
      const elapsedMs = state.elapsedMs + action.deltaMs
      const descendProgress = state.descendProgress + action.deltaMs / CLAIM_TIMEOUT_MS
      const current = state.claims[state.currentIndex]

      if (descendProgress >= 1 && current) {
        const classifications = {
          ...state.classifications,
          [current.id]: { category: 'unsorted' as const, autoAccepted: true },
        }
        return { ...state, elapsedMs, classifications, combo: 0, ...advance(state) }
      }

      return { ...state, elapsedMs, descendProgress }
    }

    case 'REQUEST_HINT': {
      if (state.hintRequestedForCurrent) return state
      return { ...state, hintsUsed: state.hintsUsed + 1, hintRequestedForCurrent: true }
    }

    case 'CLASSIFY': {
      const current = state.claims[state.currentIndex]
      if (!current || current.id !== action.claimId) return state
      const classifications = {
        ...state.classifications,
        [current.id]: { category: action.category, autoAccepted: false },
      }

      const correct = current.correctCategories.includes(action.category)
      if (!correct) {
        return { ...state, classifications, combo: 0, ...advance(state) }
      }

      const combo = state.combo + 1
      const bestCombo = Math.max(state.bestCombo, combo)
      const points = Math.round(COMBO_BASE_POINTS * comboMultiplier(combo))
      const comboBonusPoints = state.comboBonusPoints + (points - COMBO_BASE_POINTS)

      return {
        ...state,
        classifications,
        combo,
        bestCombo,
        comboBonusPoints,
        ...advance(state),
      }
    }

    default:
      return state
  }
}

export function computeHallucinationDefenderResult(params: {
  challengeId: string
  skillIds: string[]
  difficulty: 1 | 2 | 3
  state: HallucinationDefenderState
}): ChallengeResult {
  const { state } = params
  let falsePositives = 0
  let falseNegatives = 0

  const decisions: DecisionRecord[] = state.claims.map((claim) => {
    const classification = state.classifications[claim.id]
    const category = classification?.category ?? 'unsorted'
    const correct = category !== 'unsorted' && claim.correctCategories.includes(category)
    const claimIsUnsupported = claim.correctCategories.includes('unsupported')
    const wasAccepted =
      category === 'unsorted' || ACCEPTING_CATEGORIES.includes(category as ClaimCategory)
    const wasRejected = category === 'unsupported'

    if (claimIsUnsupported && wasAccepted) falseNegatives += 1
    if (!claimIsUnsupported && wasRejected) falsePositives += 1

    return {
      itemId: claim.id,
      chosenLabel:
        category === 'unsorted' ? 'Left unsorted (auto-accepted)' : CLAIM_CATEGORY_LABELS[category],
      chosenValue: category,
      correctValues: claim.correctCategories,
      correct,
      principle: claim.coaching.principle,
      whyItMatters: claim.coaching.whyItMatters,
      strongerApproach: claim.coaching.strongerApproach,
    }
  })

  const correctCount = decisions.filter((d) => d.correct).length
  const accuracy = state.claims.length === 0 ? 0 : correctCount / state.claims.length

  return {
    challengeId: params.challengeId,
    skillIds: params.skillIds,
    gameMode: 'hallucination-defender',
    difficulty: params.difficulty,
    accuracy,
    hintsUsed: state.hintsUsed,
    durationMs: state.elapsedMs,
    decisions,
    falsePositives,
    falseNegatives,
    bonusXp: state.comboBonusPoints,
  }
}
