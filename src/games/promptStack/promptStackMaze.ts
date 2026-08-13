import { PROMPT_FRAME_SLOTS } from '../../engine'
import type { PromptSlot } from '../../domain'
import { clampPosition, stepPosition, type Direction, type GridPosition } from '../useGridMovement'

export const MAZE_ROWS = 5
export const MAZE_COLS = 8
export const ROOM_ROW = 0
export const GHOST_ROW = 3
export const GHOST_MIN_COL = 1
export const GHOST_MAX_COL = 6
export const GHOST_STEP_MS = 650
export const PLAYER_START: GridPosition = { row: 4, col: 4 }
export const GHOST_START: GridPosition = { row: GHOST_ROW, col: GHOST_MIN_COL }

export const PELLET_SPAWNS: GridPosition[] = [
  { row: 1, col: 1 },
  { row: 1, col: 3 },
  { row: 1, col: 5 },
  { row: 1, col: 7 },
  { row: 2, col: 0 },
  { row: 2, col: 2 },
  { row: 2, col: 4 },
  { row: 2, col: 6 },
]

export function pelletPositionForIndex(index: number): GridPosition {
  return PELLET_SPAWNS[index % PELLET_SPAWNS.length]
}

export function roomSlotForCol(col: number): PromptSlot {
  return col >= PROMPT_FRAME_SLOTS.length ? 'discard' : PROMPT_FRAME_SLOTS[col]
}

export interface MazeState {
  player: GridPosition
  ghost: GridPosition
  ghostDir: 1 | -1
  ghostAccumMs: number
}

export type MazeAction =
  | { type: 'MOVE_PLAYER'; direction: Direction }
  | { type: 'GHOST_TICK'; deltaMs: number }

export function createInitialMazeState(): MazeState {
  return { player: PLAYER_START, ghost: GHOST_START, ghostDir: 1, ghostAccumMs: 0 }
}

export function mazeReducer(state: MazeState, action: MazeAction): MazeState {
  switch (action.type) {
    case 'MOVE_PLAYER': {
      const player = clampPosition(stepPosition(state.player, action.direction), MAZE_ROWS, MAZE_COLS)
      return { ...state, player }
    }
    case 'GHOST_TICK': {
      const ghostAccumMs = state.ghostAccumMs + action.deltaMs
      if (ghostAccumMs < GHOST_STEP_MS) return { ...state, ghostAccumMs }
      let nextCol = state.ghost.col + state.ghostDir
      let ghostDir = state.ghostDir
      if (nextCol > GHOST_MAX_COL || nextCol < GHOST_MIN_COL) {
        ghostDir = state.ghostDir === 1 ? -1 : 1
        nextCol = state.ghost.col + ghostDir
      }
      return { ...state, ghost: { row: GHOST_ROW, col: nextCol }, ghostDir, ghostAccumMs: 0 }
    }
    default:
      return state
  }
}
