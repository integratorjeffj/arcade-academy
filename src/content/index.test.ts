import { describe, expect, it } from 'vitest'
import { badges, getAllProviders, getContentPack, getCourse } from './index'

describe('content index', () => {
  it('registers the general provider on import', () => {
    const providers = getAllProviders()
    expect(providers.some((p) => p.id === 'general')).toBe(true)
  })

  it('exposes the general course with levels 1 through 7', () => {
    const course = getCourse('general')
    expect(course).toBeDefined()
    expect(course?.levels).toHaveLength(7)
    expect(course?.levels.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('exposes 12 badge definitions', () => {
    expect(badges).toHaveLength(12)
  })

  it('registers 8 Prompt Stack challenges spanning all three difficulties', () => {
    const pack = getContentPack('general')
    const promptStack = pack?.challenges.filter((c) => c.gameMode === 'prompt-stack') ?? []
    expect(promptStack).toHaveLength(8)
    expect(new Set(promptStack.map((c) => c.difficulty))).toEqual(new Set([1, 2, 3]))
    const ids = promptStack.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length) // every challenge id is unique
  })

  it('registers 6 Context Crossing challenges spanning all three difficulties', () => {
    const pack = getContentPack('general')
    const contextCrossing = pack?.challenges.filter((c) => c.gameMode === 'context-crossing') ?? []
    expect(contextCrossing).toHaveLength(6)
    expect(new Set(contextCrossing.map((c) => c.difficulty))).toEqual(new Set([1, 2, 3]))
    const ids = contextCrossing.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('registers 8 Hallucination Defender challenges spanning all three difficulties', () => {
    const pack = getContentPack('general')
    const hallucinationDefender =
      pack?.challenges.filter((c) => c.gameMode === 'hallucination-defender') ?? []
    expect(hallucinationDefender).toHaveLength(8)
    expect(new Set(hallucinationDefender.map((c) => c.difficulty))).toEqual(new Set([1, 2, 3]))
    const ids = hallucinationDefender.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('registers 2 General AI boss challenges, including the meeting-summary task', () => {
    const pack = getContentPack('general')
    expect(pack?.bossChallenges).toHaveLength(2)
    expect(pack?.bossChallenges.some((b) => b.id === 'boss-meeting-summary')).toBe(true)
  })
})
