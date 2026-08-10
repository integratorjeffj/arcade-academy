/**
 * Web Audio API generated tones only -- no audio files, no external services.
 * Muted by default; the app syncs `setMuted` to the player's persisted
 * settings.muted on every load and toggle.
 */
export class AudioEngine {
  private context: AudioContext | null = null
  private muted = true

  setMuted(muted: boolean): void {
    this.muted = muted
  }

  private ensureContext(): AudioContext | null {
    if (this.context) return this.context
    const Ctor: typeof AudioContext | undefined =
      typeof window !== 'undefined'
        ? (window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
        : undefined
    if (!Ctor) return null
    try {
      this.context = new Ctor()
      return this.context
    } catch {
      return null
    }
  }

  private tone(params: {
    frequency: number
    startOffsetSeconds: number
    durationMs: number
    type?: OscillatorType
    peakGain?: number
  }): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    try {
      if (ctx.state === 'suspended') void ctx.resume()

      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      oscillator.type = params.type ?? 'sine'
      oscillator.frequency.value = params.frequency

      const startAt = ctx.currentTime + params.startOffsetSeconds
      const peak = params.peakGain ?? 0.12
      const durationSeconds = params.durationMs / 1000

      gain.gain.setValueAtTime(0, startAt)
      gain.gain.linearRampToValueAtTime(peak, startAt + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSeconds)

      oscillator.connect(gain).connect(ctx.destination)
      oscillator.start(startAt)
      oscillator.stop(startAt + durationSeconds + 0.02)
    } catch {
      // Audio is a nice-to-have; never let it break gameplay.
    }
  }

  /** A correct individual decision during play. */
  playScore(): void {
    this.tone({ frequency: 880, startOffsetSeconds: 0, durationMs: 110, peakGain: 0.12 })
  }

  /** An incorrect individual decision. Deliberately gentle, not a buzzer. */
  playMistake(): void {
    this.tone({
      frequency: 220,
      startOffsetSeconds: 0,
      durationMs: 150,
      type: 'sine',
      peakGain: 0.08,
    })
  }

  /** A challenge or boss challenge finished. */
  playSuccess(): void {
    this.tone({ frequency: 659, startOffsetSeconds: 0, durationMs: 120, peakGain: 0.12 })
    this.tone({ frequency: 880, startOffsetSeconds: 0.09, durationMs: 200, peakGain: 0.13 })
  }

  /** A neutral placement click -- carries no correctness signal, used while building a stack. */
  playPlace(): void {
    this.tone({ frequency: 440, startOffsetSeconds: 0, durationMs: 60, type: 'square', peakGain: 0.06 })
  }

  playLevelUp(): void {
    this.tone({ frequency: 523, startOffsetSeconds: 0, durationMs: 100, peakGain: 0.11 })
    this.tone({ frequency: 659, startOffsetSeconds: 0.09, durationMs: 100, peakGain: 0.11 })
    this.tone({ frequency: 784, startOffsetSeconds: 0.18, durationMs: 100, peakGain: 0.11 })
    this.tone({ frequency: 1047, startOffsetSeconds: 0.27, durationMs: 240, peakGain: 0.13 })
  }

  playBadge(): void {
    this.tone({
      frequency: 784,
      startOffsetSeconds: 0,
      durationMs: 100,
      type: 'triangle',
      peakGain: 0.13,
    })
    this.tone({
      frequency: 988,
      startOffsetSeconds: 0.08,
      durationMs: 100,
      type: 'triangle',
      peakGain: 0.13,
    })
    this.tone({
      frequency: 1319,
      startOffsetSeconds: 0.16,
      durationMs: 280,
      type: 'triangle',
      peakGain: 0.15,
    })
  }
}

export const audioEngine = new AudioEngine()
