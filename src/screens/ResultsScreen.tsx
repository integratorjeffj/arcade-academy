import type { Course } from '../domain'
import type { ScreenState } from '../app/screenState'
import { getBadge } from '../content/badges'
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

  return (
    <>
      <Panel className="results-screen__summary">
        <h1>Results</h1>
        <dl className="results-screen__stat-grid data-text">
          <div>
            <dt>Accuracy</dt>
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
