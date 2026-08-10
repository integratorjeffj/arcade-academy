import type { Challenge } from '../domain'
import { PromptStackGame } from '../games/promptStack/PromptStackGame'
import { ContextCrossingGame } from '../games/contextCrossing/ContextCrossingGame'
import { HallucinationDefenderGame } from '../games/hallucinationDefender/HallucinationDefenderGame'
import type { ChallengeResult } from '../domain'

export interface GameScreenProps {
  challenge: Challenge
  untimed: boolean
  onComplete: (result: ChallengeResult) => void
  onExit: () => void
}

const GAME_TITLES: Record<Challenge['gameMode'], string> = {
  'prompt-stack': 'Prompt Stack',
  'context-crossing': 'Context Crossing',
  'hallucination-defender': 'Hallucination Defender',
}

export function GameScreen({ challenge, untimed, onComplete, onExit }: GameScreenProps) {
  const title = GAME_TITLES[challenge.gameMode]

  switch (challenge.gameMode) {
    case 'prompt-stack':
      return (
        <PromptStackGame
          challenge={challenge}
          title={title}
          untimed={untimed}
          onComplete={onComplete}
          onExit={onExit}
        />
      )
    case 'context-crossing':
      return (
        <ContextCrossingGame
          challenge={challenge}
          title={title}
          untimed={untimed}
          onComplete={onComplete}
          onExit={onExit}
        />
      )
    case 'hallucination-defender':
      return (
        <HallucinationDefenderGame
          challenge={challenge}
          title={title}
          untimed={untimed}
          onComplete={onComplete}
          onExit={onExit}
        />
      )
  }
}
