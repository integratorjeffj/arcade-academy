import { describe, expect, it } from 'vitest'
import { getAllProviders, getContentPack, getCourse } from '../registry'
import '../index'

describe('ChatGPT provider pack', () => {
  it('registers alongside general with its own curriculum', () => {
    const providers = getAllProviders()
    expect(providers.some((p) => p.id === 'chatgpt')).toBe(true)
    expect(providers.some((p) => p.id === 'general')).toBe(true)
  })

  it('has a different course structure than general -- different levels, skills, and terminology', () => {
    const generalCourse = getCourse('general')
    const chatgptCourse = getCourse('chatgpt')
    expect(generalCourse?.levels.length).not.toBe(chatgptCourse?.levels.length)
    expect(chatgptCourse?.levels.map((l) => l.title)).not.toEqual(
      generalCourse?.levels.map((l) => l.title),
    )
    const generalSkillIds = new Set(generalCourse?.skills.map((s) => s.id))
    const chatgptSkillIds = new Set(chatgptCourse?.skills.map((s) => s.id))
    for (const id of chatgptSkillIds) {
      expect(generalSkillIds.has(id)).toBe(false) // no skill id collisions between providers
    }
  })

  it('registers the ChatGPT pack content volumes from the brief: 1 Prompt Stack, 1 Context Crossing, 0 Hallucination Defender, 1 boss', () => {
    const pack = getContentPack('chatgpt')
    expect(pack?.challenges.filter((c) => c.gameMode === 'prompt-stack')).toHaveLength(1)
    expect(pack?.challenges.filter((c) => c.gameMode === 'context-crossing')).toHaveLength(1)
    expect(pack?.challenges.filter((c) => c.gameMode === 'hallucination-defender')).toHaveLength(0)
    expect(pack?.bossChallenges).toHaveLength(1)
  })

  it('earns the chatgpt-explorer badge only by completing the ChatGPT boss challenge, not the general one', async () => {
    const { evaluateBadgeCriteria } = await import('../../engine')
    const { getBossChallengeProviderMap } = await import('../registry')
    const bossChallengeProviderId = getBossChallengeProviderMap()

    const criteria = { type: 'providerBossComplete' as const, providerId: 'chatgpt' }
    const generalOnly = evaluateBadgeCriteria(criteria, {
      attempts: [],
      bossAttempts: [
        {
          bossChallengeId: 'boss-meeting-summary',
          levelId: 'level-2',
          skillIds: [],
          difficulty: 2,
          rubricScore: 1,
          timestamp: 0,
        },
      ],
      bossChallengeProviderId,
    })
    expect(generalOnly).toBe(false)

    const chatgptDone = evaluateBadgeCriteria(criteria, {
      attempts: [],
      bossAttempts: [
        {
          bossChallengeId: 'chatgpt-boss-support-persona',
          levelId: 'chatgpt-level-1',
          skillIds: [],
          difficulty: 2,
          rubricScore: 1,
          timestamp: 0,
        },
      ],
      bossChallengeProviderId,
    })
    expect(chatgptDone).toBe(true)
  })
})
