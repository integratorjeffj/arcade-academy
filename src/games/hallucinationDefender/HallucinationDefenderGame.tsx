import { useEffect, useReducer, useState } from 'react'
import type { ClaimCategory, HallucinationDefenderPayload } from '../../domain'
import {
  CLAIM_CATEGORY_LABELS,
  comboMultiplier,
  computeHallucinationDefenderResult,
  createInitialHallucinationDefenderState,
  hallucinationDefenderReducer,
} from '../../engine'
import { GameHostScreen } from '../../screens/GameHostScreen'
import { useGameLoop } from '../useGameLoop'
import type { GameComponentProps } from '../gameProps'
import { audioEngine } from '../../audio/AudioEngine'
import { BadgeIcon, TutorialOverlay, type BadgeIconShape, type TutorialStep } from '../../components/ui'
import { hasTutorialBeenSeen, markTutorialSeen } from '../tutorialSeen'
import './HallucinationDefenderGame.css'

const TUTORIAL_KEY = 'hallucination-defender'

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Claims come in fast',
    body: 'A work product is made of individual claims. One lands in front of you at a time -- your job is to triage it before it ships.',
  },
  {
    title: 'Sort before time runs out',
    body: 'Each claim has a countdown ring. Route it to a bin before it expires. Left too long, it auto-accepts into the work product unsorted -- the riskiest outcome there is.',
  },
  {
    title: 'Four bins, four calls',
    body: 'Supported (evidence checks out), Needs Verification (checkable but unconfirmed), Unsupported (no evidence, reject it), Opinion (a value judgment, not a fact to verify).',
  },
  {
    title: 'Chain your calls',
    body: 'Consecutive correct sorts build a combo multiplier on your score. One miss resets it to zero, but never ends the run -- keep sorting.',
  },
  {
    title: 'Two ways to get it wrong',
    body: 'Rejecting a well-supported claim is a false positive. Accepting an unsupported one is a false negative. Both cost you -- rejecting everything is not the safe choice.',
  },
]

const CATEGORIES: ClaimCategory[] = ['supported', 'needsVerification', 'unsupported', 'opinion']

const CATEGORY_ICON: Record<ClaimCategory, BadgeIconShape> = {
  supported: 'shield',
  needsVerification: 'compass',
  unsupported: 'spark',
  opinion: 'orbit',
}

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
  const [showTutorial, setShowTutorial] = useState(() => !hasTutorialBeenSeen(TUTORIAL_KEY))

  useGameLoop(
    (deltaMs) => dispatch({ type: 'TICK', deltaMs }),
    untimed || paused || state.status === 'complete' || showTutorial,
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

  const previousClaim = state.currentIndex > 0 ? state.claims[state.currentIndex - 1] : null
  const previousOutcome = previousClaim
    ? (() => {
        const classification = state.classifications[previousClaim.id]
        if (classification?.category === 'unsorted') {
          return { correct: false, text: 'Timed out -- shipped unsorted into the work product.' }
        }
        const category = classification?.category
        const correct = category !== undefined && previousClaim.correctCategories.includes(category)
        const chosenLabel = category ? CLAIM_CATEGORY_LABELS[category] : 'unclassified'
        return correct
          ? { correct: true, text: `${chosenLabel}: correct.` }
          : {
              correct: false,
              text: `${chosenLabel}: the stronger fit was ${CLAIM_CATEGORY_LABELS[previousClaim.correctCategories[0]]}.`,
            }
      })()
    : null

  const resultAnnouncement = previousOutcome ? `${previousOutcome.text} Score ${score}.` : ''
  const nextAnnouncement = currentClaim
    ? `Claim ${state.currentIndex + 1} of ${state.claims.length}: ${currentClaim.text}`
    : 'All claims sorted.'
  const liveRegionMessage = [resultAnnouncement, nextAnnouncement].filter(Boolean).join(' ')

  function classify(category: ClaimCategory) {
    if (!currentClaim) return
    if (currentClaim.correctCategories.includes(category)) audioEngine.playScore()
    else audioEngine.playMistake()
    dispatch({ type: 'CLASSIFY', claimId: currentClaim.id, category })
  }

  const multiplier = comboMultiplier(state.combo)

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
          Combo {state.combo}
          {state.combo > 1 ? ` (${multiplier.toFixed(2)}x)` : ''} &middot; Best {state.bestCombo}
        </span>
      }
    >
      {showTutorial && (
        <TutorialOverlay
          gameTitle="Hallucination Defender"
          steps={TUTORIAL_STEPS}
          onClose={(dontShowAgain) => {
            if (dontShowAgain) markTutorialSeen(TUTORIAL_KEY)
            setShowTutorial(false)
          }}
        />
      )}

      <div className="hallucination-defender">
        <p className="hallucination-defender__eyebrow data-text">Work product</p>
        <p className="hallucination-defender__work-product">{payload.workProductSummary}</p>

        {previousOutcome && (
          <p
            className={`hallucination-defender__feedback${
              previousOutcome.correct
                ? ' hallucination-defender__feedback--correct'
                : ' hallucination-defender__feedback--miss'
            }`}
          >
            {previousOutcome.text}
          </p>
        )}

        {currentClaim && (
          <div className="hallucination-defender__claim">
            {state.combo > 1 && (
              <span className="hallucination-defender__combo-badge">
                Combo &times;{multiplier.toFixed(2)}
              </span>
            )}
            <p className="hallucination-defender__claim-text">&ldquo;{currentClaim.text}&rdquo;</p>
            {!untimed && (
              <div className="hallucination-defender__timer-track" aria-hidden="true">
                <div
                  className={`hallucination-defender__timer-fill${
                    state.descendProgress > 0.7 ? ' hallucination-defender__timer-fill--urgent' : ''
                  }`}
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

        <div className="hallucination-defender__bins">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              className={`hallucination-defender__bin hallucination-defender__bin--${category}`}
              disabled={!currentClaim}
              onClick={() => classify(category)}
            >
              <BadgeIcon shape={CATEGORY_ICON[category]} size={22} />
              <span>{CLAIM_CATEGORY_LABELS[category]}</span>
            </button>
          ))}
        </div>
      </div>
    </GameHostScreen>
  )
}
