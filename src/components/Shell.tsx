import type { ReactNode } from 'react'
import './Shell.css'

export type ShellNavTarget = 'dashboard' | 'progression-map' | 'profile' | 'settings'

export interface ShellProps {
  active: ShellNavTarget
  onNavigate: (target: ShellNavTarget) => void
  children: ReactNode
}

const NAV_ITEMS: { target: ShellNavTarget; label: string }[] = [
  { target: 'dashboard', label: 'Dashboard' },
  { target: 'progression-map', label: 'Progression' },
  { target: 'profile', label: 'Profile' },
  { target: 'settings', label: 'Settings' },
]

export function Shell({ active, onNavigate, children }: ShellProps) {
  return (
    <div className="shell">
      <nav className="shell__nav" aria-label="Main">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.target}
            type="button"
            className={`shell__nav-item${active === item.target ? ' shell__nav-item--active' : ''}`}
            aria-current={active === item.target ? 'page' : undefined}
            onClick={() => onNavigate(item.target)}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <main className="shell__main">{children}</main>
    </div>
  )
}
