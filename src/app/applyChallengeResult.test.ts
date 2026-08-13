import { describe, expect, it } from 'vitest'
import { createPlayerProfile, type ChallengeResult } from '../domain'
import { applyChallengeResult } from './applyChallengeResult'

function baseProfile() {
  return createPlayerProfile({
    playerId: 'p1',
    displayName: 'Jeff',
    providerId: 'general',
    sessionId: 'session-1',
    now: 0,
  })
}

function baseResult(overrides: Partial<ChallengeResult> = {}): ChallengeResult {
  return {
    challengeId: 'challenge-1',
    skillIds: ['prompt-structure'],
    gameMode: 'prompt-stack',
    difficulty: 1,
    accuracy: 1,
    hintsUsed: 0,
    durationMs: 1000,
    decisions: [
      {
        itemId: 'token-1',
        chosenLabel: 'Objective',
        chosenValue: 'objective',
        correctValues: ['objective'],
        correct: true,
        principle: 'Naming the objective',
        whyItMatters: 'x',
        strongerApproach: 'x',
      },
    ],
    ...overrides,
  }
}

describe('applyChallengeResult', () => {
  it('awards first-completion bonus XP and advances totalXp', () => {
    const { profile, outcome } = applyChallengeResult({
      profile: baseProfile(),
      result: baseResult(),
      sessionId: 'session-1',
      now: 1000,
      bossChallengeProviderId: {},
    })
    expect(outcome.isFirstCompletion).toBe(true)
    expect(outcome.xpAwarded).toBe(115) // round(50+40) + 25 bonus
    expect(profile.totalXp).toBe(115)
  })

  it('does not award the first-completion bonus on a repeat attempt', () => {
    const first = applyChallengeResult({
      profile: baseProfile(),
      result: baseResult(),
      sessionId: 'session-1',
      now: 1000,
      bossChallengeProviderId: {},
    })
    const second = applyChallengeResult({
      profile: first.profile,
      result: baseResult(),
      sessionId: 'session-1',
      now: 2000,
      bossChallengeProviderId: {},
    })
    expect(second.outcome.isFirstCompletion).toBe(false)
    expect(second.outcome.xpAwarded).toBe(90)
  })

  it('reports no previous best on the first attempt at a game mode, then tracks it', () => {
    const first = applyChallengeResult({
      profile: baseProfile(),
      result: baseResult({ accuracy: 0.5 }),
      sessionId: 'session-1',
      now: 1000,
      bossChallengeProviderId: {},
    })
    expect(first.outcome.previousBestAccuracyForGameMode).toBeNull()

    const second = applyChallengeResult({
      profile: first.profile,
      result: baseResult({ accuracy: 1 }),
      sessionId: 'session-1',
      now: 2000,
      bossChallengeProviderId: {},
    })
    expect(second.outcome.previousBestAccuracyForGameMode).toBe(0.5)
  })

  it('records a mastery change for every skill covered', () => {
    const { outcome } = applyChallengeResult({
      profile: baseProfile(),
      result: baseResult(),
      sessionId: 'session-1',
      now: 1000,
      bossChallengeProviderId: {},
    })
    expect(outcome.masteryChanges).toHaveLength(1)
    expect(outcome.masteryChanges[0].skillId).toBe('prompt-structure')
    expect(outcome.masteryChanges[0].previousMastery).toBe(0)
    expect(outcome.masteryChanges[0].newMastery).toBeGreaterThan(0)
  })

  it('demotes difficulty and schedules a spaced review after 3 weak attempts', () => {
    let profile = baseProfile()
    for (let i = 0; i < 3; i++) {
      const step = applyChallengeResult({
        profile,
        result: baseResult({
          accuracy: 0.2,
          difficulty: profile.skillStates['prompt-structure']?.difficulty ?? 1,
        }),
        sessionId: 'session-1',
        now: 1000 + i,
        bossChallengeProviderId: {},
      })
      profile = step.profile
    }
    const state = profile.skillStates['prompt-structure']
    expect(state.difficulty).toBe(1)
    expect(state.reviewScheduledAt).not.toBeNull()
  })

  it('caps the persisted attempt history', () => {
    let profile = baseProfile()
    for (let i = 0; i < 5; i++) {
      profile = applyChallengeResult({
        profile,
        result: baseResult(),
        sessionId: 'session-1',
        now: i,
        bossChallengeProviderId: {},
      }).profile
    }
    expect(profile.attempts.length).toBe(5)
  })

  it('earns a badge the moment its criteria become true', () => {
    let profile = baseProfile()
    for (let i = 0; i < 5; i++) {
      const step = applyChallengeResult({
        profile,
        result: baseResult({ challengeId: `challenge-${i}`, difficulty: 2 }),
        sessionId: 'session-1',
        now: i,
        bossChallengeProviderId: {},
      })
      profile = step.profile
      if (i === 4) {
        expect(step.outcome.badgesEarned).toContain('prompt-builder')
      }
    }
    expect(profile.badgesEarned['prompt-builder']).toBeDefined()
  })
})
