import { useEffect, useReducer, useState } from 'react'
import type { ContextCrossingPayload, Lane, LaneOption, LaneType } from '../../domain'
import {
  SIGNAL_PENALTY,
  computeContextCrossingResult,
  contextCrossingReducer,
  createInitialContextCrossingState,
} from '../../engine'
import { GameHostScreen } from '../../screens/GameHostScreen'
import { useGameLoop } from '../useGameLoop'
import { useActionKey, useGridMovementKeys, type Direction } from '../useGridMovement'
import type { GameComponentProps } from '../gameProps'
import { audioEngine } from '../../audio/AudioEngine'
import {
  BadgeIcon,
  DPad,
  TutorialOverlay,
  type BadgeIconShape,
  type TutorialStep,
} from '../../components/ui'
import { hasTutorialBeenSeen, markTutorialSeen } from '../tutorialSeen'
import './ContextCrossingGame.css'

const TUTORIAL_KEY = 'context-crossing'

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Cross the workflow, stage by stage',
    body: 'Each run is a crossing broken into stages. You pilot a token across a road of strategy lanes, one stage at a time.',
  },
  {
    title: 'Steer, then cross',
    body: 'Use Left/Right (or A/D, or the on-screen pad) to line your token up with a lane. Press Up, W, Enter, or Space to cross into it -- that commits to that strategy.',
  },
  {
    title: 'Prefer clicking?',
    body: 'A plain "Choose directly" list is always available below the road and does exactly the same thing, with no piloting required.',
  },
  {
    title: 'Watch your signal',
    body: 'Crossing into the wrong lane bounces you back -- it does not end the run, but it costs signal (your confidence meter) and breaks your streak. Read the workflow error, then try again.',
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

            <SignalRoad
              key={currentLane.id}
              lane={currentLane}
              icon={LANE_TYPE_ICON[currentLane.type]}
              wrongOptionIds={state.wrongOptionIdsForCurrentLane}
              lastWrongOptionId={state.lastChoiceOptionId}
              hintActive={state.hintRequestedForCurrent}
              paused={paused || showTutorial}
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
 * Owns the strafe position for one stage's road. Mounted with key={lane.id}
 * by the parent so a fresh instance (and fresh position state) is created
 * whenever the stage changes -- no effect-based reset needed.
 */
function SignalRoad({
  lane,
  icon,
  wrongOptionIds,
  lastWrongOptionId,
  hintActive,
  paused,
  onChoose,
}: {
  lane: Lane
  icon: BadgeIconShape
  wrongOptionIds: string[]
  lastWrongOptionId: string | null
  hintActive: boolean
  paused: boolean
  onChoose: (optionId: string, correct: boolean) => void
}) {
  const laneCount = lane.options.length
  const [col, setCol] = useState(Math.floor((laneCount - 1) / 2))

  const isBounced = lastWrongOptionId !== null

  function commit(index: number) {
    const option = lane.options[index]
    if (!option) return
    setCol(index)
    onChoose(option.id, option.correct)
  }

  function handleMove(direction: Direction) {
    if (direction === 'left') setCol((c) => Math.max(0, c - 1))
    else if (direction === 'right') setCol((c) => Math.min(laneCount - 1, c + 1))
    else if (direction === 'up') commit(col)
  }

  useGridMovementKeys(handleMove, !paused)
  useActionKey(() => commit(col), !paused)

  return (
    <div className="crossing-road">
      <div className="crossing-road__token-rail">
        <div
          className={`crossing-road__token${isBounced ? ' crossing-road__token--bounced' : ''}`}
          style={{ left: `${((col + 0.5) / laneCount) * 100}%` }}
          aria-hidden="true"
        >
          <RoadToken size={20} />
        </div>
      </div>

      <div className="crossing-road__lanes" aria-hidden="true">
        {lane.options.map((option, index) => (
          <PathTile
            key={option.id}
            option={option}
            icon={icon}
            tried={wrongOptionIds.includes(option.id)}
            hinted={hintActive && option.correct}
            onChoose={() => commit(index)}
          />
        ))}
      </div>

      <div className="crossing-road__controls">
        <DPad onMove={handleMove} disabled={paused} />
        <p className="crossing-road__hint data-text">
          Left/Right to steer &middot; Up, Enter, or Space to cross
        </p>
      </div>

      <div className="crossing-road__direct" role="group" aria-label="Choose a strategy directly">
        <p className="crossing-road__direct-label data-text">Choose directly</p>
        <div className="crossing-road__direct-list">
          {lane.options.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`crossing-road__direct-option${
                wrongOptionIds.includes(option.id) ? ' crossing-road__direct-option--tried' : ''
              }`}
              onClick={() => onChoose(option.id, option.correct)}
            >
              {option.label}
              {wrongOptionIds.includes(option.id) && (
                <span className="visually-hidden"> (already tried)</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function PathTile({
  option,
  icon,
  tried,
  hinted,
  onChoose,
}: {
  option: LaneOption
  icon: BadgeIconShape
  tried: boolean
  hinted: boolean
  onChoose: () => void
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      className={`path-tile${tried ? ' path-tile--tried' : ''}${hinted ? ' path-tile--hint' : ''}`}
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
