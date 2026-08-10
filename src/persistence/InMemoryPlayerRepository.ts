import type { PlayerProfile } from '../domain'
import type { PlayerRepository } from './PlayerRepository'

/** Same contract as LocalStoragePlayerRepository, useful for tests and previews. */
export class InMemoryPlayerRepository implements PlayerRepository {
  private profile: PlayerProfile | null = null

  load(): PlayerProfile | null {
    return this.profile
  }

  save(profile: PlayerProfile): void {
    this.profile = profile
  }

  clear(): void {
    this.profile = null
  }
}
