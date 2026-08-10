import type { Course, PlayerProfile } from '../domain'
import { getLevelUnlockState, getSkillMastery, getSkillsForLevel } from '../app/selectors'
import { getBossChallenge } from '../content/registry'
import { Button, MasteryBar, Panel } from '../components/ui'
import './ProgressionMapScreen.css'

export interface ProgressionMapScreenProps {
  profile: PlayerProfile
  course: Course
  onBack: () => void
  onPlayBoss: (bossChallengeId: string) => void
}

export function ProgressionMapScreen({
  profile,
  course,
  onBack,
  onPlayBoss,
}: ProgressionMapScreenProps) {
  const levels = [...course.levels].sort((a, b) => a.order - b.order)

  return (
    <div className="progression-map">
      <div className="progression-map__header">
        <h1>Progression map</h1>
        <Button variant="ghost" onClick={onBack}>
          Back to dashboard
        </Button>
      </div>

      <ol className="progression-map__spine">
        {levels.map((level) => {
          const { unlocked, requirementText } = getLevelUnlockState(profile, course, level)
          const skills = getSkillsForLevel(course, level)
          const bossChallenge = level.bossChallengeId
            ? getBossChallenge(course.providerId, level.bossChallengeId)
            : undefined
          const bestBossScore = level.bossChallengeId
            ? profile.bossAttempts
                .filter((b) => b.bossChallengeId === level.bossChallengeId)
                .reduce<number | null>(
                  (best, b) => (best === null || b.rubricScore > best ? b.rubricScore : best),
                  null,
                )
            : null

          return (
            <li key={level.id}>
              <Panel
                variant="raised"
                className={`progression-level${unlocked ? '' : ' progression-level--locked'}`}
              >
                <div className="progression-level__heading">
                  <h2>
                    Level {level.order}: {level.title}
                  </h2>
                  {level.status === 'in-development' && (
                    <span className="progression-level__badge">Curriculum in development</span>
                  )}
                  {level.status === 'available' && !unlocked && (
                    <span className="progression-level__badge progression-level__badge--locked">
                      Locked
                    </span>
                  )}
                </div>
                <p className="progression-level__objective">{level.objective}</p>
                <ul className="progression-level__skills">
                  {skills.map((skill) => (
                    <li key={skill.id}>
                      <MasteryBar
                        mastery={getSkillMastery(profile, skill.id)}
                        size="sm"
                        label={skill.name}
                      />
                    </li>
                  ))}
                </ul>
                {!unlocked && <p className="progression-level__requirement">{requirementText}</p>}
                {unlocked && bossChallenge && (
                  <div className="progression-level__boss">
                    <p className="progression-level__boss-status">
                      {bestBossScore === null
                        ? 'Boss challenge not yet attempted.'
                        : `Best boss score: ${Math.round(bestBossScore * 100)}%${bestBossScore >= 0.7 ? ' (passed)' : ''}`}
                    </p>
                    <Button variant="primary" onClick={() => onPlayBoss(bossChallenge.id)}>
                      {bestBossScore === null ? 'Take boss challenge' : 'Retake boss challenge'}
                    </Button>
                  </div>
                )}
              </Panel>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
