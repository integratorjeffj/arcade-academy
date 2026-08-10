import { PLAYER_SCHEMA_VERSION } from '../domain'

export type Migration = (data: Record<string, unknown>) => Record<string, unknown>

/**
 * Keyed by the version a stored record is migrating FROM. When a future
 * schema change ships, add the migration for the outgoing version here;
 * migrateToCurrentVersion chains through them until it reaches the current
 * version. Empty today because version 1 is the first shipped schema.
 */
export const migrations: Record<number, Migration> = {}

export function migrateToCurrentVersion(
  raw: unknown,
  migrationTable: Record<number, Migration> = migrations,
): unknown {
  if (typeof raw !== 'object' || raw === null) return raw

  let data = raw as Record<string, unknown>
  let version = typeof data.schemaVersion === 'number' ? data.schemaVersion : 0

  while (version < PLAYER_SCHEMA_VERSION && migrationTable[version]) {
    data = migrationTable[version](data)
    version += 1
  }

  return data
}
