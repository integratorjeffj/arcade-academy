import type { Course, GameMode, PlayerProfile } from '../domain'
import { getSkillMastery } from '../app/selectors'
import { badges } from '../content/badges'
import { BadgeIcon, Button, MasteryBar, Panel, type BadgeIconShape } from '../components/ui'
import './ProfileScreen.css'

export interface ProfileScreenProps {
  profile: PlayerProfile
  course: Course
  onBack: () => void
}

const GAME_MODE_LABEL: Record<GameMode, string> = {
  'prompt-stack': 'Prompt Stack',
  'context-crossing': 'Context Crossing',
  'hallucination-defender': 'Hallucination Defender',
}

export function ProfileScreen({ profile, course, onBack }: ProfileScreenProps) {
  const distinctChallengesCompleted = new Set(profile.attempts.map((a) => a.challengeId)).size
  const personalBests = (Object.keys(GAME_MODE_LABEL) as GameMode[]).map((gameMode) => {
    const attempts = profile.attempts.filter((a) => a.gameMode === gameMode)
    const best = attempts.reduce((max, a) => Math.max(max, a.accuracy), 0)
    return { gameMode, best, attempted: attempts.length > 0 }
  })

  return (
    <div className="profile-screen">
      <div className="profile-screen__header">
        <h1>Profile</h1>
        <Button variant="ghost" onClick={onBack}>
          Back to dashboard
        </Button>
      </div>

      <Panel>
        <h2>Mastery by skill</h2>
        <ul className="profile-screen__skill-list">
          {course.skills.map((skill) => (
            <li key={skill.id}>
              <MasteryBar
                mastery={getSkillMastery(profile, skill.id)}
                size="md"
                label={skill.name}
              />
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <h2>Personal bests</h2>
        <dl className="profile-screen__bests data-text">
          {personalBests.map(({ gameMode, best, attempted }) => (
            <div key={gameMode}>
              <dt>{GAME_MODE_LABEL[gameMode]}</dt>
              <dd>{attempted ? `${Math.round(best * 100)}%` : 'Not yet played'}</dd>
            </div>
          ))}
        </dl>
        <p className="profile-screen__completed">
          {distinctChallengesCompleted} challenge{distinctChallengesCompleted === 1 ? '' : 's'}{' '}
          completed, {profile.bossAttempts.length} boss challenge
          {profile.bossAttempts.length === 1 ? '' : 's'} attempted.
        </p>
      </Panel>

      <Panel>
        <h2>Achievements</h2>
        <ul className="profile-screen__badge-grid">
          {badges.map((badge) => {
            const earned = profile.badgesEarned[badge.id] !== undefined
            return (
              <li
                key={badge.id}
                className={`profile-badge${earned ? ' profile-badge--earned' : ' profile-badge--locked'}`}
              >
                <BadgeIcon shape={badge.icon as BadgeIconShape} title={badge.name} />
                <div>
                  <p className="profile-badge__name">{badge.name}</p>
                  <p className="profile-badge__description">{badge.description}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </Panel>
    </div>
  )
}
