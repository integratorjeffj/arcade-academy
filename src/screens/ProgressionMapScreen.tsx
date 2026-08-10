import type { Course, PlayerProfile } from '../domain'
import { getLevelUnlockState, getSkillMastery, getSkillsForLevel } from '../app/selectors'
import { Button, MasteryBar, Panel } from '../components/ui'
import './ProgressionMapScreen.css'

export interface ProgressionMapScreenProps {
  profile: PlayerProfile
  course: Course
  onBack: () => void
}

export function ProgressionMapScreen({ profile, course, onBack }: ProgressionMapScreenProps) {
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
              </Panel>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
