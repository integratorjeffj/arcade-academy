import type { ReactNode } from 'react'
import './MarqueeHeader.css'

export interface MarqueeHeaderProps {
  title: string
  subtitle?: string
  action?: ReactNode
}

/**
 * Secondary signature device. Used once, at the top of the arcade dashboard.
 * A wide bevelled panel with the title in Space Grotesk and an amber underline.
 */
export function MarqueeHeader({ title, subtitle, action }: MarqueeHeaderProps) {
  return (
    <header className="marquee">
      <div className="marquee__text">
        <h1 className="marquee__title">{title}</h1>
        {subtitle && <p className="marquee__subtitle">{subtitle}</p>}
      </div>
      {action && <div className="marquee__action">{action}</div>}
    </header>
  )
}
