import { useState } from 'react'
import type { BossChallenge, BossResult } from '../../domain'
import { evaluateBossChallenge } from '../../engine'
import { Button, Panel } from '../../components/ui'
import './BossGame.css'

export interface BossGameProps {
  bossChallenge: BossChallenge
  skillIds: string[]
  onComplete: (result: BossResult) => void
  onExit: () => void
}

export function BossGame({ bossChallenge, skillIds, onComplete, onExit }: BossGameProps) {
  const [selectedComponentIds, setSelectedComponentIds] = useState<string[]>([])
  const [decisionSelections, setDecisionSelections] = useState<Record<string, string>>({})

  function toggleComponent(id: string) {
    setSelectedComponentIds((current) =>
      current.includes(id) ? current.filter((c) => c !== id) : [...current, id],
    )
  }

  function submit() {
    const submission = {
      bossChallengeId: bossChallenge.id,
      selectedComponentIds,
      decisionSelections,
    }
    const evaluation = evaluateBossChallenge(bossChallenge, submission)
    onComplete({
      bossChallengeId: bossChallenge.id,
      levelId: bossChallenge.levelId,
      skillIds,
      difficulty: bossChallenge.difficulty,
      rubricScore: evaluation.rubricScore,
      metCriteriaIds: evaluation.metCriteriaIds,
      missedCriteriaIds: evaluation.missedCriteriaIds,
    })
  }

  const allLanesAnswered = bossChallenge.decisionLanes.every(
    (lane) => decisionSelections[lane.id] !== undefined,
  )

  return (
    <div className="boss-game">
      <header className="boss-game__bar">
        <h1>Boss Challenge</h1>
        <Button variant="ghost" onClick={onExit}>
          Exit
        </Button>
      </header>

      <div className="boss-game__body">
        <Panel>
          <p className="boss-game__scenario">{bossChallenge.scenario}</p>
          <p className="boss-game__instructions">{bossChallenge.instructions}</p>
        </Panel>

        <Panel>
          <h2>Components</h2>
          <div
            className="boss-game__components"
            role="group"
            aria-label="Select the components to include"
          >
            {bossChallenge.componentOptions.map((option) => {
              const selected = selectedComponentIds.includes(option.id)
              const order = selectedComponentIds.indexOf(option.id)
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  className={`boss-game__component${selected ? ' boss-game__component--selected' : ''}`}
                  onClick={() => toggleComponent(option.id)}
                >
                  {selected && <span className="boss-game__order data-text">{order + 1}</span>}
                  <span className="boss-game__component-label">{option.label}</span>
                  <span className="boss-game__component-description">{option.description}</span>
                </button>
              )
            })}
          </div>
        </Panel>

        {bossChallenge.decisionLanes.map((lane) => (
          <Panel key={lane.id}>
            <h2>{lane.prompt}</h2>
            <div className="boss-game__lane-options">
              {lane.options.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={decisionSelections[lane.id] === option.id}
                  className={`boss-game__lane-option${decisionSelections[lane.id] === option.id ? ' boss-game__lane-option--selected' : ''}`}
                  onClick={() =>
                    setDecisionSelections((current) => ({ ...current, [lane.id]: option.id }))
                  }
                >
                  {option.label}
                </button>
              ))}
            </div>
          </Panel>
        ))}

        <div className="boss-game__submit">
          <Button variant="primary" disabled={!allLanesAnswered} onClick={submit}>
            Submit
          </Button>
        </div>
      </div>
    </div>
  )
}
