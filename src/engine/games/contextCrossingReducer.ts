import type { ChallengeResult, ContextCrossingPayload, DecisionRecord, Lane } from '../../domain'

export interface LaneAttempt {
  chosenOptionId: string
  correct: boolean
}

export interface ContextCrossingState {
  lanes: Lane[]
  currentLaneIndex: number
  laneAttempts: Record<string, LaneAttempt>
  wrongOptionIdsForCurrentLane: string[]
  /** The most recent choice made at the current lane, right or wrong, for the consequence card. Cleared on advance. */
  lastChoiceOptionId: string | null
  hintsUsed: number
  hintRequestedForCurrent: boolean
  elapsedMs: number
  descendProgress: number
  status: 'playing' | 'complete'
}

export type ContextCrossingAction =
  | { type: 'TICK'; deltaMs: number }
  | { type: 'CHOOSE_OPTION'; laneId: string; optionId: string }
  | { type: 'REQUEST_HINT' }

export function createInitialContextCrossingState(
  payload: ContextCrossingPayload,
): ContextCrossingState {
  return {
    lanes: payload.lanes,
    currentLaneIndex: 0,
    laneAttempts: {},
    wrongOptionIdsForCurrentLane: [],
    lastChoiceOptionId: null,
    hintsUsed: 0,
    hintRequestedForCurrent: false,
    elapsedMs: 0,
    descendProgress: 0,
    status: payload.lanes.length === 0 ? 'complete' : 'playing',
  }
}

/**
 * Pure reducer: (state, action) => state. A wrong choice does not end the
 * run -- it stays on the same lane so the player can retry after seeing the
 * coaching card. Only the FIRST attempt at each lane is scored, so retrying
 * doesn't inflate accuracy.
 */
export function contextCrossingReducer(
  state: ContextCrossingState,
  action: ContextCrossingAction,
): ContextCrossingState {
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

    case 'CHOOSE_OPTION': {
      const lane = state.lanes[state.currentLaneIndex]
      if (!lane || lane.id !== action.laneId) return state
      const option = lane.options.find((o) => o.id === action.optionId)
      if (!option) return state

      const laneAttempts = state.laneAttempts[lane.id]
        ? state.laneAttempts
        : {
            ...state.laneAttempts,
            [lane.id]: { chosenOptionId: option.id, correct: option.correct },
          }

      if (!option.correct) {
        return {
          ...state,
          laneAttempts,
          wrongOptionIdsForCurrentLane: [...state.wrongOptionIdsForCurrentLane, option.id],
          lastChoiceOptionId: option.id,
        }
      }

      const nextIndex = state.currentLaneIndex + 1
      const isComplete = nextIndex >= state.lanes.length
      return {
        ...state,
        laneAttempts,
        currentLaneIndex: nextIndex,
        wrongOptionIdsForCurrentLane: [],
        lastChoiceOptionId: null,
        hintRequestedForCurrent: false,
        descendProgress: 0,
        status: isComplete ? 'complete' : 'playing',
      }
    }

    default:
      return state
  }
}

export function computeContextCrossingResult(params: {
  challengeId: string
  skillIds: string[]
  difficulty: 1 | 2 | 3
  state: ContextCrossingState
}): ChallengeResult {
  const { state } = params
  const decisions: DecisionRecord[] = state.lanes.map((lane) => {
    const attempt = state.laneAttempts[lane.id]
    const chosenOption = lane.options.find((o) => o.id === attempt?.chosenOptionId)
    const correctOption = lane.options.find((o) => o.correct)
    return {
      itemId: lane.id,
      chosenLabel: chosenOption?.label ?? 'No selection',
      chosenValue: attempt?.chosenOptionId ?? 'none',
      correctValues: correctOption ? [correctOption.id] : [],
      correct: attempt?.correct ?? false,
      principle: lane.coaching.principle,
      whyItMatters: lane.coaching.whyItMatters,
      strongerApproach: lane.coaching.strongerApproach,
    }
  })

  const correctCount = decisions.filter((d) => d.correct).length
  const accuracy = state.lanes.length === 0 ? 0 : correctCount / state.lanes.length

  return {
    challengeId: params.challengeId,
    skillIds: params.skillIds,
    gameMode: 'context-crossing',
    difficulty: params.difficulty,
    accuracy,
    hintsUsed: state.hintsUsed,
    durationMs: state.elapsedMs,
    decisions,
  }
}
