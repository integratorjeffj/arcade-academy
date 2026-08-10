import type { SkillState } from '../domain'

const REVIEW_WINDOW_MS = 24 * 60 * 60 * 1000
const REVIEW_WINDOW_SESSIONS = 2

/** Schedules a spaced review at the moment a skill is demoted. */
export function scheduleSpacedReview(params: {
  scheduledAt: number
  sessionCountAtScheduling: number
}): Pick<SkillState, 'reviewScheduledAt' | 'reviewSessionCountAtScheduling'> {
  return {
    reviewScheduledAt: params.scheduledAt,
    reviewSessionCountAtScheduling: params.sessionCountAtScheduling,
  }
}

/**
 * A pending review becomes due at whichever comes first: 24 hours elapsed,
 * or 2 more sessions started since it was scheduled.
 */
export function isReviewDue(params: {
  skillState: Pick<SkillState, 'reviewScheduledAt' | 'reviewSessionCountAtScheduling'>
  now: number
  currentSessionCount: number
}): boolean {
  const { reviewScheduledAt, reviewSessionCountAtScheduling } = params.skillState
  if (reviewScheduledAt === null || reviewSessionCountAtScheduling === null) return false

  const hoursElapsed = params.now - reviewScheduledAt >= REVIEW_WINDOW_MS
  const sessionsElapsed =
    params.currentSessionCount - reviewSessionCountAtScheduling >= REVIEW_WINDOW_SESSIONS
  return hoursElapsed || sessionsElapsed
}

/**
 * Whether an attempt counts as a "delayed" review for retention scoring: it
 * happens in a later session than the previous attempt on that skill, or at
 * least 20 minutes after it.
 */
export function isDelayedReview(params: {
  previousAttempt: { timestamp: number; sessionId: string } | null
  newAttempt: { timestamp: number; sessionId: string }
}): boolean {
  if (params.previousAttempt === null) return false
  const differentSession = params.previousAttempt.sessionId !== params.newAttempt.sessionId
  const twentyMinutesElapsed =
    params.newAttempt.timestamp - params.previousAttempt.timestamp >= 20 * 60 * 1000
  return differentSession || twentyMinutesElapsed
}

export function clearSpacedReview(): Pick<
  SkillState,
  'reviewScheduledAt' | 'reviewSessionCountAtScheduling'
> {
  return { reviewScheduledAt: null, reviewSessionCountAtScheduling: null }
}
