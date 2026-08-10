import type { HTMLAttributes } from 'react'
import './Panel.css'

export type PanelVariant = 'flat' | 'raised'

export interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  variant?: PanelVariant
}

export function Panel({ variant = 'flat', className, ...rest }: PanelProps) {
  const classes = ['arcade-panel', `arcade-panel--${variant}`, className].filter(Boolean).join(' ')
  return <div className={classes} {...rest} />
}
