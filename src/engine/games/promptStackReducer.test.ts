import { describe, expect, it } from 'vitest'
import type { PromptToken } from '../../domain'
import {
  computePromptStackResult,
  computeStructureBonus,
  createInitialPromptStackState,
  promptStackReducer,
  type PromptStackState,
} from './promptStackReducer'

const coaching = {
  principle: 'Naming the output structure',
  whyItMatters: 'Without a required structure, results come back inconsistent.',
  strongerApproach: 'Route this into Output Format.',
}

function token(overrides: Partial<PromptToken>): PromptToken {
  return {
    id: 'token-1',
    label: 'Token',
    text: 'Some text',
    correctSlot: 'objective',
    isVerbosityPadding: false,
    coaching,
    ...overrides,
  }
}

describe('createInitialPromptStackState', () => {
  it('starts at the first token with no placements', () => {
    const tokens = [token({ id: 't1' }), token({ id: 't2' })]
    const state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    expect(state.currentIndex).toBe(0)
    expect(state.status).toBe('playing')
    expect(state.placements).toEqual({})
  })

  it('is immediately complete for an empty token list', () => {
    const state = createInitialPromptStackState({ scenario: 'x', tokens: [] }, 0)
    expect(state.status).toBe('complete')
  })
})

describe('promptStackReducer', () => {
  const tokens = [
    token({ id: 't1', correctSlot: 'objective' }),
    token({ id: 't2', correctSlot: 'discard' }),
  ]

  it('TICK advances descend progress without affecting placements', () => {
    const state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    const next = promptStackReducer(state, { type: 'TICK', deltaMs: 1000 })
    expect(next.descendProgress).toBeGreaterThan(0)
    expect(next.placements).toEqual({})
  })

  it('PLACE_TOKEN records the placement and advances to the next token', () => {
    const state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    const next = promptStackReducer(state, {
      type: 'PLACE_TOKEN',
      tokenId: 't1',
      slot: 'objective',
    })
    expect(next.placements.t1).toBe('objective')
    expect(next.currentIndex).toBe(1)
    expect(next.status).toBe('playing')
  })

  it('completes once every token has been placed', () => {
    let state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    state = promptStackReducer(state, { type: 'PLACE_TOKEN', tokenId: 't1', slot: 'objective' })
    state = promptStackReducer(state, { type: 'PLACE_TOKEN', tokenId: 't2', slot: 'discard' })
    expect(state.status).toBe('complete')
  })

  it('ignores a placement for a token that is not currently staged', () => {
    const state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    const next = promptStackReducer(state, { type: 'PLACE_TOKEN', tokenId: 't2', slot: 'discard' })
    expect(next).toBe(state)
  })

  it('ignores further actions once complete', () => {
    let state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    state = promptStackReducer(state, { type: 'PLACE_TOKEN', tokenId: 't1', slot: 'objective' })
    state = promptStackReducer(state, { type: 'PLACE_TOKEN', tokenId: 't2', slot: 'discard' })
    const afterComplete = promptStackReducer(state, { type: 'TICK', deltaMs: 500 })
    expect(afterComplete).toBe(state)
  })

  it('REQUEST_HINT increments hint count once per token, not repeatedly', () => {
    const state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    const once = promptStackReducer(state, { type: 'REQUEST_HINT' })
    const twice = promptStackReducer(once, { type: 'REQUEST_HINT' })
    expect(once.hintsUsed).toBe(1)
    expect(twice.hintsUsed).toBe(1)
  })

  it('resets the hint-requested flag when moving to the next token', () => {
    let state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    state = promptStackReducer(state, { type: 'REQUEST_HINT' })
    state = promptStackReducer(state, { type: 'PLACE_TOKEN', tokenId: 't1', slot: 'objective' })
    expect(state.hintRequestedForCurrent).toBe(false)
  })
})

describe('computePromptStackResult', () => {
  it('accuracy counts correct placements and correct discards together', () => {
    const tokens = [
      token({ id: 't1', correctSlot: 'objective' }),
      token({ id: 't2', correctSlot: 'discard' }),
      token({ id: 't3', correctSlot: 'constraints' }),
    ]
    let state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    state = promptStackReducer(state, { type: 'PLACE_TOKEN', tokenId: 't1', slot: 'objective' }) // correct
    state = promptStackReducer(state, { type: 'PLACE_TOKEN', tokenId: 't2', slot: 'discard' }) // correct
    state = promptStackReducer(state, { type: 'PLACE_TOKEN', tokenId: 't3', slot: 'examples' }) // wrong

    const result = computePromptStackResult({
      challengeId: 'c1',
      skillIds: ['prompt-structure'],
      difficulty: 2,
      state,
    })
    expect(result.accuracy).toBeCloseTo(2 / 3, 5)
    expect(result.decisions).toHaveLength(3)
    expect(result.decisions.find((d) => d.itemId === 't3')?.correct).toBe(false)
  })

  it('never says the item was placed "wrong" -- decisions carry principle, why, and stronger approach', () => {
    const tokens = [token({ id: 't1', correctSlot: 'objective' })]
    let state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    state = promptStackReducer(state, { type: 'PLACE_TOKEN', tokenId: 't1', slot: 'discard' })
    const result = computePromptStackResult({
      challengeId: 'c1',
      skillIds: ['prompt-structure'],
      difficulty: 1,
      state,
    })
    const decision = result.decisions[0]
    expect(decision.principle).toBe(coaching.principle)
    expect(decision.whyItMatters).toBe(coaching.whyItMatters)
    expect(decision.strongerApproach).toBe(coaching.strongerApproach)
  })
})

describe('computeStructureBonus', () => {
  function stateWith(
    placements: PromptStackState['placements'],
    tokens: PromptToken[],
  ): PromptStackState {
    return {
      tokens,
      currentIndex: tokens.length,
      descendProgress: 0,
      placements,
      hintsUsed: 0,
      hintRequestedForCurrent: false,
      startedAt: 0,
      elapsedMs: 0,
      status: 'complete',
    }
  }

  it('awards a bonus per correctly filled required slot', () => {
    const tokens = [
      token({ id: 't1', correctSlot: 'objective' }),
      token({ id: 't2', correctSlot: 'constraints' }),
    ]
    const state = stateWith({ t1: 'objective', t2: 'constraints' }, tokens)
    expect(computeStructureBonus(state)).toBe(10) // 5 * 2 slots
  })

  it('penalizes accepting verbosity padding instead of discarding it', () => {
    const tokens = [token({ id: 't1', correctSlot: 'discard', isVerbosityPadding: true })]
    const state = stateWith({ t1: 'context' }, tokens)
    expect(computeStructureBonus(state)).toBe(-10)
  })

  it('does not penalize verbosity padding that was correctly discarded', () => {
    const tokens = [token({ id: 't1', correctSlot: 'discard', isVerbosityPadding: true })]
    const state = stateWith({ t1: 'discard' }, tokens)
    expect(computeStructureBonus(state)).toBe(0)
  })
})
