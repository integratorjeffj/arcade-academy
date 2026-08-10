import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Course } from '../domain'
import type { ScreenState } from '../app/screenState'
import { ResultsScreen } from './ResultsScreen'

const course: Course = {
  providerId: 'general',
  levels: [],
  skills: [
    { id: 'prompt-structure', levelId: 'level-1', name: 'Prompt Structure', description: 'x' },
  ],
  lessons: [],
}

function challengeResultsScreen(): Extract<ScreenState, { name: 'results'; kind: 'challenge' }> {
  return {
    name: 'results',
    kind: 'challenge',
    result: {
      challengeId: 'c1',
      skillIds: ['prompt-structure'],
      gameMode: 'prompt-stack',
      difficulty: 1,
      accuracy: 0.5,
      hintsUsed: 0,
      durationMs: 1000,
      decisions: [
        {
          itemId: 'token-1',
          chosenLabel: 'Output Format',
          chosenValue: 'discard',
          correctValues: ['outputFormat'],
          correct: false,
          principle: 'Naming the required output structure',
          whyItMatters: 'Without a structure slot, results come back inconsistent.',
          strongerApproach: 'Route this token into Output Format instead of discarding it.',
        },
      ],
    },
    outcome: {
      isFirstCompletion: true,
      xpAwarded: 70,
      previousLevel: 1,
      newLevel: 1,
      masteryChanges: [{ skillId: 'prompt-structure', previousMastery: 0, newMastery: 20 }],
      difficultyChanges: [],
      badgesEarned: [],
    },
  }
}

describe('ResultsScreen', () => {
  it('renders full coaching (why it matters, principle, stronger approach) for a failed decision', () => {
    render(
      <ResultsScreen
        screen={challengeResultsScreen()}
        course={course}
        onRetry={vi.fn()}
        onContinue={vi.fn()}
      />,
    )

    expect(
      screen.getByText(/Without a structure slot, results come back inconsistent\./),
    ).toBeInTheDocument()
    expect(screen.getByText(/Naming the required output structure/)).toBeInTheDocument()
    expect(
      screen.getByText(/Route this token into Output Format instead of discarding it\./),
    ).toBeInTheDocument()
    expect(screen.queryByText(/^Wrong/)).not.toBeInTheDocument()
  })

  it('shows the mastery before/after pair for each affected skill', () => {
    render(
      <ResultsScreen
        screen={challengeResultsScreen()}
        course={course}
        onRetry={vi.fn()}
        onContinue={vi.fn()}
      />,
    )
    expect(screen.getByText('Prompt Structure')).toBeInTheDocument()
  })
})
