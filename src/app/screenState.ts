import type { BossChallenge, BossResult, ChallengeResult } from '../domain'
import type { BossOutcome } from './applyBossResult'
import type { ChallengeOutcome } from './applyChallengeResult'

export type ScreenState =
  | { name: 'welcome' }
  | { name: 'provider-select' }
  | { name: 'dashboard' }
  | { name: 'progression-map' }
  | { name: 'game'; challengeId: string }
  | { name: 'boss'; bossChallengeId: string }
  | {
      name: 'results'
      kind: 'challenge'
      result: ChallengeResult
      outcome: ChallengeOutcome
    }
  | {
      name: 'results'
      kind: 'boss'
      result: BossResult
      outcome: BossOutcome
      bossChallenge: BossChallenge
    }
  | { name: 'profile' }
  | { name: 'settings' }
