import type { Difficulty, GameMode } from '../domain'
import type { DifficultyAdjustment } from '../engine'

interface BaseEvent {
  timestamp: number
}

export type AnalyticsEvent = BaseEvent &
  (
    | { type: 'challenge_started'; challengeId: string; gameMode: GameMode; difficulty: Difficulty }
    | {
        type: 'challenge_completed'
        challengeId: string
        gameMode: GameMode
        difficulty: Difficulty
        accuracy: number
        xpAwarded: number
      }
    | {
        type: 'challenge_failed'
        challengeId: string
        gameMode: GameMode
        difficulty: Difficulty
        accuracy: number
      }
    | { type: 'hint_used'; challengeId: string; itemId: string }
    | { type: 'mastery_changed'; skillId: string; previousMastery: number; newMastery: number }
    | { type: 'level_up'; previousLevel: number; newLevel: number }
    | { type: 'badge_earned'; badgeId: string }
    | { type: 'provider_changed'; previousProviderId: string; newProviderId: string }
    | { type: 'boss_challenge_completed'; bossChallengeId: string; rubricScore: number }
    | { type: 'review_due'; skillId: string }
    | {
        type: 'difficulty_changed'
        skillId: string
        previousDifficulty: Difficulty
        newDifficulty: Difficulty
        adjustment: DifficultyAdjustment
      }
  )

export type AnalyticsEventType = AnalyticsEvent['type']
