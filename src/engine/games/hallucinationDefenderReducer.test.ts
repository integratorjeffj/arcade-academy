import { describe, expect, it } from 'vitest'
import type { Claim } from '../../domain'
import {
  CLAIM_TIMEOUT_MS,
  comboMultiplier,
  computeHallucinationDefenderResult,
  createInitialHallucinationDefenderState,
  hallucinationDefenderReducer,
} from './hallucinationDefenderReducer'

const coaching = {
  principle: 'Sorting by evidence type',
  whyItMatters: 'A claim is only as trustworthy as the evidence behind it.',
  strongerApproach: 'Trace it back to a source before accepting it.',
}

function claim(overrides: Partial<Claim>): Claim {
  return {
    id: 'claim-1',
    text: 'Some claim',
    correctCategories: ['supported'],
    coaching,
    ...overrides,
  }
}

describe('createInitialHallucinationDefenderState', () => {
  it('starts at the first claim', () => {
    const state = createInitialHallucinationDefenderState({
      workProductSummary: 'x',
      claims: [claim({})],
    })
    expect(state.currentIndex).toBe(0)
    expect(state.status).toBe('playing')
  })

  it('is immediately complete with no claims', () => {
    const state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims: [] })
    expect(state.status).toBe('complete')
  })
})

describe('hallucinationDefenderReducer', () => {
  it('CLASSIFY records the classification and advances', () => {
    const claims = [claim({ id: 'c1' }), claim({ id: 'c2' })]
    const state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    const next = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c1',
      category: 'supported',
    })
    expect(next.classifications.c1).toEqual({ category: 'supported', autoAccepted: false })
    expect(next.currentIndex).toBe(1)
  })

  it('completes once the last claim is classified', () => {
    const claims = [claim({ id: 'c1' })]
    const state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    const next = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c1',
      category: 'supported',
    })
    expect(next.status).toBe('complete')
  })

  it('ignores a classification for a claim that is not currently staged', () => {
    const claims = [claim({ id: 'c1' }), claim({ id: 'c2' })]
    const state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    const next = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c2',
      category: 'supported',
    })
    expect(next).toBe(state)
  })

  it('auto-accepts as unsorted once the timeout elapses', () => {
    const claims = [claim({ id: 'c1' }), claim({ id: 'c2' })]
    const state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    const next = hallucinationDefenderReducer(state, { type: 'TICK', deltaMs: CLAIM_TIMEOUT_MS })
    expect(next.classifications.c1).toEqual({ category: 'unsorted', autoAccepted: true })
    expect(next.currentIndex).toBe(1)
  })

  it('does not auto-accept before the timeout', () => {
    const claims = [claim({ id: 'c1' })]
    const state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    const next = hallucinationDefenderReducer(state, {
      type: 'TICK',
      deltaMs: CLAIM_TIMEOUT_MS / 2,
    })
    expect(next.classifications.c1).toBeUndefined()
    expect(next.currentIndex).toBe(0)
  })

  it('never times out if TICK is never dispatched (untimed mode)', () => {
    const claims = [claim({ id: 'c1' })]
    const state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    // Simulate untimed mode: the game loop simply never fires TICK.
    expect(state.status).toBe('playing')
    expect(state.classifications.c1).toBeUndefined()
  })

  it('REQUEST_HINT increments once per claim', () => {
    const claims = [claim({ id: 'c1' })]
    const state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    const once = hallucinationDefenderReducer(state, { type: 'REQUEST_HINT' })
    const twice = hallucinationDefenderReducer(once, { type: 'REQUEST_HINT' })
    expect(once.hintsUsed).toBe(1)
    expect(twice.hintsUsed).toBe(1)
  })

  it('ignores further actions once complete', () => {
    const claims = [claim({ id: 'c1' })]
    let state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    state = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c1',
      category: 'supported',
    })
    const after = hallucinationDefenderReducer(state, { type: 'TICK', deltaMs: 500 })
    expect(after).toBe(state)
  })

  it('builds a combo across consecutive correct classifications', () => {
    const claims = [claim({ id: 'c1' }), claim({ id: 'c2' }), claim({ id: 'c3' })]
    let state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    state = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c1',
      category: 'supported',
    })
    expect(state.combo).toBe(1)
    state = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c2',
      category: 'supported',
    })
    expect(state.combo).toBe(2)
    expect(state.bestCombo).toBe(2)
    expect(state.comboBonusPoints).toBeGreaterThan(0)
  })

  it('breaks the combo on a wrong classification without ending the run', () => {
    const claims = [claim({ id: 'c1' }), claim({ id: 'c2' })]
    let state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    state = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c1',
      category: 'unsupported',
    }) // wrong, correct is 'supported'
    expect(state.combo).toBe(0)
    expect(state.status).toBe('playing')
  })

  it('breaks the combo on a timeout', () => {
    const claims = [claim({ id: 'c1' }), claim({ id: 'c2' })]
    let state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    state = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c1',
      category: 'supported',
    })
    expect(state.combo).toBe(1)
    state = hallucinationDefenderReducer(state, { type: 'TICK', deltaMs: CLAIM_TIMEOUT_MS })
    expect(state.combo).toBe(0)
    expect(state.bestCombo).toBe(1)
  })
})

