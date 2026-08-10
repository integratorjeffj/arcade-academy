import { MASTERY_BAND_LABEL, masteryBand } from '../../engine'
import './MasteryBar.css'

export type MasteryBarSize = 'sm' | 'md' | 'lg'

const SEGMENT_COUNT = 10

export interface MasteryBarProps {
  mastery: number
  size?: MasteryBarSize
  label?: string
  showBandLabel?: boolean
}

/**
 * The signature device: mastery renders as discrete LED-style segments, not
 * a smooth fill, because mastery is banded evidence, not a continuous score.
 */
export function MasteryBar({ mastery, size = 'md', label, showBandLabel = true }: MasteryBarProps) {
  const band = masteryBand(mastery)
  const bandLabel = MASTERY_BAND_LABEL[band]
  const filledSegments = Math.min(SEGMENT_COUNT, Math.max(0, Math.round(mastery / 10)))
  const valueText = `${bandLabel}, ${Math.round(mastery)} percent`

  return (
    <div className={`mastery-bar mastery-bar--${size}`}>
      {label !== undefined && <span className="mastery-bar__label">{label}</span>}
      <div
        className="mastery-bar__track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(mastery)}
        aria-valuetext={valueText}
      >
        {Array.from({ length: SEGMENT_COUNT }, (_, i) => (
          <span
            key={i}
            className={`mastery-bar__segment${i < filledSegments ? ' mastery-bar__segment--filled' : ''}`}
          />
        ))}
      </div>
      {showBandLabel && <span className="mastery-bar__band">{bandLabel}</span>}
    </div>
  )
}
