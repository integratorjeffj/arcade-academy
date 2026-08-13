import { useEffect, useReducer, useRef, useState, type KeyboardEvent } from 'react'
import type { ContextCrossingPayload, Lane, LaneOption, LaneType } from '../../domain'
import {
  SIGNAL_PENALTY,
  computeContextCrossingResult,
  contextCrossingReducer,
  createInitialContextCrossingState,
} from '../../engine'
import { GameHostScreen } from '../../screens/GameHostScreen'
import { useGameLoop } from '../useGameLoop'
import type { GameComponentProps } from '../gameProps'
import { audioEngine } from '../../audio/AudioEngine'
import { BadgeIcon, TutorialOverlay, type BadgeIconShape, type TutorialStep } from '../../components/ui'
import { hasTutorialBeenSeen, markTutorialSeen } from '../tutorialSeen'
import './ContextCrossingGame.css'

const TUTORIAL_KEY = 'context-crossing'

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Cross the workflow, stage by stage',
    body: 'Each run is a crossing broken into stages. Your token moves along the road as you clear each one.',
  },
  {
    title: 'Steer into a lane',
    body: 'Every stage lays out a few lanes, one per strategy. Use Left and Right (or click a lane) to line up your token, then commit with Enter, Space, or a click.',
  },
  {
    title: 'Watch your signal',
    body: 'Picking the wrong lane bounces you back -- it does not end the run, but it costs signal (your confidence meter) and breaks your streak. Read the workflow error, then try again.',
  },
  {
    title: 'Early gaps can resurface',
    body: 'A weak decision early in the crossing can come back to cost you later, when a downstream stage depends on it.',
  },
  {
    title: 'Cross to the far side',
    body: 'Clear every stage to complete the crossing and see your rank: how much signal you kept, your streak, and what to watch for next time.',
  },
]

