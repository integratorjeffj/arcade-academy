import type { Direction } from '../../games/useGridMovement'
import './DPad.css'

export interface DPadProps {
  onMove: (direction: Direction) => void
  disabled?: boolean
}

/** On-screen movement pad for touch and mouse-only players. Keyboard players use arrow keys/WASD instead. */
export function DPad({ onMove, disabled = false }: DPadProps) {
  return (
    <div className="dpad" role="group" aria-label="Move">
      <button
        type="button"
        className="dpad__button dpad__button--up"
        disabled={disabled}
        onClick={() => onMove('up')}
        aria-label="Move up"
      >
        <Arrow />
      </button>
      <button
        type="button"
        className="dpad__button dpad__button--left"
        disabled={disabled}
        onClick={() => onMove('left')}
        aria-label="Move left"
      >
        <Arrow />
      </button>
      <button
        type="button"
        className="dpad__button dpad__button--right"
        disabled={disabled}
        onClick={() => onMove('right')}
        aria-label="Move right"
      >
        <Arrow />
      </button>
      <button
        type="button"
        className="dpad__button dpad__button--down"
        disabled={disabled}
        onClick={() => onMove('down')}
        aria-label="Move down"
      >
        <Arrow />
      </button>
    </div>
  )
}

function Arrow() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 4 L20 18 L4 18 Z" />
    </svg>
  )
}
