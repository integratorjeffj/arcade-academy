import type { AnalyticsEvent } from './events'

export interface AnalyticsSink {
  track(event: AnalyticsEvent): void
}

/** Logs to the console. No third-party services, no network calls. */
export class ConsoleAnalyticsSink implements AnalyticsSink {
  track(event: AnalyticsEvent): void {
    console.log(`[analytics] ${event.type}`, event)
  }
}

/** Keeps every event in memory. Useful for tests and an in-app debug view. */
export class InMemoryAnalyticsSink implements AnalyticsSink {
  readonly events: AnalyticsEvent[] = []

  track(event: AnalyticsEvent): void {
    this.events.push(event)
  }

  clear(): void {
    this.events.length = 0
  }
}

/** Fans a single track() call out to every configured sink. */
export class MultiAnalyticsSink implements AnalyticsSink {
  private readonly sinks: AnalyticsSink[]

  constructor(sinks: AnalyticsSink[]) {
    this.sinks = sinks
  }

  track(event: AnalyticsEvent): void {
    for (const sink of this.sinks) sink.track(event)
  }
}
