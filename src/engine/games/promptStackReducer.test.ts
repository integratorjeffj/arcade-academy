import { describe, expect, it } from 'vitest'
import type { PromptToken } from '../../domain'
import {
  allCardsPlaced,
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
  it('starts with an empty hand and no placements', () => {
    const tokens = [token({ id: 't1' }), token({ id: 't2' })]
    const state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    expect(state.status).toBe('playing')
    expect(state.placements).toEqual({})
    expect(state.submitted).toBe(false)
    expect(state.activeCardId).toBeNull()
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

  it('SELECT_CARD toggles the active card', () => {
    const state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    const selected = promptStackReducer(state, { type: 'SELECT_CARD', tokenId: 't1' })
    expect(selected.activeCardId).toBe('t1')
    const deselected = promptStackReducer(selected, { type: 'SELECT_CARD', tokenId: 't1' })
    expect(deselected.activeCardId).toBeNull()
  })

  it('PLACE_CARD records the placement and clears the active card, without revealing correctness', () => {
    const state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    const next = promptStackReducer(state, { type: 'PLACE_CARD', tokenId: 't1', slot: 'discard' })
    expect(next.placements.t1).toBe('discard')
    expect(next.activeCardId).toBeNull()
    expect(next.status).toBe('playing')
  })

  it('RETURN_CARD removes a placement, sending the card back to the hand', () => {
    let state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    state = promptStackReducer(state, { type: 'PLACE_CARD', tokenId: 't1', slot: 'discard' })
    state = promptStackReducer(state, { type: 'RETURN_CARD', tokenId: 't1' })
    expect(state.placements.t1).toBeUndefined()
  })

  it('allCardsPlaced is false until every token has a slot', () => {
    let state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    expect(allCardsPlaced(state)).toBe(false)
    state = promptStackReducer(state, { type: 'PLACE_CARD', tokenId: 't1', slot: 'objective' })
    expect(allCardsPlaced(state)).toBe(false)
    state = promptStackReducer(state, { type: 'PLACE_CARD', tokenId: 't2', slot: 'discard' })
    expect(allCardsPlaced(state)).toBe(true)
  })

  it('SUBMIT is a no-op until every card is placed', () => {
    const state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    const next = promptStackReducer(state, { type: 'SUBMIT' })
    expect(next).toBe(state)
    expect(next.status).toBe('playing')
  })

  it('SUBMIT completes the run once every card is placed', () => {
    let state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    state = promptStackReducer(state, { type: 'PLACE_CARD', tokenId: 't1', slot: 'objective' })
    state = promptStackReducer(state, { type: 'PLACE_CARD', tokenId: 't2', slot: 'discard' })
    state = promptStackReducer(state, { type: 'SUBMIT' })
    expect(state.status).toBe('complete')
    expect(state.submitted).toBe(true)
  })

  it('ignores further actions once complete', () => {
    let state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    state = promptStackReducer(state, { type: 'PLACE_CARD', tokenId: 't1', slot: 'objective' })
    state = promptStackReducer(state, { type: 'PLACE_CARD', tokenId: 't2', slot: 'discard' })
    state = promptStackReducer(state, { type: 'SUBMIT' })
    const afterComplete = promptStackReducer(state, { type: 'TICK', deltaMs: 500 })
    expect(afterComplete).toBe(state)
  })

  it('REQUEST_HINT increments hint count once per token, not repeatedly', () => {
    const state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    const once = promptStackReducer(state, { type: 'REQUEST_HINT', tokenId: 't1' })
    const twice = promptStackReducer(once, { type: 'REQUEST_HINT', tokenId: 't1' })
    expect(once.hintsUsed).toBe(1)
    expect(twice.hintsUsed).toBe(1)
  })

  it('tracks hints per token independently', () => {
    let state = createInitialPromptStackState({ scenario: 'x', tokens }, 0)
    state = promptStackReducer(state, { type: 'REQUEST_HINT', tokenId: 't1' })
    state = promptStackReducer(state, { type: 'REQUEST_HINT', tokenId: 't2' })
    expect(state.hintsUsed).toBe(2)
    expect(state.hintedTokenIds).toEqual(['t1', 't2'])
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
    state = promptStackReducer(state, { type: 'PLACE_CARD', tokenId: 't1', slot: 'objective' }) // correct
    state = promptStackReducer(state, { type: 'PLACE_CARD', tokenId: 't2', slot: 'discard' }) // correct
    state = promptStackReducer(state, { type: 'PLACE_CARD', tokenId: 't3', slot: 'examples' }) // wrong
    state = promptStackReducer(state, { type: 'SUBMIT' })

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
    state = promptStackReducer(state, { type: 'PLACE_CARD', tokenId: 't1', slot: 'discard' })
    state = promptStackReducer(state, { type: 'SUBMIT' })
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
      placements,
      activeCardId: null,
      hintsUsed: 0,
      hintedTokenIds: [],
      startedAt: 0,
      elapsedMs: 0,
      descendProgress: 0,
      submitted: true,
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
