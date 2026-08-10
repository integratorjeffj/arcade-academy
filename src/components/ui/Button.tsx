import type { ButtonHTMLAttributes } from 'react'
import './Button.css'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
}

export function Button({ variant = 'secondary', className, ...rest }: ButtonProps) {
  const classes = ['arcade-button', `arcade-button--${variant}`, className]
    .filter(Boolean)
    .join(' ')
  return <button className={classes} {...rest} />
}