const LANE_TYPE_ICON: Record<LaneType, BadgeIconShape> = {
  informationClassification: 'shield',
  verifyBeforeUse: 'target',
  clarifyVsAssume: 'compass',
  addMissingContext: 'blueprint',
  chooseTool: 'orbit',
  obtainApproval: 'arrowUp',
  checkSources: 'spark',
}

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
  const [showTutorial, setShowTutorial] = useState(() => !hasTutorialBeenSeen(TUTORIAL_KEY))

  useGameLoop(
    (deltaMs) => dispatch({ type: 'TICK', deltaMs }),
    untimed || paused || state.status === 'complete' || showTutorial,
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

  const currentLane = state.lanes[state.currentLaneIndex]

  if (state.status === 'complete') return null

  const score = Object.values(state.laneAttempts).filter((a) => a.correct).length
  const isFinalLane = state.currentLaneIndex === state.lanes.length - 1
  const earliestMiss = state.earlyMisses[0] ?? null
  // A wrong choice stays in state until the player picks correctly, so this
  // is only ever the most recent WRONG pick at the current lane -- correct
  // picks advance immediately and clear it.
  const lastWrongOption = currentLane?.options.find((o) => o.id === state.lastChoiceOptionId)

  const previousLane = state.currentLaneIndex > 0 ? state.lanes[state.currentLaneIndex - 1] : null
  const advancedAnnouncement = previousLane && !lastWrongOption ? `Correct. Score ${score}.` : ''
  const wrongAnnouncement = lastWrongOption
    ? `Workflow error. ${lastWrongOption.consequence} ${currentLane?.coaching.principle}. Signal at ${state.signalMeter}. Try again.`
    : ''
  const nextAnnouncement = currentLane
    ? `Stage ${state.currentLaneIndex + 1} of ${state.lanes.length}: ${currentLane.prompt}`
    : 'All stages complete.'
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
      onShowTutorial={() => setShowTutorial(true)}
      liveRegionMessage={liveRegionMessage}
      extraStats={
        <span>
          Stage {Math.min(state.currentLaneIndex + 1, state.lanes.length)}/{state.lanes.length}
          {state.streak > 1 ? ` · Streak ${state.streak}` : ''}
        </span>
      }
    >
      {showTutorial && (
        <TutorialOverlay
          gameTitle="Context Crossing"
          steps={TUTORIAL_STEPS}
          onClose={(dontShowAgain) => {
            if (dontShowAgain) markTutorialSeen(TUTORIAL_KEY)
            setShowTutorial(false)
          }}
        />
      )}

      <div className="context-crossing">
        <p className="context-crossing__eyebrow data-text">Mission</p>
        <p className="context-crossing__task">{payload.taskDescription}</p>

        <div className="context-crossing__board">
          <div className="context-crossing__track">
            <div
              className="context-crossing__track-fill"
              style={{
                width: `${(state.currentLaneIndex / Math.max(1, state.lanes.length - 1)) * 100}%`,
              }}
            />
            {state.lanes.map((lane, i) => (
              <div
                key={lane.id}
                className={`context-crossing__node${
                  i < state.currentLaneIndex ? ' context-crossing__node--passed' : ''
                }${i === state.currentLaneIndex ? ' context-crossing__node--current' : ''}`}
              >
                {i === state.currentLaneIndex ? <RoadToken size={14} /> : i + 1}
              </div>
            ))}
          </div>

          <div className="context-crossing__meters data-text">
            <div className="context-crossing__meter">
              <span>Signal</span>
              <div
                className="context-crossing__meter-track"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={state.signalMeter}
              >
                <div
                  className={`context-crossing__meter-fill${
                    state.signalMeter < 40
                      ? ' context-crossing__meter-fill--low'
                      : state.signalMeter < 70
                        ? ' context-crossing__meter-fill--mid'
                        : ''
                  }`}
                  style={{ width: `${state.signalMeter}%` }}
                />
              </div>
              <span>{state.signalMeter}%</span>
            </div>
          </div>
        </div>

        {currentLane && (
          <div className="context-crossing__lane" key={currentLane.id}>
            <p className="context-crossing__lane-prompt">{currentLane.prompt}</p>

            {isFinalLane && earliestMiss && (
              <div className="context-crossing__discrepancy">
                <p className="context-crossing__discrepancy-title data-text">Signal discrepancy</p>
                <p>
                  Stage {earliestMiss.laneIndex + 1} (&ldquo;{earliestMiss.prompt}&rdquo;) is still
                  costing you signal here. Confidence is at {state.signalMeter}%: this stage is
                  landing with less verification behind it than it should have.
                </p>
              </div>
            )}

            <LaneCrossing
              key={currentLane.id}
              lane={currentLane}
              icon={LANE_TYPE_ICON[currentLane.type]}
              wrongOptionIds={state.wrongOptionIdsForCurrentLane}
              lastWrongOptionId={state.lastChoiceOptionId}
              hintActive={state.hintRequestedForCurrent}
              onChoose={chooseOption}
            />

            {lastWrongOption && (
              <div className="context-crossing__consequence">
                <p className="context-crossing__consequence-title data-text">
                  Workflow error &middot; bounced back &middot; -{SIGNAL_PENALTY} signal
                </p>
                <p>{lastWrongOption.consequence}</p>
                <p className="context-crossing__coaching">{currentLane.coaching.whyItMatters}</p>
                <p className="context-crossing__coaching">
                  Principle: {currentLane.coaching.principle}. Try again below.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </GameHostScreen>
  )
}

/**
 * Owns the steering cursor and DOM focus for one stage's lanes. Mounted with
 * key={lane.id} by the parent so a fresh instance (and fresh focusedIndex
 * state) is created whenever the stage changes -- no effect-based reset needed.
 */
function LaneCrossing({
  lane,
  icon,
  wrongOptionIds,
  lastWrongOptionId,
  hintActive,
  onChoose,
}: {
  lane: Lane
  icon: BadgeIconShape
  wrongOptionIds: string[]
  lastWrongOptionId: string | null
  hintActive: boolean
  onChoose: (optionId: string, correct: boolean) => void
}) {
  const [focusedIndex, setFocusedIndex] = useState(0)
  const pathRefs = useRef<(HTMLButtonElement | null)[]>([])

  const lastWrongIndex = lastWrongOptionId
    ? lane.options.findIndex((o) => o.id === lastWrongOptionId)
    : -1
  const tokenIndex = lastWrongIndex >= 0 ? lastWrongIndex : focusedIndex
  const laneCount = lane.options.length

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      nextIndex = (focusedIndex + 1) % laneCount
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      nextIndex = (focusedIndex - 1 + laneCount) % laneCount
    }
    if (nextIndex !== null) {
      setFocusedIndex(nextIndex)
      pathRefs.current[nextIndex]?.focus()
    }
  }

  return (
    <div className="crossing-road">
      <div className="crossing-road__token-rail">
        <div
          className={`crossing-road__token${lastWrongIndex >= 0 ? ' crossing-road__token--bounced' : ''}`}
          style={{ left: `${((tokenIndex + 0.5) / laneCount) * 100}%` }}
          aria-hidden="true"
        >
          <RoadToken size={20} />
        </div>
      </div>

      <div
        className="crossing-road__lanes"
        role="group"
        aria-label="Choose a strategy to cross this stage"
        onKeyDown={handleKeyDown}
      >
        {lane.options.map((option, index) => (
          <PathTile
            key={option.id}
            buttonRef={(el) => (pathRefs.current[index] = el)}
            option={option}
            icon={icon}
            tried={wrongOptionIds.includes(option.id)}
            hinted={hintActive && option.correct}
            focused={index === focusedIndex}
            onFocusPath={() => setFocusedIndex(index)}
            onChoose={() => onChoose(option.id, option.correct)}
          />
        ))}
      </div>
    </div>
  )
}

function PathTile({
  option,
  icon,
  tried,
  hinted,
  focused,
  buttonRef,
  onFocusPath,
  onChoose,
}: {
  option: LaneOption
  icon: BadgeIconShape
  tried: boolean
  hinted: boolean
  focused: boolean
  buttonRef: (el: HTMLButtonElement | null) => void
  onFocusPath: () => void
  onChoose: () => void
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      tabIndex={focused ? 0 : -1}
      className={`path-tile${tried ? ' path-tile--tried' : ''}${hinted ? ' path-tile--hint' : ''}`}
      onFocus={onFocusPath}
      onClick={onChoose}
    >
      <span className="path-tile__sign">
        <BadgeIcon shape={icon} size={20} />
        <span className="path-tile__label">{option.label}</span>
      </span>
      <span className="path-tile__lane" aria-hidden="true" />
      {tried && <span className="path-tile__tried">Already tried</span>}
    </button>
  )
}

function RoadToken({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      role="presentation"
      aria-hidden="true"
    >
      <path d="M12 3 L20 19 L12 15 L4 19 Z" />
    </svg>
  )
}
