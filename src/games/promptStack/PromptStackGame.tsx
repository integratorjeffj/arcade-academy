import { useEffect, useReducer, useState, type DragEvent } from 'react'
import type { PromptSlot, PromptStackPayload, PromptToken } from '../../domain'
import {
  PROMPT_FRAME_SLOTS,
  PROMPT_SLOT_LABELS,
  allCardsPlaced,
  computePromptStackResult,
  createInitialPromptStackState,
  promptStackReducer,
} from '../../engine'
import { GameHostScreen } from '../../screens/GameHostScreen'
import { useGameLoop } from '../useGameLoop'
import type { GameComponentProps } from '../gameProps'
import { audioEngine } from '../../audio/AudioEngine'
import { TutorialOverlay, type TutorialStep } from '../../components/ui'
import { hasTutorialBeenSeen, markTutorialSeen } from '../tutorialSeen'
import './PromptStackGame.css'

const TUTORIAL_KEY = 'prompt-stack'

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Build the prompt, piece by piece',
    body: 'Every mission gives you a scenario and a deck of prompt-component cards. Your job: route each card into the slot where it belongs.',
  },
  {
    title: 'Pick up a card',
    body: 'Tap a card in your hand to pick it up. It lifts and glows so you know it is active.',
  },
  {
    title: 'Place it in the frame',
    body: 'With a card active, tap a slot in the frame to drop it there. Changed your mind? Tap a placed card to send it back to your hand.',
  },
  {
    title: 'Not everything belongs',
    body: 'Some cards are noise: vague instructions, irrelevant facts, or padding that sounds good but adds nothing. Route those to Discard.',
  },
  {
    title: 'Submit when the stack feels right',
    body: 'Correctness stays hidden while you build. Submit once every card has a home to see your full PROMPT STRENGTH breakdown.',
  },
]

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
  const [showTutorial, setShowTutorial] = useState(() => !hasTutorialBeenSeen(TUTORIAL_KEY))

  useGameLoop(
    (deltaMs) => dispatch({ type: 'TICK', deltaMs }),
    untimed || paused || state.status === 'complete' || showTutorial,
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

  const handTokens = state.tokens.filter((t) => state.placements[t.id] === undefined)
  const cardsPlaced = state.tokens.length - handTokens.length
  const activeToken = state.tokens.find((t) => t.id === state.activeCardId) ?? null
  const canSubmit = allCardsPlaced(state)
  const remaining = state.tokens.length - cardsPlaced

  function placedTokensFor(slot: PromptSlot) {
    return state.tokens.filter((t) => state.placements[t.id] === slot)
  }

  function placeCard(tokenId: string, slot: PromptSlot) {
    audioEngine.playPlace()
    dispatch({ type: 'PLACE_CARD', tokenId, slot })
  }

  function handleNativeDrop(event: DragEvent<HTMLDivElement>, slot: PromptSlot) {
    event.preventDefault()
    const tokenId = event.dataTransfer.getData('text/plain')
    if (tokenId) placeCard(tokenId, slot)
  }

  const liveRegionMessage = activeToken
    ? `${activeToken.label} picked up. Choose a slot to place it.`
    : `${cardsPlaced} of ${state.tokens.length} cards placed.`

  return (
    <GameHostScreen
      title={title}
      score={cardsPlaced}
      scoreLabel="Cards placed"
      difficulty={challenge.difficulty}
      hintsUsed={state.hintsUsed}
      untimed={untimed}
      paused={paused}
      onTogglePause={() => setPaused((p) => !p)}
      onHint={() => activeToken && dispatch({ type: 'REQUEST_HINT', tokenId: activeToken.id })}
      onExit={onExit}
      onShowTutorial={() => setShowTutorial(true)}
      liveRegionMessage={liveRegionMessage}
      extraStats={<span>Prompt strength: hidden</span>}
    >
      {showTutorial && (
        <TutorialOverlay
          gameTitle="Prompt Stack"
          steps={TUTORIAL_STEPS}
          onClose={(dontShowAgain) => {
            if (dontShowAgain) markTutorialSeen(TUTORIAL_KEY)
            setShowTutorial(false)
          }}
        />
      )}

      <div className="prompt-stack">
        <p className="prompt-stack__eyebrow data-text">Mission</p>
        <p className="prompt-stack__scenario">{payload.scenario}</p>

        <section aria-label="Cards in hand" className="prompt-stack__hand">
          {handTokens.length === 0 ? (
            <p className="prompt-stack__hand-empty">
              Every card is placed. Submit when the stack feels right.
            </p>
          ) : (
            handTokens.map((tokenItem) => (
              <Card
                key={tokenItem.id}
                token={tokenItem}
                active={tokenItem.id === state.activeCardId}
                hinted={state.hintedTokenIds.includes(tokenItem.id)}
                onSelect={() => dispatch({ type: 'SELECT_CARD', tokenId: tokenItem.id })}
              />
            ))
          )}
        </section>

        <div className="prompt-stack__frame">
          {PROMPT_FRAME_SLOTS.map((slot) => (
            <SlotTarget
              key={slot}
              label={PROMPT_SLOT_LABELS[slot]}
              tokens={placedTokensFor(slot)}
              targetable={activeToken !== null}
              onDropActive={() => activeToken && placeCard(activeToken.id, slot)}
              onNativeDrop={(event) => handleNativeDrop(event, slot)}
              onReturnCard={(tokenId) => dispatch({ type: 'RETURN_CARD', tokenId })}
            />
          ))}
          <SlotTarget
            label="Discard"
            variant="discard"
            tokens={placedTokensFor('discard')}
            targetable={activeToken !== null}
            onDropActive={() => activeToken && placeCard(activeToken.id, 'discard')}
            onNativeDrop={(event) => handleNativeDrop(event, 'discard')}
            onReturnCard={(tokenId) => dispatch({ type: 'RETURN_CARD', tokenId })}
          />
        </div>

        <div className="prompt-stack__submit-row">
          <p className="prompt-stack__submit-hint data-text">
            {canSubmit
              ? 'Prompt strength: hidden until you submit'
              : `${remaining} card${remaining === 1 ? '' : 's'} left to place`}
          </p>
          <button
            type="button"
            className="prompt-stack__submit"
            disabled={!canSubmit}
            onClick={() => dispatch({ type: 'SUBMIT' })}
          >
            Submit stack
          </button>
        </div>
      </div>
    </GameHostScreen>
  )
}

