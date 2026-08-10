import { playerProfileSchema, type PlayerProfile } from '../domain'
import { migrateToCurrentVersion } from './migrations'
import type { PlayerRepository } from './PlayerRepository'

export const STORAGE_KEY = 'ai-arcade-academy:player'

export class LocalStoragePlayerRepository implements PlayerRepository {
  load(): PlayerProfile | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw === null) return null

      const parsed: unknown = JSON.parse(raw)
      const migrated = migrateToCurrentVersion(parsed)
      const result = playerProfileSchema.safeParse(migrated)
      return result.success ? result.data : null
    } catch {
      return null
    }
  }

  save(profile: PlayerProfile): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
    } catch {
      // Storage unavailable, full, or blocked (e.g. private browsing).
      // The session continues with in-memory state only.
    }
  }

  clear(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Nothing to recover from here either.
    }
  }
}
