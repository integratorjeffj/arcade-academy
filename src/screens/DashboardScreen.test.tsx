import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { createPlayerProfile, type Course, type Provider } from '../domain'
import { DashboardScreen } from './DashboardScreen'

const provider: Provider = {
  id: 'general',
  name: 'General AI',
  status: 'available',
  tagline: 'Skills that transfer across any AI assistant.',
  badgeIds: [],
}

const course: Course = {
  providerId: 'general',
  levels: [
    {
      id: 'level-1',
      order: 1,
      title: 'Prompt Foundations',
      objective: 'x',
      skillIds: ['skill-a'],
      prerequisiteSkillIds: [],
      bossChallengeId: null,
      status: 'available',
    },
    {
      id: 'level-2',
      order: 2,
      title: 'Verification & Trust',
      objective: 'x',
      skillIds: ['skill-b'],
      prerequisiteSkillIds: ['skill-a'],
      bossChallengeId: null,
      status: 'available',
    },
  ],
  skills: [
    { id: 'skill-a', levelId: 'level-1', name: 'Skill A', description: 'x' },
    { id: 'skill-b', levelId: 'level-2', name: 'Skill B', description: 'x' },
  ],
  lessons: [],
}

function profile() {
  return createPlayerProfile({
    playerId: 'p1',
    displayName: null,
    providerId: 'general',
    sessionId: 's1',
  })
}

describe('DashboardScreen', () => {
  it('renders a locked level with its unlock requirement stated in plain text', () => {
    render(
      <DashboardScreen
        profile={profile()}
        provider={provider}
        course={course}
        onPlayChallenge={vi.fn()}
        onOpenProgressionMap={vi.fn()}
        onOpenProfile={vi.fn()}
      />,
    )
    expect(screen.getByText('Verification & Trust')).toBeInTheDocument()
    expect(screen.getByText(/Reach mastery 60 in Skill A/)).toBeInTheDocument()
  })

  it('does not list a level as locked once it is unlocked', () => {
    render(
      <DashboardScreen
        profile={profile()}
        provider={provider}
        course={{ ...course, levels: [course.levels[0]] }}
        onPlayChallenge={vi.fn()}
        onOpenProgressionMap={vi.fn()}
        onOpenProfile={vi.fn()}
      />,
    )
    expect(screen.getByText('Everything currently available is unlocked.')).toBeInTheDocument()
  })
})
