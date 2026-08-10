import { describe, expect, it } from 'vitest'
import {
  clearSpacedReview,
  isDelayedReview,
  isReviewDue,
  scheduleSpacedReview,
} from './spacedReview'

describe('scheduleSpacedReview / clearSpacedReview', () => {
  it('records the scheduling timestamp and session count', () => {
    const state = scheduleSpacedReview({ scheduledAt: 1000, sessionCountAtScheduling: 3 })
    expect(state).toEqual({ reviewScheduledAt: 1000, reviewSessionCountAtScheduling: 3 })
  })

  it('clears both fields to null', () => {
    expect(clearSpacedReview()).toEqual({
      reviewScheduledAt: null,
      reviewSessionCountAtScheduling: null,
    })
  })
})

describe('isReviewDue', () => {
  const scheduled = { reviewScheduledAt: 1_000_000, reviewSessionCountAtScheduling: 5 }

  it('is not due when no review is pending', () => {
    expect(
      isReviewDue({
        skillState: { reviewScheduledAt: null, reviewSessionCountAtScheduling: null },
        now: 1_000_000_000,
        currentSessionCount: 50,
      }),
    ).toBe(false)
  })

  it('is not due before 24 hours or 2 sessions have passed', () => {
    expect(
      isReviewDue({
        skillState: scheduled,
        now: scheduled.reviewScheduledAt + 1000,
        currentSessionCount: 5,
      }),
    ).toBe(false)
  })

  it('is due once 24 hours have elapsed even with no new sessions', () => {
    const twentyFourHours = 24 * 60 * 60 * 1000
    expect(
      isReviewDue({
        skillState: scheduled,
        now: scheduled.reviewScheduledAt + twentyFourHours,
        currentSessionCount: 5,
      }),
    ).toBe(true)
  })

  it('is due once 2 more sessions have started even before 24 hours', () => {
    expect(
      isReviewDue({
        skillState: scheduled,
        now: scheduled.reviewScheduledAt + 1000,
        currentSessionCount: 7,
      }),
    ).toBe(true)
  })
})

describe('isDelayedReview', () => {
  it('is false for the first attempt on a skill', () => {
    expect(
      isDelayedReview({ previousAttempt: null, newAttempt: { timestamp: 0, sessionId: 's1' } }),
    ).toBe(false)
  })

  it('is true when the attempt happens in a different session', () => {
    expect(
      isDelayedReview({
        previousAttempt: { timestamp: 0, sessionId: 's1' },
        newAttempt: { timestamp: 60_000, sessionId: 's2' },
      }),
    ).toBe(true)
  })

  it('is true when at least 20 minutes have passed in the same session', () => {
    expect(
      isDelayedReview({
        previousAttempt: { timestamp: 0, sessionId: 's1' },
        newAttempt: { timestamp: 20 * 60 * 1000, sessionId: 's1' },
      }),
    ).toBe(true)
  })

  it('is false for a quick retry in the same session', () => {
    expect(
      isDelayedReview({
        previousAttempt: { timestamp: 0, sessionId: 's1' },
        newAttempt: { timestamp: 60_000, sessionId: 's1' },
      }),
    ).toBe(false)
  })
})