describe('comboMultiplier', () => {
  it('is 1.0x on the first correct pick of a fresh combo', () => {
    expect(comboMultiplier(1)).toBe(1)
  })

  it('increases with combo length and caps out', () => {
    expect(comboMultiplier(2)).toBeCloseTo(1.25, 5)
    expect(comboMultiplier(4)).toBeCloseTo(1.75, 5)
    expect(comboMultiplier(7)).toBe(2.5)
    expect(comboMultiplier(20)).toBe(2.5)
  })
})

describe('computeHallucinationDefenderResult', () => {
  it('counts a false negative when an unsupported claim is accepted', () => {
    const claims = [claim({ id: 'c1', correctCategories: ['unsupported'] })]
    let state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    state = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c1',
      category: 'supported',
    })
    const result = computeHallucinationDefenderResult({
      challengeId: 'c',
      skillIds: [],
      difficulty: 1,
      state,
    })
    expect(result.falseNegatives).toBe(1)
    expect(result.falsePositives).toBe(0)
  })

  it('counts a false negative when an unsupported claim times out unsorted', () => {
    const claims = [claim({ id: 'c1', correctCategories: ['unsupported'] })]
    let state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    state = hallucinationDefenderReducer(state, { type: 'TICK', deltaMs: CLAIM_TIMEOUT_MS })
    const result = computeHallucinationDefenderResult({
      challengeId: 'c',
      skillIds: [],
      difficulty: 1,
      state,
    })
    expect(result.falseNegatives).toBe(1)
  })

  it('counts a false positive when a well-supported claim is rejected', () => {
    const claims = [claim({ id: 'c1', correctCategories: ['supported'] })]
    let state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    state = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c1',
      category: 'unsupported',
    })
    const result = computeHallucinationDefenderResult({
      challengeId: 'c',
      skillIds: [],
      difficulty: 1,
      state,
    })
    expect(result.falsePositives).toBe(1)
    expect(result.falseNegatives).toBe(0)
  })

  it('does not count needsVerification as accepted or rejected', () => {
    const claims = [claim({ id: 'c1', correctCategories: ['unsupported'] })]
    let state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    state = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c1',
      category: 'needsVerification',
    })
    const result = computeHallucinationDefenderResult({
      challengeId: 'c',
      skillIds: [],
      difficulty: 1,
      state,
    })
    expect(result.falseNegatives).toBe(0)
    expect(result.falsePositives).toBe(0)
    expect(result.decisions[0].correct).toBe(false)
  })

  it('accepts either of two correct categories for an ambiguous difficulty-3 claim', () => {
    const claims = [claim({ id: 'c1', correctCategories: ['needsVerification', 'opinion'] })]
    let state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    state = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c1',
      category: 'opinion',
    })
    const result = computeHallucinationDefenderResult({
      challengeId: 'c',
      skillIds: [],
      difficulty: 3,
      state,
    })
    expect(result.decisions[0].correct).toBe(true)
  })

  it('computes overall accuracy across all claims', () => {
    const claims = [
      claim({ id: 'c1', correctCategories: ['supported'] }),
      claim({ id: 'c2', correctCategories: ['unsupported'] }),
    ]
    let state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    state = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c1',
      category: 'supported',
    }) // correct
    state = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c2',
      category: 'supported',
    }) // wrong, also a false negative
    const result = computeHallucinationDefenderResult({
      challengeId: 'c',
      skillIds: [],
      difficulty: 1,
      state,
    })
    expect(result.accuracy).toBe(0.5)
    expect(result.falseNegatives).toBe(1)
  })

  it('carries the combo bonus through as bonusXp', () => {
    const claims = [claim({ id: 'c1' }), claim({ id: 'c2' })]
    let state = createInitialHallucinationDefenderState({ workProductSummary: 'x', claims })
    state = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c1',
      category: 'supported',
    })
    state = hallucinationDefenderReducer(state, {
      type: 'CLASSIFY',
      claimId: 'c2',
      category: 'supported',
    })
    const result = computeHallucinationDefenderResult({
      challengeId: 'c',
      skillIds: [],
      difficulty: 1,
      state,
    })
    expect(result.bonusXp).toBe(state.comboBonusPoints)
    expect(result.bonusXp).toBeGreaterThan(0)
  })
})
