import { describe, expect, it } from 'vitest'
import { AudioEngine } from './AudioEngine'

describe('AudioEngine', () => {
  it('is muted by default and every play method is a safe no-op', () => {
    const engine = new AudioEngine()
    expect(() => {
      engine.playScore()
      engine.playMistake()
      engine.playSuccess()
      engine.playLevelUp()
      engine.playBadge()
    }).not.toThrow()
  })

  it('never throws even when unmuted in an environment without AudioContext (e.g. this test runner)', () => {
    const engine = new AudioEngine()
    engine.setMuted(false)
    expect(() => {
      engine.playScore()
      engine.playMistake()
      engine.playSuccess()
      engine.playLevelUp()
      engine.playBadge()
    }).not.toThrow()
  })

  it('setMuted toggles without throwing', () => {
    const engine = new AudioEngine()
    expect(() => {
      engine.setMuted(false)
      engine.setMuted(true)
      engine.setMuted(false)
    }).not.toThrow()
  })
})
