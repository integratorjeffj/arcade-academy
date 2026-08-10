import { describe, expect, it } from 'vitest'
import type { Lane } from '../../domain'
import {
  computeContextCrossingResult,
  contextCrossingReducer,
  createInitialContextCrossingState,
} from './contextCrossingReducer'

const coaching = {
  principle: 'Verifying before acting',
  whyItMatters: 'Acting on an unverified claim can propagate an error further into the business.',
  strongerApproach: 'Confirm the source through an independent channel before proceeding.',
}

function lane(overrides: Partial<Lane>): Lane {
  return {
    id: 'lane-1',
    type: 'verifyBeforeUse',
    prompt: 'What should you do first?',
    options: [
      { id: 'a', label: 'Verify the source', consequence: 'x', correct: true },
      { id: 'b', label: 'Proceed anyway', consequence: 'x', correct: false },
      { id: 'c', label: 'Ignore it', consequence: 'x', correct: false },
    ],
    coaching,
    ...overrides,
  }
}

describe('createInitialContextCrossingState', () => {
  it('starts at the first lane with a full signal meter and no streak', () => {
    const state = createInitialContextCrossingState({ taskDescription: 'x', lanes: [lane({})] })
    expect(state.currentLaneIndex).toBe(0)
    expect(state.status).toBe('playing')
    expect(state.signalMeter).toBe(100)
    expect(state.streak).toBe(0)
    expect(state.earlyMisses).toEqual([])
  })

  it('is immediately complete with no lanes', () => {
    const state = createInitialContextCrossingState({ taskDescription: 'x', lanes: [] })
    expect(state.status).toBe('complete')
  })
})

describe('contextCrossingReducer', () => {
  it('advances to the next lane on a correct choice and builds streak', () => {
    const lanes = [lane({ id: 'l1' }), lane({ id: 'l2' })]
    const state = createInitialContextCrossingState({ taskDescription: 'x', lanes })
    const next = contextCrossingReducer(state, {
      type: 'CHOOSE_OPTION',
      laneId: 'l1',
      optionId: 'a',
    })
    expect(next.currentLaneIndex).toBe(1)
    expect(next.laneAttempts.l1).toEqual({ chosenOptionId: 'a', correct: true })
    expect(next.streak).toBe(1)
    expect(next.bestStreak).toBe(1)
    expect(next.signalMeter).toBe(100)
  })

  it('does not advance on a wrong choice, records the wrong option, and costs signal', () => {
    const lanes = [lane({ id: 'l1' })]
    const state = createInitialContextCrossingState({ taskDescription: 'x', lanes })
    const next = contextCrossingReducer(state, {
      type: 'CHOOSE_OPTION',
      laneId: 'l1',
      optionId: 'b',
    })
    expect(next.currentLaneIndex).toBe(0)
    expect(next.status).toBe('playing')
    expect(next.wrongOptionIdsForCurrentLane).toEqual(['b'])
    expect(next.signalMeter).toBe(88)
    expect(next.earlyMisses).toEqual([
      { laneId: 'l1', laneIndex: 0, prompt: 'What should you do first?', chosenLabel: 'Proceed anyway' },
    ])
  })

  it('resets streak immediately on a wrong choice', () => {
    const lanes = [lane({ id: 'l1' }), lane({ id: 'l2' })]
    let state = createInitialContextCrossingState({ taskDescription: 'x', lanes })
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l1', optionId: 'a' })
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l2', optionId: 'b' })
    expect(state.streak).toBe(0)
    expect(state.bestStreak).toBe(1)
  })

  it('allows a retry after a wrong choice and advances once correct', () => {
    const lanes = [lane({ id: 'l1' })]
    let state = createInitialContextCrossingState({ taskDescription: 'x', lanes })
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l1', optionId: 'b' })
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l1', optionId: 'a' })
    expect(state.status).toBe('complete')
    // First attempt was wrong, so the lane stays scored as incorrect even though the retry succeeded.
    expect(state.laneAttempts.l1).toEqual({ chosenOptionId: 'b', correct: false })
  })

  it('only scores the first attempt at a lane, not the retry', () => {
    const lanes = [lane({ id: 'l1' })]
    let state = createInitialContextCrossingState({ taskDescription: 'x', lanes })
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l1', optionId: 'c' })
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l1', optionId: 'b' })
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l1', optionId: 'a' })
    expect(state.laneAttempts.l1.chosenOptionId).toBe('c')
    expect(state.laneAttempts.l1.correct).toBe(false)
  })

  it('ignores a choice for a lane that is not currently active', () => {
    const lanes = [lane({ id: 'l1' }), lane({ id: 'l2' })]
    const state = createInitialContextCrossingState({ taskDescription: 'x', lanes })
    const next = contextCrossingReducer(state, {
      type: 'CHOOSE_OPTION',
      laneId: 'l2',
      optionId: 'a',
    })
    expect(next).toBe(state)
  })

  it('REQUEST_HINT increments once per lane', () => {
    const lanes = [lane({ id: 'l1' })]
    const state = createInitialContextCrossingState({ taskDescription: 'x', lanes })
    const once = contextCrossingReducer(state, { type: 'REQUEST_HINT' })
    const twice = contextCrossingReducer(once, { type: 'REQUEST_HINT' })
    expect(once.hintsUsed).toBe(1)
    expect(twice.hintsUsed).toBe(1)
  })

  it('ignores further actions once complete', () => {
    const lanes = [lane({ id: 'l1' })]
    let state = createInitialContextCrossingState({ taskDescription: 'x', lanes })
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l1', optionId: 'a' })
    const after = contextCrossingReducer(state, { type: 'TICK', deltaMs: 500 })
    expect(after).toBe(state)
  })
})

describe('computeContextCrossingResult', () => {
  it('computes accuracy from first-attempt correctness across all lanes', () => {
    const lanes = [lane({ id: 'l1' }), lane({ id: 'l2' })]
    let state = createInitialContextCrossingState({ taskDescription: 'x', lanes })
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l1', optionId: 'a' }) // correct
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l2', optionId: 'b' }) // wrong first
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l2', optionId: 'a' }) // retry correct

    const result = computeContextCrossingResult({
      challengeId: 'c1',
      skillIds: ['verification-and-escalation'],
      difficulty: 1,
      state,
    })
    expect(result.accuracy).toBe(0.5)
    expect(result.decisions.find((d) => d.itemId === 'l2')?.correct).toBe(false)
    expect(result.signalRemaining).toBe(88)
  })

  it('only records an early miss once per lane, not on every retry', () => {
    const lanes = [lane({ id: 'l1' })]
    let state = createInitialContextCrossingState({ taskDescription: 'x', lanes })
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l1', optionId: 'c' })
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l1', optionId: 'b' })
    state = contextCrossingReducer(state, { type: 'CHOOSE_OPTION', laneId: 'l1', optionId: 'a' })
    expect(state.earlyMisses).toHaveLength(1)
    expect(state.earlyMisses[0].chosenLabel).toBe('Ignore it')
    expect(state.signalMeter).toBe(76)
  })
})
