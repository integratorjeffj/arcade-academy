import { beforeEach, describe, expect, it } from 'vitest'
import { createPlayerProfile } from '../domain'
import { LocalStoragePlayerRepository, STORAGE_KEY } from './LocalStoragePlayerRepository'

describe('LocalStoragePlayerRepository', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('returns null when nothing has been saved', () => {
    const repo = new LocalStoragePlayerRepository()
    expect(repo.load()).toBeNull()
  })

  it('round-trips a saved profile', () => {
    const repo = new LocalStoragePlayerRepository()
    const profile = createPlayerProfile({
      playerId: 'player-1',
      displayName: 'Jeff',
      providerId: 'general',
      sessionId: 'session-1',
      now: 1000,
    })

    repo.save(profile)
    const loaded = repo.load()

    expect(loaded).toEqual(profile)
  })

  it('clears the stored profile', () => {
    const repo = new LocalStoragePlayerRepository()
    const profile = createPlayerProfile({
      playerId: 'player-1',
      displayName: null,
      providerId: 'general',
      sessionId: 'session-1',
    })
    repo.save(profile)
    repo.clear()
    expect(repo.load()).toBeNull()
  })

  it('recovers from corrupt JSON instead of throwing', () => {
    window.localStorage.setItem(STORAGE_KEY, '{ this is not valid json')
    const repo = new LocalStoragePlayerRepository()
    expect(() => repo.load()).not.toThrow()
    expect(repo.load()).toBeNull()
  })

  it('recovers from well-formed JSON that fails schema validation', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ totalXp: 'not-a-number' }))
    const repo = new LocalStoragePlayerRepository()
    expect(repo.load()).toBeNull()
  })
})
