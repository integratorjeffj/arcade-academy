import type {
  ChallengeResult,
  DecisionRecord,
  PromptSlot,
  PromptStackPayload,
  PromptToken,
} from '../../domain'

export const PROMPT_SLOT_LABELS: Record<PromptSlot, string> = {
  objective: 'Objective',
  context: 'Context',
  sourceMaterial: 'Source Material',
  constraints: 'Constraints',
  examples: 'Examples',
  outputFormat: 'Output Format',
  qualityCriteria: 'Quality Criteria',
  discard: 'Discard',
}

export const PROMPT_FRAME_SLOTS: PromptSlot[] = [
  'objective',
  'context',
  'sourceMaterial',
  'constraints',
  'examples',
  'outputFormat',
  'qualityCriteria',
]

export interface PromptStackState {
  tokens: PromptToken[]
  currentIndex: number
  descendProgress: number
  placements: Record<string, PromptSlot>
  hintsUsed: number
  hintRequestedForCurrent: boolean
  startedAt: number
  elapsedMs: number
  status: 'playing' | 'complete'
}

export type PromptStackAction =
  | { type: 'TICK'; deltaMs: number }
  | { type: 'PLACE_TOKEN'; tokenId: string; slot: PromptSlot }
  | { type: 'REQUEST_HINT' }

export function createInitialPromptStackState(
  payload: PromptStackPayload,
  now: number,
): PromptStackState {
  return {
    tokens: payload.tokens,
    currentIndex: 0,
    descendProgress: 0,
    placements: {},
    hintsUsed: 0,
    hintRequestedForCurrent: false,
    startedAt: now,
    elapsedMs: 0,
    status: payload.tokens.length === 0 ? 'complete' : 'playing',
  }
}

/** Pure reducer: (state, action) => state. TICK only advances cosmetic descent progress. */
export function promptStackReducer(
  state: PromptStackState,
  action: PromptStackAction,
): PromptStackState {
  if (state.status === 'complete') return state

  switch (action.type) {
    case 'TICK': {
      const elapsedMs = state.elapsedMs + action.deltaMs
      const descendProgress = Math.min(1, state.descendProgress + action.deltaMs / 4000)
      return { ...state, elapsedMs, descendProgress }
    }

    case 'REQUEST_HINT': {
      if (state.hintRequestedForCurrent) return state
      return { ...state, hintsUsed: state.hintsUsed + 1, hintRequestedForCurrent: true }
    }

    case 'PLACE_TOKEN': {
      const current = state.tokens[state.currentIndex]
      if (!current || current.id !== action.tokenId) return state

      const placements = { ...state.placements, [action.tokenId]: action.slot }
      const nextIndex = state.currentIndex + 1
      const isComplete = nextIndex >= state.tokens.length

      return {
        ...state,
        placements,
        currentIndex: nextIndex,
        descendProgress: 0,
        hintRequestedForCurrent: false,
        status: isComplete ? 'complete' : 'playing',
      }
    }

    default:
      return state
  }
}

const VERBOSITY_PENALTY = 10
const REQUIRED_SLOT_BONUS = 5

/** Additive XP bonus layered on top of the standard formula, not accuracy. */
export function computeStructureBonus(state: PromptStackState): number {
  const filledCorrectSlots = new Set(
    state.tokens
      .filter((t) => state.placements[t.id] === t.correctSlot && t.correctSlot !== 'discard')
      .map((t) => t.correctSlot),
  )
  const verbosityAccepted = state.tokens.filter(
    (t) =>
      t.isVerbosityPadding &&
      state.placements[t.id] !== 'discard' &&
      state.placements[t.id] !== undefined,
  ).length

  return REQUIRED_SLOT_BONUS * filledCorrectSlots.size - VERBOSITY_PENALTY * verbosityAccepted
}

export function computePromptStackResult(params: {
  challengeId: string
  skillIds: string[]
  difficulty: 1 | 2 | 3
  state: PromptStackState
}): ChallengeResult {
  const { state } = params
  const decisions: DecisionRecord[] = state.tokens.map((token) => {
    const chosenValue = state.placements[token.id] ?? 'discard'
    const correct = chosenValue === token.correctSlot
    return {
      itemId: token.id,
      chosenLabel: `${token.label} to ${PROMPT_SLOT_LABELS[chosenValue]}`,
      chosenValue,
      correctValues: [token.correctSlot],
      correct,
      principle: token.coaching.principle,
      whyItMatters: token.coaching.whyItMatters,
      strongerApproach: token.coaching.strongerApproach,
    }
  })

  const correctCount = decisions.filter((d) => d.correct).length
  const accuracy = state.tokens.length === 0 ? 0 : correctCount / state.tokens.length

  return {
    challengeId: params.challengeId,
    skillIds: params.skillIds,
    gameMode: 'prompt-stack',
    difficulty: params.difficulty,
    accuracy,
    hintsUsed: state.hintsUsed,
    durationMs: state.elapsedMs,
    decisions,
    bonusXp: computeStructureBonus(state),
  }
}
