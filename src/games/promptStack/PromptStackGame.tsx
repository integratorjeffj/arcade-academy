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
import {
  clampPosition,
  samePosition,
  stepPosition,
  useActionKey,
  useGridMovementKeys,
  type Direction,
  type GridPosition,
} from '../useGridMovement'
import {
  MAZE_COLS,
  MAZE_ROWS,
  ROOM_ROW,
  createInitialMazeState,
  mazeReducer,
  pelletPositionForIndex,
  roomSlotForCol,
} from './promptStackMaze'
import type { GameComponentProps } from '../gameProps'
import { audioEngine } from '../../audio/AudioEngine'
import { DPad, TutorialOverlay, type TutorialStep } from '../../components/ui'
import { hasTutorialBeenSeen, markTutorialSeen } from '../tutorialSeen'
import './PromptStackGame.css'

const TUTORIAL_KEY = 'prompt-stack'

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Build the prompt, piece by piece',
    body: 'Every mission gives you a scenario and a maze of prompt-component pieces. Your job: carry each one into the room where it belongs.',
  },
  {
    title: 'Walk onto a piece to carry it',
    body: 'Move with the arrow keys, WASD, or the on-screen pad. Step onto a piece on the floor and you pick it up automatically.',
  },
  {
    title: 'Walk into a room to place it',
    body: 'The rooms along the top are the prompt slots. Walk in while carrying a piece to place it there. Changed your mind? Click a placed piece to send it back to the floor.',
  },
  {
    title: 'Avoid the Noise ghost',
    body: 'It patrols the floor. Run into it while carrying a piece and the piece drops back to where it started -- not a penalty, just a chance to reconsider.',
  },
  {
    title: 'Submit when the stack feels right',
    body: 'Correctness stays hidden while you build. Submit once every piece has a home to see your full PROMPT STRENGTH breakdown.',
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
  const [maze, dispatchMaze] = useReducer(mazeReducer, undefined, createInitialMazeState)
  const [paused, setPaused] = useState(false)
  const [showTutorial, setShowTutorial] = useState(() => !hasTutorialBeenSeen(TUTORIAL_KEY))

  // The ghost's patrol is gated by untimed mode -- no moving hazard when
  // untimed, matching every other timer in this app. The player's own
  // movement is a separate concern and must never be gated by untimed;
  // only pausing, completion, or the tutorial should freeze the player.
  const gameLoopPaused = untimed || paused || state.status === 'complete' || showTutorial
  const movementDisabled = paused || state.status === 'complete' || showTutorial

  useGameLoop((deltaMs) => {
    dispatch({ type: 'TICK', deltaMs })
    dispatchMaze({ type: 'GHOST_TICK', deltaMs })
  }, gameLoopPaused)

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

  function placeCard(tokenId: string, slot: PromptSlot) {
    audioEngine.playPlace()
    dispatch({ type: 'PLACE_CARD', tokenId, slot })
  }

  function resolveContact(position: GridPosition) {
    if (position.row === ROOM_ROW) {
      if (state.activeCardId) placeCard(state.activeCardId, roomSlotForCol(position.col))
      return
    }
    if (!state.activeCardId) {
      const pelletIndex = state.tokens.findIndex(
        (t, i) => state.placements[t.id] === undefined && samePosition(pelletPositionForIndex(i), position),
      )
      if (pelletIndex >= 0) dispatch({ type: 'SELECT_CARD', tokenId: state.tokens[pelletIndex].id })
      return
    }
    if (samePosition(position, maze.ghost)) {
      dispatch({ type: 'SELECT_CARD', tokenId: state.activeCardId })
    }
  }

  function handleMove(direction: Direction) {
    const next = clampPosition(stepPosition(maze.player, direction), MAZE_ROWS, MAZE_COLS)
    dispatchMaze({ type: 'MOVE_PLAYER', direction })
    resolveContact(next)
  }

  useGridMovementKeys(handleMove, !movementDisabled)
  useActionKey(() => resolveContact(maze.player), !movementDisabled)

  if (state.status === 'complete') return null

  const handTokens = state.tokens.filter((t) => state.placements[t.id] === undefined)
  const cardsPlaced = state.tokens.length - handTokens.length
  const activeToken = state.tokens.find((t) => t.id === state.activeCardId) ?? null
  const canSubmit = allCardsPlaced(state)
  const remaining = state.tokens.length - cardsPlaced
  const floorTokens = handTokens.filter((t) => t.id !== state.activeCardId)

  function placedTokensFor(slot: PromptSlot) {
    return state.tokens.filter((t) => state.placements[t.id] === slot)
  }

  function handleNativeDrop(event: DragEvent<HTMLDivElement>, slot: PromptSlot) {
    event.preventDefault()
    const tokenId = event.dataTransfer.getData('text/plain')
    if (tokenId) placeCard(tokenId, slot)
  }

  const liveRegionMessage = activeToken
    ? `Carrying ${activeToken.label}. Walk into a room to place it, or into the ghost to drop it.`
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

        {activeToken && (
          <div className="prompt-stack__carrying">
            <p className="prompt-stack__carrying-label data-text">Carrying</p>
            <p className="prompt-stack__carrying-title">{activeToken.label}</p>
            <p className="prompt-stack__carrying-text">{activeToken.text}</p>
            {state.hintedTokenIds.includes(activeToken.id) && (
              <p className="prompt-card__hint">
                Hint: belongs in <strong>{PROMPT_SLOT_LABELS[activeToken.correctSlot]}</strong>
              </p>
            )}
          </div>
        )}

        <div className="maze">
          <div className="maze__grid">
            {Array.from({ length: MAZE_ROWS }, (_, row) =>
              Array.from({ length: MAZE_COLS }, (_, col) => {
                if (row === ROOM_ROW) {
                  const slot = roomSlotForCol(col)
                  return (
                    <div key={`${row}-${col}`} className="maze__cell maze__cell--room">
                      <span className="maze__room-label">{PROMPT_SLOT_LABELS[slot]}</span>
                    </div>
                  )
                }
                return <div key={`${row}-${col}`} className="maze__cell" />
              }),
            )}

            {state.tokens.map((token, index) => {
              if (state.placements[token.id] !== undefined || token.id === state.activeCardId) return null
              const pos = pelletPositionForIndex(index)
              return (
                <div
                  key={token.id}
                  className="maze__pellet"
                  style={{
                    left: `${((pos.col + 0.5) / MAZE_COLS) * 100}%`,
                    top: `${((pos.row + 0.5) / MAZE_ROWS) * 100}%`,
                  }}
                >
                  <span className="maze__pellet-dot" aria-hidden="true" />
                  <span className="maze__pellet-label">{token.label}</span>
                </div>
              )
            })}

            <div
              className="maze__ghost"
              style={{
                left: `${((maze.ghost.col + 0.5) / MAZE_COLS) * 100}%`,
                top: `${((maze.ghost.row + 0.5) / MAZE_ROWS) * 100}%`,
              }}
              aria-hidden="true"
            >
              <GhostIcon />
            </div>

            <div
              className={`maze__player${activeToken ? ' maze__player--carrying' : ''}`}
              style={{
                left: `${((maze.player.col + 0.5) / MAZE_COLS) * 100}%`,
                top: `${((maze.player.row + 0.5) / MAZE_ROWS) * 100}%`,
              }}
              aria-hidden="true"
            >
              <PlayerIcon />
            </div>
          </div>

          <div className="maze__controls">
            <DPad onMove={handleMove} disabled={movementDisabled} />
            <p className="maze__hint data-text">Arrow keys/WASD to move &middot; Enter/Space to act</p>
          </div>
        </div>

        <div className="prompt-stack__direct">
          <p className="prompt-stack__direct-label data-text">Or choose directly</p>

          <section aria-label="Cards in hand" className="prompt-stack__hand">
            {floorTokens.length === 0 && !activeToken ? (
              <p className="prompt-stack__hand-empty">
                Every card is placed. Submit when the stack feels right.
              </p>
            ) : (
              floorTokens.map((tokenItem) => (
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
              <button type="button" className="prompt-slot__chip" onClick={() => onReturnCard(t.id)}>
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

function PlayerIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" role="presentation">
      <circle cx="12" cy="12" r="9" />
    </svg>
  )
}

function GhostIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" role="presentation">
      <path d="M12 3 C7 3 4 6.5 4 11 V19 L7 17 L9.5 19 L12 17 L14.5 19 L17 17 L20 19 V11 C20 6.5 17 3 12 3 Z" />
    </svg>
  )
}
