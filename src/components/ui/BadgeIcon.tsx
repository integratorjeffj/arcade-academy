export type BadgeIconShape =
  | 'stack'
  | 'crossing'
  | 'target'
  | 'spark'
  | 'arrowUp'
  | 'shield'
  | 'compass'
  | 'blueprint'
  | 'rocket'
  | 'orbit'

export interface BadgeIconProps {
  shape: BadgeIconShape
  size?: number
  title?: string
}

/** Original geometric single-color icons, styled via currentColor. No emoji, no icon library. */
export function BadgeIcon({ shape, size = 24, title }: BadgeIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : 'presentation'}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {renderShape(shape)}
    </svg>
  )
}

function renderShape(shape: BadgeIconShape) {
  switch (shape) {
    case 'stack':
      return (
        <>
          <rect x="4" y="15" width="16" height="4" />
          <rect x="6" y="10" width="12" height="4" />
          <rect x="8" y="5" width="8" height="4" />
        </>
      )
    case 'crossing':
      return (
        <>
          <path d="M4 8 L12 16 L20 8" />
          <path d="M4 16 L12 8 L20 16" opacity="0.4" />
        </>
      )
    case 'target':
      return (
        <>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="12" cy="12" r="0.5" fill="currentColor" />
        </>
      )
    case 'spark':
      return <path d="M12 3 L14.5 9.5 L21 12 L14.5 14.5 L12 21 L9.5 14.5 L3 12 L9.5 9.5 Z" />
    case 'arrowUp':
      return (
        <>
          <path d="M12 19 V6" />
          <path d="M6 11 L12 5 L18 11" />
        </>
      )
    case 'shield':
      return <path d="M12 3 L19 6 V12 C19 17 15.5 19.5 12 21 C8.5 19.5 5 17 5 12 V6 Z" />
    case 'compass':
      return (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M15 9 L13 13 L9 15 L11 11 Z" />
        </>
      )
    case 'blueprint':
      return (
        <>
          <rect x="4" y="4" width="16" height="16" />
          <path d="M4 10 H20 M10 4 V20" opacity="0.5" />
        </>
      )
    case 'rocket':
      return (
        <>
          <path d="M12 3 C15 5 16 9 15 14 L9 14 C8 9 9 5 12 3 Z" />
          <path d="M9 14 L6 18 M15 14 L18 18 M10.5 14 L10.5 18 M13.5 14 L13.5 18" />
        </>
      )
    case 'orbit':
      return (
        <>
          <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
          <ellipse cx="12" cy="12" rx="9" ry="4" />
          <ellipse cx="12" cy="12" rx="4" ry="9" opacity="0.5" />
        </>
      )
  }
}
