import type { ChallengeResult, Course, DecisionRecord } from '../domain'
import type { ScreenState } from '../app/screenState'
import { getBadge } from '../content/badges'
import { REQUIRED_SLOT_BONUS, VERBOSITY_PENALTY } from '../engine'
import { BadgeIcon, Button, MasteryBar, Panel, type BadgeIconShape } from '../components/ui'
import './ResultsScreen.css'

type ResultsScreen = Extract<ScreenState, { name: 'results' }>

export interface ResultsScreenProps {
  screen: ResultsScreen
  course: Course
  onRetry: () => void
  onContinue: () => void
}

export function ResultsScreen({ screen, course, onRetry, onContinue }: ResultsScreenProps) {
  return (
    <div className="results-screen">
      {screen.kind === 'challenge' ? (
        <ChallengeResultsBody screen={screen} course={course} />
      ) : (
        <BossResultsBody screen={screen} />
      )}

      <div className="results-screen__actions">
        <Button variant="secondary" onClick={onRetry}>
          Retry
        </Button>
        <Button variant="primary" onClick={onContinue}>
          Continue
        </Button>
      </div>
    </div>
  )
}

function ChallengeResultsBody({
  screen,
  course,
}: {
  screen: Extract<ResultsScreen, { kind: 'challenge' }>
  course: Course
}) {
  const { result, outcome } = screen
  const accuracyPercent = Math.round(result.accuracy * 100)
  const accuracyLabel = result.gameMode === 'prompt-stack' ? 'Prompt strength' : 'Accuracy'
  const headline =
    result.gameMode === 'context-crossing'
      ? 'Crossing complete'
      : result.gameMode === 'prompt-stack'
        ? 'Build complete'
        : result.gameMode === 'hallucination-defender'
          ? 'Triage complete'
          : 'Results'
  const isNewBest =
    outcome.previousBestAccuracyForGameMode !== null &&
    result.accuracy > outcome.previousBestAccuracyForGameMode
  const isPerfectStack = result.gameMode === 'prompt-stack' && result.accuracy === 1

  return (
    <>
      <Panel className="results-screen__summary">
        <div className="results-screen__headline-row">
          <h1>{headline}</h1>
          {isNewBest && <span className="results-screen__ribbon">New best</span>}
          {isPerfectStack && <span className="results-screen__ribbon">Perfect stack</span>}
        </div>
        <dl className="results-screen__stat-grid data-text">
          <div>
            <dt>{accuracyLabel}</dt>
            <dd>{accuracyPercent}%</dd>
          </div>
          <div>
            <dt>XP earned</dt>
            <dd>
              +{outcome.xpAwarded}
              {outcome.isFirstCompletion && (
                <span className="results-screen__bonus"> (first clear)</span>
              )}
            </dd>
          </div>
          <div>
            <dt>Hints used</dt>
            <dd>{result.hintsUsed}</dd>
          </div>
        </dl>
        {outcome.newLevel > outcome.previousLevel && (
          <p className="results-screen__level-up">Level up! Now level {outcome.newLevel}.</p>
        )}
      </Panel>

      {result.gameMode === 'prompt-stack' && <PromptStrengthBreakdown result={result} />}
      {result.gameMode === 'context-crossing' && <CrossingCompletePanel result={result} />}
      {result.gameMode === 'hallucination-defender' && <TriageCompletePanel result={result} />}

      {(result.falsePositives !== undefined || result.falseNegatives !== undefined) && (
        <Panel className="results-screen__calibration">
          <h2>Calibration</h2>
          <dl className="results-screen__stat-grid data-text">
            <div>
              <dt>False negatives</dt>
              <dd>{result.falseNegatives ?? 0}</dd>
            </div>
            <div>
              <dt>False positives</dt>
              <dd>{result.falsePositives ?? 0}</dd>
            </div>
          </dl>
          <p className="results-screen__calibration-note">
            False negatives are unsupported claims that reached the work product. False positives
            are well-supported claims that got rejected. Rejecting everything to be safe still has a
            cost: it shows up here as false positives, not as caution.
          </p>
        </Panel>
      )}

      <BadgesEarnedPanel badgeIds={outcome.badgesEarned} />

      <Panel className="results-screen__mastery">
        <h2>Mastery change</h2>
        {outcome.masteryChanges.map((change) => {
          const skill = course.skills.find((s) => s.id === change.skillId)
          return (
            <div key={change.skillId} className="results-screen__mastery-row">
              <p>{skill?.name ?? change.skillId}</p>
              <div className="results-screen__mastery-pair">
                <MasteryBar mastery={change.previousMastery} size="sm" label="Before" />
                <MasteryBar mastery={change.newMastery} size="sm" label="After" />
              </div>
            </div>
          )
        })}
      </Panel>

      <Panel className="results-screen__breakdown">
        <h2>Decision breakdown</h2>
        <ul className="results-screen__decisions">
          {result.decisions.map((decision) => (
            <li
              key={decision.itemId}
              className={`decision-card${decision.correct ? ' decision-card--correct' : ' decision-card--weaker'}`}
            >
              <p className="decision-card__choice">
                You chose: <strong>{decision.chosenLabel}</strong>
              </p>
              {decision.correct ? (
                <p className="decision-card__principle">Principle: {decision.principle}</p>
              ) : (
                <>
                  <p className="decision-card__why">{decision.whyItMatters}</p>
                  <p className="decision-card__principle">Principle: {decision.principle}</p>
                  <p className="decision-card__stronger">
                    Stronger approach: {decision.strongerApproach}
                  </p>
                </>
              )}
            </li>
          ))}
        </ul>
      </Panel>
    </>
  )
}

