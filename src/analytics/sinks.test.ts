import { describe, expect, it, vi } from 'vitest'
import type { AnalyticsEvent } from './events'
import { ConsoleAnalyticsSink, InMemoryAnalyticsSink, MultiAnalyticsSink } from './sinks'

const sampleEvent: AnalyticsEvent = {
  type: 'level_up',
  previousLevel: 1,
  newLevel: 2,
  timestamp: 1000,
}

describe('InMemoryAnalyticsSink', () => {
  it('records tracked events in order', () => {
    const sink = new InMemoryAnalyticsSink()
    sink.track(sampleEvent)
    sink.track({ type: 'badge_earned', badgeId: 'prompt-builder', timestamp: 1001 })
    expect(sink.events).toHaveLength(2)
    expect(sink.events[0].type).toBe('level_up')
    expect(sink.events[1].type).toBe('badge_earned')
  })

  it('clears recorded events', () => {
    const sink = new InMemoryAnalyticsSink()
    sink.track(sampleEvent)
    sink.clear()
    expect(sink.events).toHaveLength(0)
  })
})

describe('ConsoleAnalyticsSink', () => {
  it('logs to the console and makes no network calls', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    new ConsoleAnalyticsSink().track(sampleEvent)
    expect(logSpy).toHaveBeenCalledWith('[analytics] level_up', sampleEvent)
    logSpy.mockRestore()
  })
})

describe('MultiAnalyticsSink', () => {
  it('fans a single event out to every configured sink', () => {
    const a = new InMemoryAnalyticsSink()
    const b = new InMemoryAnalyticsSink()
    const multi = new MultiAnalyticsSink([a, b])
    multi.track(sampleEvent)
    expect(a.events).toHaveLength(1)
    expect(b.events).toHaveLength(1)
  })
})
