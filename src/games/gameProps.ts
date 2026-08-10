import type { Challenge, ChallengeResult } from '../domain'

export interface GameComponentProps {
  challenge: Challenge
  title: string
  untimed: boolean
  onComplete: (result: ChallengeResult) => void
  onExit: () => void
}
