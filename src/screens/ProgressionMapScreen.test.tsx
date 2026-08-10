import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { createPlayerProfile, type Course } from '../domain'
import { ProgressionMapScreen } from './ProgressionMapScreen'

function courseFor(providerId: string, levelTitle: string): Course {
  return {
    providerId,
    levels: [
      {
        id: 'level-1',
        order: 1,
        title: levelTitle,
        objective: 'x',
        skillIds: ['skill-a'],
        prerequisiteSkillIds: [],
        bossChallengeId: null,
        status: 'available',
      },
    ],
    skills: [{ id: 'skill-a', levelId: 'level-1', name: 'Skill A', description: 'x' }],
    lessons: [],
  }
}

function profile(providerId: string) {
  return createPlayerProfile({ playerId: 'p1', displayName: null, providerId, sessionId: 's1' })
}

describe('ProgressionMapScreen', () => {
  // The full end-to-end "switch provider in the UI and see different curriculum"
  // flow is covered once the ChatGPT pack is registered (see App integration
  // tests in the provider pack build step). This proves the screen itself is
  // driven entirely by the course/provider passed in, with zero hardcoded content.
  it('renders whatever course it is given, not a fixed curriculum', () => {
    const { rerender } = render(
      <ProgressionMapScreen
        profile={profile('general')}
        course={courseFor('general', 'Prompt Foundations')}
        onBack={vi.fn()}
        onPlayBoss={vi.fn()}
      />,
    )
    expect(screen.getByText(/Prompt Foundations/)).toBeInTheDocument()

    rerender(
      <ProgressionMapScreen
        profile={profile('chatgpt')}
        course={courseFor('chatgpt', 'Custom Instructions')}
        onBack={vi.fn()}
        onPlayBoss={vi.fn()}
      />,
    )
    expect(screen.getByText(/Custom Instructions/)).toBeInTheDocument()
    expect(screen.queryByText(/Prompt Foundations/)).not.toBeInTheDocument()
  })
})
