import { useEffect, useReducer, useState } from 'react'
import type { PromptSlot, PromptStackPayload } from '../../domain'
import {
  PROMPT_FRAME_SLOTS,
  PROMPT_SLOT_LABELS,
  computePromptStackResult,
  createInitialPromptStackState,
  promptStackReducer,
} from '../../engine'
import { GameHostScreen } from '../../screens/GameHostScreen'
import { useGameLoop } from '../useGameLoop'
import type { GameComponentProps } from '../gameProps'
import { audioEngine } from '../../audio/AudioEngine'
import './PromptStackGame.css'

export function PromptStackGame({
  challenge,
  title,
  untimed,
  onComplete,
  onExit,
}: GameComponentProps) {
  const payload = challenge.payload as PromptStackPayload
  const [state, dispatch] = useReducer(promptStackReducer, undefined, () =>
    createInitialPromptStackState(payload, Date.now()),
  )
  const [paused, setPaused] = useState(false)

  useGameLoop(
    (deltaMs) => dispatch({ type: 'TICK', deltaMs }),
    untimed || paused || state.status === 'complete',
  )

  useEffect(() => {
    if (state.status !== 'complete') return
    const result = computePromptStackResult({
      challengeId: challenge.id,
      skillIds: challenge.skillIds,
      difficulty: challenge.difficulty,
      state,
    })
    onComplete(result)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status])

  if (state.status === 'complete') return null

  const currentToken = state.tokens[state.currentIndex]
  const scoreSoFar = Object.entries(state.placements).filter(
    ([tokenId, slot]) => state.tokens.find((t) => t.id === tokenId)?.correctSlot === slot,
  ).length

  function placedTokensFor(slot: PromptSlot) {
    return state.tokens.filter((t) => state.placements[t.id] === slot)
  }

  function placeToken(slot: PromptSlot) {
    if (!currentToken) return
    if (slot === currentToken.correctSlot) audioEngine.playScore()
    else audioEngine.playMistake()
    dispatch({ type: 'PLACE_TOKEN', tokenId: currentToken.id, slot })
  }

  const previousToken = state.currentIndex > 0 ? state.tokens[state.currentIndex - 1] : null
  const resultAnnouncement = previousToken
    ? (() => {
        const placedSlot = state.placements[previousToken.id]
        const correct = placedSlot === previousToken.correctSlot
        return correct
          ? `${previousToken.label}: correct, ${PROMPT_SLOT_LABELS[placedSlot]}. Score ${scoreSoFar}.`
          : `${previousToken.label}: routed to ${PROMPT_SLOT_LABELS[placedSlot]}, the stronger fit was ${PROMPT_SLOT_LABELS[previousToken.correctSlot]}. Score ${scoreSoFar}.`
      })()
    : ''
  const nextAnnouncement = currentToken
    ? `Token ${state.currentIndex + 1} of ${state.tokens.length}: ${currentToken.label}.`
    : 'All tokens placed.'
  const liveRegionMessage = [resultAnnouncement, nextAnnouncement].filter(Boolean).join(' ')

  return (
    <GameHostScreen
      title={title}
      score={scoreSoFar}
      difficulty={challenge.difficulty}
      hintsUsed={state.hintsUsed}
      untimed={untimed}
      paused={paused}
      onTogglePause={() => setPaused((p) => !p)}
      onHint={() => dispatch({ type: 'REQUEST_HINT' })}
      onExit={onExit}
      liveRegionMessage={liveRegionMessage}
    >
      <p className="prompt-stack__scenario">{payload.scenario}</p>

      {currentToken && (
        <div
          className="prompt-stack__staging"
          style={{ transform: `translateY(${state.descendProgress * 12}px)` }}
        >
          <p className="prompt-stack__token-label">{currentToken.label}</p>
          <p className="prompt-stack__token-text">{currentToken.text}</p>
          {state.hintRequestedForCurrent && (
            <p className="prompt-stack__hint">
              Hint: this belongs in <strong>{PROMPT_SLOT_LABELS[currentToken.correctSlot]}</strong>.
            </p>
          )}
        </div>
      )}

      <div className="prompt-stack__frame">
        {PROMPT_FRAME_SLOTS.map((slot) => (
          <button
            key={slot}
            type="button"
            className="prompt-stack__slot"
            disabled={!currentToken}
            onClick={() => placeToken(slot)}
          >
            <span className="prompt-stack__slot-label">{PROMPT_SLOT_LABELS[slot]}</span>
            <ul className="prompt-stack__slot-items">
              {placedTokensFor(slot).map((t) => (
                <li key={t.id}>{t.label}</li>
              ))}
            </ul>
          </button>
        ))}
      </div>

      <button
        type="button"
        className="prompt-stack__discard"
        disabled={!currentToken}
        onClick={() => placeToken('discard')}
      >
        <span className="prompt-stack__slot-label">Discard</span>
        <ul className="prompt-stack__slot-items">
          {placedTokensFor('discard').map((t) => (
            <li key={t.id}>{t.label}</li>
          ))}
        </ul>
      </button>
    </GameHostScreen>
  )
}
