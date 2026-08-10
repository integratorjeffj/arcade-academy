import { useEffect, useState } from 'react'
import { Button } from './Button'
import { Panel } from './Panel'
import './TutorialOverlay.css'

export interface TutorialStep {
  title: string
  body: string
}

export interface TutorialOverlayProps {
  gameTitle: string
  steps: TutorialStep[]
  onClose: (dontShowAgain: boolean) => void
}

/** Skippable, replayable onboarding overlay shared by both redesigned games. */
export function TutorialOverlay({ gameTitle, steps, onClose }: TutorialOverlayProps) {
  const [index, setIndex] = useState(0)
  const [dontShowAgain, setDontShowAgain] = useState(false)
  const step = steps[index]
  const isLast = index === steps.length - 1

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose(dontShowAgain)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dontShowAgain, onClose])

  return (
    <div className="tutorial-overlay" role="dialog" aria-modal="true" aria-labelledby="tutorial-overlay-title">
      <Panel variant="raised" className="tutorial-overlay__panel">
        <p className="tutorial-overlay__eyebrow data-text">How to play: {gameTitle}</p>
        <h2 id="tutorial-overlay-title">{step.title}</h2>
        <p className="tutorial-overlay__body">{step.body}</p>
        <div className="tutorial-overlay__progress" aria-hidden="true">
          {steps.map((_, i) => (
            <span
              key={i}
              className={`tutorial-overlay__dot${i === index ? ' tutorial-overlay__dot--active' : ''}`}
            />
          ))}
        </div>
        <label className="tutorial-overlay__checkbox">
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(event) => setDontShowAgain(event.target.checked)}
          />
          Don&apos;t show this again
        </label>
        <div className="tutorial-overlay__actions">
          <Button variant="ghost" onClick={() => onClose(dontShowAgain)}>
            Skip
          </Button>
          <div className="tutorial-overlay__nav">
            {index > 0 && (
              <Button variant="secondary" onClick={() => setIndex((i) => i - 1)}>
                Back
              </Button>
            )}
            <Button
              variant="primary"
              onClick={() => (isLast ? onClose(dontShowAgain) : setIndex((i) => i + 1))}
            >
              {isLast ? 'Start playing' : 'Next'}
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  )
}
