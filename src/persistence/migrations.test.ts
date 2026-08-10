import { describe, expect, it } from 'vitest'
import { PLAYER_SCHEMA_VERSION } from '../domain'
import { migrateToCurrentVersion, type Migration } from './migrations'

describe('migrateToCurrentVersion', () => {
  it('passes through data already at the current version unchanged', () => {
    const data = { schemaVersion: PLAYER_SCHEMA_VERSION, totalXp: 100 }
    expect(migrateToCurrentVersion(data)).toEqual(data)
  })

  it('returns non-object input unchanged', () => {
    expect(migrateToCurrentVersion(null)).toBeNull()
    expect(migrateToCurrentVersion('a string')).toBe('a string')
  })

  it('chains a registered migration from an older version up to current', () => {
    const upgradeFromZero: Migration = (data) => ({
      ...data,
      schemaVersion: 1,
      totalXp: data.xp ?? 0,
    })
    const table: Record<number, Migration> = { 0: upgradeFromZero }

    const legacy = { xp: 250 } // no schemaVersion field at all, treated as version 0
    const migrated = migrateToCurrentVersion(legacy, table) as Record<string, unknown>

    expect(migrated.schemaVersion).toBe(1)
    expect(migrated.totalXp).toBe(250)
  })

  it('stops chaining when no migration exists for the current stored version', () => {
    const data = { schemaVersion: 0, totalXp: 5 }
    const migrated = migrateToCurrentVersion(data, {}) as Record<string, unknown>
    expect(migrated.schemaVersion).toBe(0) // unmigrated, left as-is for the caller's schema check to reject
  })
})
