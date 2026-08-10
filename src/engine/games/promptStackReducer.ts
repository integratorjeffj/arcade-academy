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
  /** Slots chosen so far. A token with no entry is still in the hand, unplaced. */
  placements: Record<string, PromptSlot>
  /** The card the player has picked up, waiting for a slot tap to place it. */
  activeCardId: string | null
  hintsUsed: number
  hintedTokenIds: string[]
  startedAt: number
  elapsedMs: number
  descendProgress: number
  /** True once SUBMIT has been dispatched -- correctness is never revealed before this. */
  submitted: boolean
  status: 'playing' | 'complete'
}

export type PromptStackAction =
  | { type: 'TICK'; deltaMs: number }
  | { type: 'SELECT_CARD'; tokenId: string }
  | { type: 'PLACE_CARD'; tokenId: string; slot: PromptSlot }
  | { type: 'RETURN_CARD'; tokenId: string }
  | { type: 'REQUEST_HINT'; tokenId: string }
  | { type: 'SUBMIT' }

export function createInitialPromptStackState(
  payload: PromptStackPayload,
  now: number,
): PromptStackState {
  return {
    tokens: payload.tokens,
    placements: {},
    activeCardId: null,
    hintsUsed: 0,
    hintedTokenIds: [],
    startedAt: now,
    elapsedMs: 0,
    descendProgress: 0,
    submitted: false,
    status: payload.tokens.length === 0 ? 'complete' : 'playing',
  }
}

export function allCardsPlaced(state: PromptStackState): boolean {
  return state.tokens.every((t) => state.placements[t.id] !== undefined)
}

/** Pure reducer: (state, action) => state. Placement never reveals correctness; only SUBMIT does. */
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

    case 'SELECT_CARD': {
      if (!state.tokens.some((t) => t.id === action.tokenId)) return state
      if (state.placements[action.tokenId] !== undefined) return state
      return { ...state, activeCardId: state.activeCardId === action.tokenId ? null : action.tokenId }
    }

    case 'PLACE_CARD': {
      if (!state.tokens.some((t) => t.id === action.tokenId)) return state
      const placements = { ...state.placements, [action.tokenId]: action.slot }
      return { ...state, placements, activeCardId: null }
    }

    case 'RETURN_CARD': {
      if (state.placements[action.tokenId] === undefined) return state
      const placements = { ...state.placements }
      delete placements[action.tokenId]
      return { ...state, placements }
    }

    case 'REQUEST_HINT': {
      if (state.hintedTokenIds.includes(action.tokenId)) return state
      return {
        ...state,
        hintsUsed: state.hintsUsed + 1,
        hintedTokenIds: [...state.hintedTokenIds, action.tokenId],
      }
    }

    case 'SUBMIT': {
      if (!allCardsPlaced(state)) return state
      return { ...state, submitted: true, status: 'complete' }
    }

    default:
      return state
  }
}

export const VERBOSITY_PENALTY = 10
export const REQUIRED_SLOT_BONUS = 5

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
