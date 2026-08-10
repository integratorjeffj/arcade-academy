import { useEffect, useReducer, useState } from 'react'
import type { ClaimCategory, HallucinationDefenderPayload } from '../../domain'
import {
  CLAIM_CATEGORY_LABELS,
  computeHallucinationDefenderResult,
  createInitialHallucinationDefenderState,
  hallucinationDefenderReducer,
} from '../../engine'
import { GameHostScreen } from '../../screens/GameHostScreen'
import { useGameLoop } from '../useGameLoop'
import type { GameComponentProps } from '../gameProps'
import './HallucinationDefenderGame.css'

const CATEGORIES: ClaimCategory[] = ['supported', 'needsVerification', 'unsupported', 'opinion']

export function HallucinationDefenderGame({
  challenge,
  title,
  untimed,
  onComplete,
  onExit,
}: GameComponentProps) {
  const payload = challenge.payload as HallucinationDefenderPayload
  const [state, dispatch] = useReducer(hallucinationDefenderReducer, undefined, () =>
    createInitialHallucinationDefenderState(payload),
  )
  const [paused, setPaused] = useState(false)

  useGameLoop(
    (deltaMs) => dispatch({ type: 'TICK', deltaMs }),
    untimed || paused || state.status === 'complete',
  )

  useEffect(() => {
    if (state.status !== 'complete') return
    const result = computeHallucinationDefenderResult({
      challengeId: challenge.id,
      skillIds: challenge.skillIds,
      difficulty: challenge.difficulty,
      state,
    })
    onComplete(result)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status])

  if (state.status === 'complete') return null

  const currentClaim = state.claims[state.currentIndex]
  const score = Object.entries(state.classifications).filter(([claimId, c]) => {
    const claim = state.claims.find((cl) => cl.id === claimId)
    return claim && c.category !== 'unsorted' && claim.correctCategories.includes(c.category)
  }).length

  const liveRegionMessage = currentClaim
    ? `Claim ${state.currentIndex + 1} of ${state.claims.length}: ${currentClaim.text}`
    : ''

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
      <p className="hallucination-defender__work-product">
        Work product: {payload.workProductSummary}
      </p>

      {currentClaim && (
        <div
          className="hallucination-defender__claim"
          style={{ opacity: 1 - state.descendProgress * 0.3 }}
        >
          <p className="hallucination-defender__claim-text">&ldquo;{currentClaim.text}&rdquo;</p>
          {!untimed && (
            <div className="hallucination-defender__timer-track" aria-hidden="true">
              <div
                className="hallucination-defender__timer-fill"
                style={{ width: `${Math.min(100, state.descendProgress * 100)}%` }}
              />
            </div>
          )}
          {state.hintRequestedForCurrent && (
            <p className="hallucination-defender__hint">
              Hint: the strongest classification here is{' '}
              <strong>{CLAIM_CATEGORY_LABELS[currentClaim.correctCategories[0]]}</strong>.
            </p>
          )}
        </div>
      )}

      <div className="hallucination-defender__categories">
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            className={`hallucination-defender__category hallucination-defender__category--${category}`}
            disabled={!currentClaim}
            onClick={() =>
              currentClaim && dispatch({ type: 'CLASSIFY', claimId: currentClaim.id, category })
            }
          >
            {CLAIM_CATEGORY_LABELS[category]}
          </button>
        ))}
      </div>
    </GameHostScreen>
  )
}
