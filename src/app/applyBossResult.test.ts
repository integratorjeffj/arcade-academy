import { describe, expect, it } from 'vitest'
import { createPlayerProfile, type BossResult } from '../domain'
import { applyBossResult } from './applyBossResult'

function baseProfile() {
  return createPlayerProfile({
    playerId: 'p1',
    displayName: 'Jeff',
    providerId: 'general',
    sessionId: 'session-1',
    now: 0,
  })
}

function baseResult(overrides: Partial<BossResult> = {}): BossResult {
  return {
    bossChallengeId: 'boss-meeting-summary',
    levelId: 'level-2',
    skillIds: ['claim-classification'],
    difficulty: 2,
    rubricScore: 0.8,
    metCriteriaIds: ['has-decisions'],
    missedCriteriaIds: [],
    ...overrides,
  }
}

describe('applyBossResult', () => {
  it('awards boss XP and advances totalXp', () => {
    const { profile, outcome } = applyBossResult({
      profile: baseProfile(),
      result: baseResult(),
      now: 1000,
      bossChallengeProviderId: { 'boss-meeting-summary': 'general' },
    })
    expect(outcome.xpAwarded).toBe(180) // round(150*1.5*0.8)
    expect(profile.totalXp).toBe(180)
    expect(profile.bossAttempts).toHaveLength(1)
  })

  it('earns the transfer-complete badge at a 70%+ score', () => {
    const { outcome } = applyBossResult({
      profile: baseProfile(),
      result: baseResult({ rubricScore: 0.75 }),
      now: 1000,
      bossChallengeProviderId: { 'boss-meeting-summary': 'general' },
    })
    expect(outcome.badgesEarned).toContain('transfer-complete')
  })

  it('does not earn transfer-complete below the 70% threshold', () => {
    const { outcome } = applyBossResult({
      profile: baseProfile(),
      result: baseResult({ rubricScore: 0.5 }),
      now: 1000,
      bossChallengeProviderId: { 'boss-meeting-summary': 'general' },
    })
    expect(outcome.badgesEarned).not.toContain('transfer-complete')
  })

  it('reports a mastery change driven by the new transfer score', () => {
    const { outcome } = applyBossResult({
      profile: baseProfile(),
      result: baseResult(),
      now: 1000,
      bossChallengeProviderId: { 'boss-meeting-summary': 'general' },
    })
    expect(outcome.masteryChanges).toHaveLength(1)
    expect(outcome.masteryChanges[0].previousMastery).toBe(0)
    expect(outcome.masteryChanges[0].newMastery).toBe(0) // no challenge attempts yet, only accuracy/difficulty terms are 0
  })
})
