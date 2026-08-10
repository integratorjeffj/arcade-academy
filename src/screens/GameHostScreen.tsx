import type { ReactNode } from 'react'
import type { Difficulty } from '../domain'
import { Button } from '../components/ui'
import './GameHostScreen.css'

export interface GameHostScreenProps {
  title: string
  score: number
  /** Label shown before the score value. Defaults to "Score"; games can rename it (e.g. "Cards"). */
  scoreLabel?: string
  difficulty: Difficulty
  hintsUsed: number
  untimed: boolean
  paused?: boolean
  onHint: () => void
  onTogglePause?: () => void
  onExit: () => void
  liveRegionMessage?: string
  /** Extra HUD content (streak, meters, mission progress) rendered alongside score/difficulty. */
  extraStats?: ReactNode
  onShowTutorial?: () => void
  children: ReactNode
}

/** Shared chrome for all three games: score, difficulty, hint, pause, exit, optional richer HUD. */
export function GameHostScreen({
  title,
  score,
  scoreLabel = 'Score',
  difficulty,
  hintsUsed,
  untimed,
  paused = false,
  onHint,
  onTogglePause,
  onExit,
  liveRegionMessage,
  extraStats,
  onShowTutorial,
  children,
}: GameHostScreenProps) {
  return (
    <div className="game-host">
      <header className="game-host__bar">
        <h1 className="game-host__title">{title}</h1>
        <div className="game-host__stats data-text">
          <span>
            {scoreLabel} {score}
          </span>
          <span>Difficulty {difficulty}</span>
          {untimed && <span className="game-host__untimed">Untimed</span>}
          {extraStats}
        </div>
        <div className="game-host__controls">
          {onShowTutorial && (
            <Button variant="ghost" onClick={onShowTutorial}>
              How to play
            </Button>
          )}
          <Button variant="secondary" onClick={onHint}>
            Hint ({hintsUsed} used)
          </Button>
          {onTogglePause && (
            <Button variant="secondary" onClick={onTogglePause}>
              {paused ? 'Resume' : 'Pause'}
            </Button>
          )}
          <Button variant="ghost" onClick={onExit}>
            Exit
          </Button>
        </div>
      </header>
      <div className="visually-hidden" role="status" aria-live="polite">
        {liveRegionMessage}
      </div>
      <div className="game-host__body">
        {paused ? <p className="game-host__paused">Paused. Press Resume to continue.</p> : children}
      </div>
    </div>
  )
}
