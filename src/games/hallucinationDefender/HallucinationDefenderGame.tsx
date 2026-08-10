import { GameHostScreen } from '../../screens/GameHostScreen'
import type { GameComponentProps } from '../gameProps'

// Reducer and full rendering land in the Hallucination Defender build step.
export function HallucinationDefenderGame({
  challenge,
  title,
  untimed,
  onExit,
}: GameComponentProps) {
  return (
    <GameHostScreen
      title={title}
      score={0}
      difficulty={challenge.difficulty}
      hintsUsed={0}
      untimed={untimed}
      onHint={() => {}}
      onExit={onExit}
    >
      <p>This challenge is coming soon.</p>
    </GameHostScreen>
  )
}
