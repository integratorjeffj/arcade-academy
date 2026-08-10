import { useEffect, useReducer, useState } from 'react'
import type { ContextCrossingPayload } from '../../domain'
import {
  computeContextCrossingResult,
  contextCrossingReducer,
  createInitialContextCrossingState,
} from '../../engine'
import { GameHostScreen } from '../../screens/GameHostScreen'
import { useGameLoop } from '../useGameLoop'
import type { GameComponentProps } from '../gameProps'
import { audioEngine } from '../../audio/AudioEngine'
import './ContextCrossingGame.css'

export function ContextCrossingGame({
  challenge,
  title,
  untimed,
  onComplete,
  onExit,
}: GameComponentProps) {
  const payload = challenge.payload as ContextCrossingPayload
  const [state, dispatch] = useReducer(contextCrossingReducer, undefined, () =>
    createInitialContextCrossingState(payload),
  )
  const [paused, setPaused] = useState(false)

  useGameLoop(
    (deltaMs) => dispatch({ type: 'TICK', deltaMs }),
    untimed || paused || state.status === 'complete',
  )

  useEffect(() => {
    if (state.status !== 'complete') return
    const result = computeContextCrossingResult({
      challengeId: challenge.id,
      skillIds: challenge.skillIds,
      difficulty: challenge.difficulty,
      state,
    })
    onComplete(result)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status])

  if (state.status === 'complete') return null

  const currentLane = state.lanes[state.currentLaneIndex]
  const score = Object.values(state.laneAttempts).filter((a) => a.correct).length
  // A wrong choice stays in state until the player picks correctly, so this
  // is only ever the most recent WRONG pick at the current lane -- correct
  // picks advance immediately and clear it.
  const lastWrongOption = currentLane?.options.find((o) => o.id === state.lastChoiceOptionId)

  const previousLane = state.currentLaneIndex > 0 ? state.lanes[state.currentLaneIndex - 1] : null
  // Advancing only ever happens on a correct choice, so if we just moved to a
  // new lane (no wrong option pending here), the previous lane was correct.
  const advancedAnnouncement = previousLane && !lastWrongOption ? `Correct. Score ${score}.` : ''
  const wrongAnnouncement = lastWrongOption
    ? `${lastWrongOption.consequence} ${currentLane?.coaching.principle}. Try again.`
    : ''
  const nextAnnouncement = currentLane
    ? `Lane ${state.currentLaneIndex + 1} of ${state.lanes.length}: ${currentLane.prompt}`
    : 'All lanes complete.'
  const liveRegionMessage = [advancedAnnouncement, wrongAnnouncement, nextAnnouncement]
    .filter(Boolean)
    .join(' ')

  function chooseOption(optionId: string, correct: boolean) {
    if (!currentLane) return
    if (correct) audioEngine.playScore()
    else audioEngine.playMistake()
    dispatch({ type: 'CHOOSE_OPTION', laneId: currentLane.id, optionId })
  }

  return (
    <GameHostScreen
      title={title}
      score={score}
      difficulty={challenge.difficulty}
      hintsUsed={state.hintsUsed}
      untimed={untimed}
      paused={paused}
      onTogglePause={() => setPaused((p) => !p)}
      onHint={() => dispatch({ type: 'REQUEST_HINT' })}
      onExit={onExit}
      liveRegionMessage={liveRegionMessage}
    >
      <p className="context-crossing__task">{payload.taskDescription}</p>

      {currentLane && (
        <div className="context-crossing__lane">
          <p className="context-crossing__lane-prompt">{currentLane.prompt}</p>

          <div className="context-crossing__options">
            {currentLane.options.map((option) => {
              const tried = state.wrongOptionIdsForCurrentLane.includes(option.id)
              const isHinted = state.hintRequestedForCurrent && option.correct
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`context-crossing__option${tried ? ' context-crossing__option--tried' : ''}${isHinted ? ' context-crossing__option--hint' : ''}`}
                  onClick={() => chooseOption(option.id, option.correct)}
                >
                  {option.label}
                  {tried && <span className="context-crossing__tried-note"> (already tried)</span>}
                </button>
              )
            })}
          </div>

          {lastWrongOption && (
            <div className="context-crossing__consequence context-crossing__consequence--weaker">
              <p>{lastWrongOption.consequence}</p>
              <p className="context-crossing__coaching">{currentLane.coaching.whyItMatters}</p>
              <p className="context-crossing__coaching">
                Principle: {currentLane.coaching.principle}. Try again below.
              </p>
            </div>
          )}
        </div>
      )}
    </GameHostScreen>
  )
}
