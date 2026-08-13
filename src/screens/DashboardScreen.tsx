import { useMemo } from 'react'
import type { Course, PlayerProfile, Provider } from '../domain'
import { calculateLevel, masteryBand, xpToNextLevel } from '../engine'
import { getChallengesForSkill } from '../content/registry'
import { getBadge } from '../content/badges'
import {
  getBestAccuracyForGameMode,
  getCurrentLevel,
  getLevelUnlockState,
  getOverallMastery,
  getRecentBadges,
  getReviewsDue,
  getSkillMastery,
  getSkillsForLevel,
  pickRecommendedChallenge,
} from '../app/selectors'
import {
  BadgeIcon,
  Button,
  MarqueeHeader,
  MasteryBar,
  Panel,
  type BadgeIconShape,
} from '../components/ui'
import './DashboardScreen.css'

export interface DashboardScreenProps {
  profile: PlayerProfile
  provider: Provider
  course: Course
  onPlayChallenge: (challengeId: string) => void
  onOpenProgressionMap: () => void
  onOpenProfile: () => void
}

const GAME_CABINETS = [
  {
    gameMode: 'prompt-stack' as const,
    title: 'Prompt Stack',
    tagline: 'Build a prompt that actually works.',
    description:
      'A deck of real prompt components. Route each card into the slot where it belongs, discard the noise, and submit a stack you would actually send.',
    skillTrained: 'Prompt structure',
    skillIds: ['prompt-structure', 'prompt-precision'],
    icon: 'stack' as const,
  },
  {
    gameMode: 'context-crossing' as const,
    title: 'Context Crossing',
    tagline: 'Cross a workflow decision by decision.',
    description:
      'A short workflow task, staged as a crossing. Pick a strategy at each stage: a weak call costs signal, and can come back to bite you further down the line.',
    skillTrained: 'Workflow judgment',
    skillIds: ['information-classification', 'verification-and-escalation'],
    icon: 'crossing' as const,
  },
  {
    gameMode: 'hallucination-defender' as const,
    title: 'Hallucination Defender',
    tagline: 'Sort the signal from the noise, fast.',
    description:
      'Claims land one at a time on the clock. Triage each into the right bin before it ships unreviewed, and chain correct calls into a combo multiplier.',
    skillTrained: 'Calibrated trust',
    skillIds: ['claim-classification', 'calibrated-trust'],
    icon: 'shield' as const,
  },
]