function Card({
  token,
  active,
  hinted,
  onSelect,
}: {
  token: PromptToken
  active: boolean
  hinted: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      className={`prompt-card${active ? ' prompt-card--active' : ''}`}
      aria-pressed={active}
      draggable
      onDragStart={(event) => event.dataTransfer.setData('text/plain', token.id)}
      onClick={onSelect}
    >
      <span className="prompt-card__label">{token.label}</span>
      <span className="prompt-card__text">{token.text}</span>
      {active && hinted && (
        <span className="prompt-card__hint">
          Hint: belongs in <strong>{PROMPT_SLOT_LABELS[token.correctSlot]}</strong>
        </span>
      )}
    </button>
  )
}

function SlotTarget({
  label,
  tokens,
  targetable,
  variant = 'frame',
  onDropActive,
  onNativeDrop,
  onReturnCard,
}: {
  label: string
  tokens: PromptToken[]
  targetable: boolean
  variant?: 'frame' | 'discard'
  onDropActive: () => void
  onNativeDrop: (event: DragEvent<HTMLDivElement>) => void
  onReturnCard: (tokenId: string) => void
}) {
  return (
    <div
      className={`prompt-slot prompt-slot--${variant}${targetable ? ' prompt-slot--targetable' : ''}`}
      onDragOver={(event) => event.preventDefault()}
      onDrop={onNativeDrop}
    >
      <button type="button" className="prompt-slot__target" disabled={!targetable} onClick={onDropActive}>
        <span className="prompt-slot__label">{label}</span>
        {tokens.length === 0 && targetable && <span className="prompt-slot__cue">Drop here</span>}
      </button>
      {tokens.length > 0 && (
        <ul className="prompt-slot__items">
          {tokens.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                className="prompt-slot__chip"
                onClick={() => onReturnCard(t.id)}
              >
                {t.label}
                <span aria-hidden="true"> ×</span>
                <span className="visually-hidden">Return {t.label} to hand</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
