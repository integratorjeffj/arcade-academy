import { describe, expect, it } from 'vitest'
import {
  GHOST_MAX_COL,
  GHOST_MIN_COL,
  GHOST_ROW,
  GHOST_START,
  GHOST_STEP_MS,
  MAZE_COLS,
  MAZE_ROWS,
  PLAYER_START,
  createInitialMazeState,
  mazeReducer,
} from './promptStackMaze'

describe('createInitialMazeState', () => {
  it('starts the player and ghost at their fixed positions', () => {
    const state = createInitialMazeState()
    expect(state.player).toEqual(PLAYER_START)
    expect(state.ghost).toEqual(GHOST_START)
    expect(state.ghostDir).toBe(1)
  })
})

describe('mazeReducer MOVE_PLAYER', () => {
  it('steps the player one cell in the given direction', () => {
    const state = createInitialMazeState()
    const next = mazeReducer(state, { type: 'MOVE_PLAYER', direction: 'up' })
    expect(next.player).toEqual({ row: PLAYER_START.row - 1, col: PLAYER_START.col })
  })

  it('clamps movement at the grid edges instead of walking off it', () => {
    const state = createInitialMazeState()
    let s = state
    for (let i = 0; i < MAZE_ROWS + 3; i++) {
      s = mazeReducer(s, { type: 'MOVE_PLAYER', direction: 'down' })
    }
    expect(s.player.row).toBe(MAZE_ROWS - 1)

    s = createInitialMazeState()
    for (let i = 0; i < MAZE_COLS + 3; i++) {
      s = mazeReducer(s, { type: 'MOVE_PLAYER', direction: 'left' })
    }
    expect(s.player.col).toBe(0)
  })

  it('does not move the ghost', () => {
    const state = createInitialMazeState()
    const next = mazeReducer(state, { type: 'MOVE_PLAYER', direction: 'up' })
    expect(next.ghost).toEqual(state.ghost)
  })
})

describe('mazeReducer GHOST_TICK', () => {
  it('does not move the ghost before the step threshold is reached', () => {
    const state = createInitialMazeState()
    const next = mazeReducer(state, { type: 'GHOST_TICK', deltaMs: GHOST_STEP_MS - 1 })
    expect(next.ghost).toEqual(GHOST_START)
    expect(next.ghostAccumMs).toBe(GHOST_STEP_MS - 1)
  })

  it('steps the ghost one column once the threshold is crossed, resetting the accumulator', () => {
    const state = createInitialMazeState()
    const next = mazeReducer(state, { type: 'GHOST_TICK', deltaMs: GHOST_STEP_MS })
    expect(next.ghost).toEqual({ row: GHOST_ROW, col: GHOST_MIN_COL + 1 })
    expect(next.ghostAccumMs).toBe(0)
  })

  it('accumulates partial ticks across multiple dispatches', () => {
    let state = createInitialMazeState()
    state = mazeReducer(state, { type: 'GHOST_TICK', deltaMs: GHOST_STEP_MS / 2 })
    expect(state.ghost).toEqual(GHOST_START)
    state = mazeReducer(state, { type: 'GHOST_TICK', deltaMs: GHOST_STEP_MS / 2 })
    expect(state.ghost).toEqual({ row: GHOST_ROW, col: GHOST_MIN_COL + 1 })
  })

  it('reverses direction at the max column instead of leaving the patrol range', () => {
    let state = createInitialMazeState()
    const steps = GHOST_MAX_COL - GHOST_MIN_COL
    for (let i = 0; i < steps; i++) {
      state = mazeReducer(state, { type: 'GHOST_TICK', deltaMs: GHOST_STEP_MS })
    }
    expect(state.ghost.col).toBe(GHOST_MAX_COL)
    expect(state.ghostDir).toBe(1)

    state = mazeReducer(state, { type: 'GHOST_TICK', deltaMs: GHOST_STEP_MS })
    expect(state.ghost.col).toBe(GHOST_MAX_COL - 1)
    expect(state.ghostDir).toBe(-1)
  })

  it('reverses direction at the min column and never leaves the patrol range over many ticks', () => {
    let state = createInitialMazeState()
    for (let i = 0; i < 200; i++) {
      state = mazeReducer(state, { type: 'GHOST_TICK', deltaMs: GHOST_STEP_MS })
      expect(state.ghost.col).toBeGreaterThanOrEqual(GHOST_MIN_COL)
      expect(state.ghost.col).toBeLessThanOrEqual(GHOST_MAX_COL)
    }
  })

  it('does not move the player', () => {
    const state = createInitialMazeState()
    const next = mazeReducer(state, { type: 'GHOST_TICK', deltaMs: GHOST_STEP_MS })
    expect(next.player).toEqual(state.player)
  })
})