function BossResultsBody({ screen }: { screen: Extract<ResultsScreen, { kind: 'boss' }> }) {
  const { result, outcome, bossChallenge } = screen
  const scorePercent = Math.round(result.rubricScore * 100)
  const passed = result.rubricScore >= 0.7

  return (
    <>
      <Panel className="results-screen__summary">
        <h1>Boss challenge results</h1>
        <dl className="results-screen__stat-grid data-text">
          <div>
            <dt>Rubric score</dt>
            <dd>{scorePercent}%</dd>
          </div>
          <div>
            <dt>XP earned</dt>
            <dd>+{outcome.xpAwarded}</dd>
          </div>
          <div>
            <dt>Outcome</dt>
            <dd>{passed ? 'Passed' : 'Below threshold'}</dd>
          </div>
        </dl>
      </Panel>

      <BadgesEarnedPanel badgeIds={outcome.badgesEarned} />

      <Panel className="results-screen__breakdown">
        <h2>What was done well</h2>
        <ul>
          {bossChallenge.rubric
            .filter((c) => result.metCriteriaIds.includes(c.id))
            .map((c) => (
              <li key={c.id}>{c.label}</li>
            ))}
        </ul>
        <h2>What was missing</h2>
        <ul>
          {bossChallenge.rubric
            .filter((c) => result.missedCriteriaIds.includes(c.id))
            .map((c) => (
              <li key={c.id}>{c.label}</li>
            ))}
        </ul>
      </Panel>

      <Panel className="results-screen__improved">
        <h2>A stronger version</h2>
        <p className="results-screen__improved-example data-text">
          {bossChallenge.improvedExample}
        </p>
        <p>{bossChallenge.improvedExplanation}</p>
      </Panel>
    </>
  )
}

function PromptStrengthBreakdown({ result }: { result: ChallengeResult }) {
  const correctRequiredCount = result.decisions.filter(
    (d) => d.correct && d.correctValues[0] !== 'discard',
  ).length
  const requiredBonus = REQUIRED_SLOT_BONUS * correctRequiredCount
  const verbosityPenaltyTotal = Math.max(0, requiredBonus - (result.bonusXp ?? 0))
  const verbosityCount = Math.round(verbosityPenaltyTotal / VERBOSITY_PENALTY)

  return (
    <Panel className="results-screen__breakdown-panel">
      <h2>Build breakdown</h2>
      <ul className="results-screen__breakdown-lines data-text">
        {correctRequiredCount > 0 && (
          <li className="results-screen__breakdown-line results-screen__breakdown-line--positive">
            <span>
              +{REQUIRED_SLOT_BONUS} &times; {correctRequiredCount} required slot
              {correctRequiredCount === 1 ? '' : 's'} filled correctly
            </span>
            <span>+{requiredBonus}</span>
          </li>
        )}
        {verbosityCount > 0 && (
          <li className="results-screen__breakdown-line results-screen__breakdown-line--negative">
            <span>
              -{VERBOSITY_PENALTY} &times; {verbosityCount} verbosity card
              {verbosityCount === 1 ? '' : 's'} accepted instead of discarded
            </span>
            <span>-{verbosityCount * VERBOSITY_PENALTY}</span>
          </li>
        )}
        <li className="results-screen__breakdown-line results-screen__breakdown-line--total">
          <span>Structure bonus XP</span>
          <span>{(result.bonusXp ?? 0) >= 0 ? '+' : ''}{result.bonusXp ?? 0}</span>
        </li>
      </ul>
    </Panel>
  )
}