export function DashboardScreen({
  profile,
  provider,
  course,
  onPlayChallenge,
  onOpenProgressionMap,
  onOpenProfile,
}: DashboardScreenProps) {
  const level = calculateLevel(profile.totalXp)
  const xpToNext = xpToNextLevel(profile.totalXp)
  const overallMastery = getOverallMastery(profile, course)
  const currentLevel = getCurrentLevel(profile, course)
  const currentSkills = getSkillsForLevel(course, currentLevel)
  const recommended = pickRecommendedChallenge(profile, provider.id, course)
  const lockedLevels = course.levels.filter(
    (l) => !getLevelUnlockState(profile, course, l).unlocked,
  )
  const recentBadgeIds = getRecentBadges(profile, 3)
  // One-off read of wall-clock time for a "ready for review" check; not a live clock.
  // eslint-disable-next-line react-hooks/purity
  const now = useMemo(() => Date.now(), [])
  const reviewsDue = getReviewsDue(profile, course, now)

  return (
    <div className="dashboard">
      <MarqueeHeader
        title="AI Arcade Academy"
        subtitle={`${provider.name}. ${provider.tagline}`}
        action={
          <div className="dashboard__marquee-stats data-text">
            <span>Level {level}</span>
            <span>{profile.totalXp} XP</span>
          </div>
        }
      />

      <div className="dashboard__grid">
        <Panel className="dashboard__status">
          <h2>Your progress</h2>
          <p className="dashboard__path">
            Current path: <strong>{currentLevel.title}</strong>
          </p>
          <MasteryBar mastery={overallMastery} size="lg" label="Overall mastery" />
          <p className="dashboard__xp-note data-text">
            {xpToNext} XP to level {level + 1}
          </p>
        </Panel>

        <Panel className="dashboard__recommended">
          <h2>Recommended next</h2>
          {recommended ? (
            <>
              <p>{currentSkills.find((s) => recommended.skillIds.includes(s.id))?.name}</p>
              <Button variant="primary" onClick={() => onPlayChallenge(recommended.id)}>
                Play now
              </Button>
            </>
          ) : (
            <p className="dashboard__muted">No challenges available yet for this level.</p>
          )}
        </Panel>

        {reviewsDue.length > 0 && (
          <Panel className="dashboard__reviews">
            <h2>Ready for review</h2>
            <ul>
              {reviewsDue.map((skill) => (
                <li key={skill.id}>{skill.name}</li>
              ))}
            </ul>
          </Panel>
        )}
      </div>

      <section aria-labelledby="cabinets-heading" className="dashboard__cabinets">
        <h2 id="cabinets-heading">Game cabinets</h2>
        <div className="dashboard__cabinet-grid">
          {GAME_CABINETS.map((cabinet) => {
            const gameChallenges = currentSkills
              .flatMap((skill) => getChallengesForSkill(provider.id, skill.id))
              .filter((c) => c.gameMode === cabinet.gameMode)
            const challenge = gameChallenges[0]
            const bestScore = getBestAccuracyForGameMode(profile, cabinet.gameMode)
            const difficulties = gameChallenges.map((c) => c.difficulty)
            const isComingSoon = gameChallenges.length === 0
            const cabinetMastery =
              cabinet.skillIds.reduce((sum, id) => sum + getSkillMastery(profile, id), 0) /
              cabinet.skillIds.length
            const cabinetBand = masteryBand(cabinetMastery)
            const isCabinetMastered = cabinetBand === 'strong' || cabinetBand === 'mastered'

            return (
              <Panel
                variant="raised"
                key={cabinet.gameMode}
                className={`cabinet${isComingSoon ? ' cabinet--soon' : ''}${isCabinetMastered ? ` cabinet--${cabinetBand}` : ''}`}
              >
                <div className={`cabinet__art cabinet__art--${cabinet.gameMode}`}>
                  <BadgeIcon shape={cabinet.icon as BadgeIconShape} size={32} />
                </div>
                <h3>
                  {cabinet.title}
                  {isCabinetMastered && (
                    <span className="cabinet__mastered-chip">
                      {cabinetBand === 'mastered' ? 'Mastered' : 'Strong'}
                    </span>
                  )}
                </h3>
                <p className="cabinet__tagline">{cabinet.tagline}</p>
                <p className="dashboard__muted">{cabinet.description}</p>
                <dl className="cabinet__stats data-text">
                  <div>
                    <dt>Trains</dt>
                    <dd>{cabinet.skillTrained}</dd>
                  </div>
                  {!isComingSoon && (
                    <div>
                      <dt>Difficulty</dt>
                      <dd>
                        {Math.min(...difficulties)}-{Math.max(...difficulties)}
                      </dd>
                    </div>
                  )}
                  {bestScore !== null && (
                    <div>
                      <dt>Best score</dt>
                      <dd>{bestScore}%</dd>
                    </div>
                  )}
                </dl>
                {challenge ? (
                  <Button variant="primary" onClick={() => onPlayChallenge(challenge.id)}>
                    Play
                  </Button>
                ) : (
                  <p className="cabinet__soon">Coming soon</p>
                )}
              </Panel>
            )
          })}
        </div>
      </section>

      <div className="dashboard__grid">
        <Panel className="dashboard__locked">
          <h2>Locked levels</h2>
          {lockedLevels.length === 0 ? (
            <p className="dashboard__muted">Everything currently available is unlocked.</p>
          ) : (
            <ul>
              {lockedLevels.map((l) => (
                <li key={l.id}>
                  <strong>{l.title}</strong>
                  <span className="dashboard__muted">
                    : {getLevelUnlockState(profile, course, l).requirementText}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Button variant="ghost" onClick={onOpenProgressionMap}>
            View full progression map
          </Button>
        </Panel>

        <Panel className="dashboard__badges">
          <h2>Recent badges</h2>
          {recentBadgeIds.length === 0 ? (
            <p className="dashboard__muted">No badges earned yet.</p>
          ) : (
            <ul className="dashboard__badge-list">
              {recentBadgeIds.map((badgeId) => {
                const badge = getBadge(badgeId)
                if (!badge) return null
                return (
                  <li key={badgeId} className="dashboard__badge">
                    <BadgeIcon shape={badge.icon as BadgeIconShape} title={badge.name} />
                    <span>{badge.name}</span>
                  </li>
                )
              })}
            </ul>
          )}
          <Button variant="ghost" onClick={onOpenProfile}>
            View all achievements
          </Button>
        </Panel>
      </div>
    </div>
  )
}
