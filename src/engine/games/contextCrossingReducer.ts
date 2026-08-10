import type { ChallengeResult, ContextCrossingPayload, DecisionRecord, Lane } from '../../domain'

export interface LaneAttempt {
  chosenOptionId: string
  correct: boolean
}

/** A first-attempt miss, recorded so a later stage can reference it as a workflow consequence. */
export interface EarlyMiss {
  laneId: string
  laneIndex: number
  prompt: string
  chosenLabel: string
}

const SIGNAL_METER_START = 100
export const SIGNAL_PENALTY = 12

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
  /** Confidence/signal meter, 0-100. Drops on every wrong pick, never recovers mid-run. */
  signalMeter: number
  streak: number
  bestStreak: number
  earlyMisses: EarlyMiss[]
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
    signalMeter: SIGNAL_METER_START,
    streak: 0,
    bestStreak: 0,
    earlyMisses: [],
    status: payload.lanes.length === 0 ? 'complete' : 'playing',
  }
}

/**
 * Pure reducer: (state, action) => state. A wrong choice does not end the
 * run -- it stays on the same lane so the player can retry after seeing the
 * coaching card, but it costs signal and breaks the streak immediately. Only
 * the FIRST attempt at each lane is scored, so retrying doesn't inflate
 * accuracy. The first miss at each lane is recorded in earlyMisses so a later
 * stage's UI can surface it as a workflow consequence.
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

      const isFirstAttempt = state.laneAttempts[lane.id] === undefined
      const laneAttempts = isFirstAttempt
        ? {
            ...state.laneAttempts,
            [lane.id]: { chosenOptionId: option.id, correct: option.correct },
          }
        : state.laneAttempts

      if (!option.correct) {
        const signalMeter = Math.max(0, state.signalMeter - SIGNAL_PENALTY)
        const earlyMisses = isFirstAttempt
          ? [
              ...state.earlyMisses,
              {
                laneId: lane.id,
                laneIndex: state.currentLaneIndex,
                prompt: lane.prompt,
                chosenLabel: option.label,
              },
            ]
          : state.earlyMisses
        return {
          ...state,
          laneAttempts,
          wrongOptionIdsForCurrentLane: [...state.wrongOptionIdsForCurrentLane, option.id],
          lastChoiceOptionId: option.id,
          signalMeter,
          streak: isFirstAttempt ? 0 : state.streak,
          earlyMisses,
        }
      }

      const nextIndex = state.currentLaneIndex + 1
      const isComplete = nextIndex >= state.lanes.length
      const streak = isFirstAttempt ? state.streak + 1 : state.streak
      const bestStreak = Math.max(state.bestStreak, streak)
      return {
        ...state,
        laneAttempts,
        currentLaneIndex: nextIndex,
        wrongOptionIdsForCurrentLane: [],
        lastChoiceOptionId: null,
        hintRequestedForCurrent: false,
        descendProgress: 0,
        streak,
        bestStreak,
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
    signalRemaining: state.signalMeter,
  }
}