const RANKS = [
  { min: 0.9, minSignal: 80, label: 'Signal Master' },
  { min: 0.75, minSignal: 55, label: 'Steady Operator' },
  { min: 0.5, minSignal: 0, label: 'Field Trainee' },
]

function computeRank(accuracy: number, signalRemaining: number): string {
  for (const rank of RANKS) {
    if (accuracy >= rank.min && signalRemaining >= rank.minSignal) return rank.label
  }
  return 'Needs Recalibration'
}

function longestStreak(decisions: DecisionRecord[]): number {
  let best = 0
  let current = 0
  for (const decision of decisions) {
    current = decision.correct ? current + 1 : 0
    best = Math.max(best, current)
  }
  return best
}

function CrossingCompletePanel({ result }: { result: ChallengeResult }) {
  const signalRemaining = result.signalRemaining ?? 100
  const rank = computeRank(result.accuracy, signalRemaining)
  const bestStreak = longestStreak(result.decisions)
  const wentWell = result.decisions.filter((d) => d.correct).slice(0, 3)
  const watchOutFor = result.decisions.find((d) => !d.correct)

  return (
    <Panel className="results-screen__crossing" variant="raised">
      <h2>Rank: {rank}</h2>
      <dl className="results-screen__stat-grid data-text">
        <div>
          <dt>Signal retained</dt>
          <dd>{signalRemaining}%</dd>
        </div>
        <div>
          <dt>Best streak</dt>
          <dd>{bestStreak}</dd>
        </div>
        <div>
          <dt>Stages cleared</dt>
          <dd>{result.decisions.length}</dd>
        </div>
      </dl>

      {wentWell.length > 0 && (
        <div className="results-screen__crossing-section">
          <h3>What you did well</h3>
          <ul>
            {wentWell.map((d) => (
              <li key={d.itemId}>{d.principle}</li>
            ))}
          </ul>
        </div>
      )}

      {watchOutFor && (
        <div className="results-screen__crossing-section">
          <h3>Watch out for</h3>
          <p>{watchOutFor.strongerApproach}</p>
        </div>
      )}
    </Panel>
  )
}

const TRIAGE_RANKS = [
  { min: 0.9, minBalance: 0.85, label: 'Signal Analyst' },
  { min: 0.75, minBalance: 0.65, label: 'Sharp Eye' },
  { min: 0.5, minBalance: 0, label: 'Field Reviewer' },
]

function computeTriageRank(accuracy: number, falsePositives: number, falseNegatives: number, itemCount: number): string {
  const errorRate = itemCount === 0 ? 0 : (falsePositives + falseNegatives) / (itemCount * 2)
  const balance = 1 - errorRate
  for (const rank of TRIAGE_RANKS) {
    if (accuracy >= rank.min && balance >= rank.minBalance) return rank.label
  }
  return 'Needs Recalibration'
}

function TriageCompletePanel({ result }: { result: ChallengeResult }) {
  const falsePositives = result.falsePositives ?? 0
  const falseNegatives = result.falseNegatives ?? 0
  const rank = computeTriageRank(result.accuracy, falsePositives, falseNegatives, result.decisions.length)
  const bestCombo = longestStreak(result.decisions)

  return (
    <Panel className="results-screen__crossing" variant="raised">
      <h2>Rank: {rank}</h2>
      <dl className="results-screen__stat-grid data-text">
        <div>
          <dt>Best combo</dt>
          <dd>{bestCombo}</dd>
        </div>
        <div>
          <dt>Claims sorted</dt>
          <dd>{result.decisions.length}</dd>
        </div>
      </dl>
    </Panel>
  )
}

function BadgesEarnedPanel({ badgeIds }: { badgeIds: string[] }) {
  if (badgeIds.length === 0) return null
  return (
    <Panel className="results-screen__badges" variant="raised">
      <h2>Badge earned</h2>
      <ul className="results-screen__badge-list">
        {badgeIds.map((badgeId) => {
          const badge = getBadge(badgeId)
          if (!badge) return null
          return (
            <li key={badgeId}>
              <BadgeIcon shape={badge.icon as BadgeIconShape} title={badge.name} />
              <span>{badge.name}</span>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
