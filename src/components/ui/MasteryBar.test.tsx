import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MasteryBar } from './MasteryBar'

describe('MasteryBar', () => {
  it('exposes mastery as an accessible progressbar with the band named', () => {
    render(<MasteryBar mastery={48.3} />)
    const bar = screen.getByRole('progressbar')
    expect(bar).toHaveAttribute('aria-valuenow', '48')
    expect(bar).toHaveAttribute('aria-valuetext', 'Developing, 48 percent')
  })

  it('renders 10 segments and fills the count proportional to mastery', () => {
    const { container } = render(<MasteryBar mastery={50} />)
    const segments = container.querySelectorAll('.mastery-bar__segment')
    expect(segments).toHaveLength(10)
    const filled = container.querySelectorAll('.mastery-bar__segment--filled')
    expect(filled).toHaveLength(5)
  })

  it('shows the band label text, not just a color, so meaning is never color-only', () => {
    render(<MasteryBar mastery={95} />)
    expect(screen.getByText('Mastered')).toBeInTheDocument()
  })

  it('shows an optional caller-provided label', () => {
    render(<MasteryBar mastery={10} label="Output Structure" />)
    expect(screen.getByText('Output Structure')).toBeInTheDocument()
  })
})
