import type { PlayerProfile } from '../domain'

/**
 * Storage-agnostic contract for reading and writing the local player's
 * progress. Swapping to an enterprise backend later means writing a new
 * implementation of this interface, not rewriting anything that calls it.
 */
export interface PlayerRepository {
  load(): PlayerProfile | null
  save(profile: PlayerProfile): void
  clear(): void
}
