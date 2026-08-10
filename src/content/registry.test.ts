import { beforeEach, describe, expect, it } from 'vitest'
import type { Provider } from '../domain'
import {
  __resetRegistryForTests,
  getAllProviders,
  getCourse,
  registerContentPack,
  type ContentPack,
} from './registry'

function pack(overrides: Partial<ContentPack> = {}): ContentPack {
  const provider: Provider = {
    id: 'test-provider',
    name: 'Test Provider',
    status: 'available',
    tagline: 'A provider used only in tests.',
    badgeIds: [],
  }
  return {
    provider,
    course: { providerId: provider.id, levels: [], skills: [], lessons: [] },
    challenges: [],
    bossChallenges: [],
    ...overrides,
  }
}

describe('content registry', () => {
  beforeEach(() => {
    __resetRegistryForTests()
  })

  it('registers a valid content pack and makes it retrievable', () => {
    registerContentPack(pack())
    expect(getAllProviders().map((p) => p.id)).toContain('test-provider')
    expect(getCourse('test-provider')).toBeDefined()
  })

  it('rejects a pack with an invalid provider', () => {
    const invalid = pack({ provider: { ...pack().provider, status: 'nope' as never } })
    expect(() => registerContentPack(invalid)).toThrow()
  })

  it('rejects a pack containing a malformed challenge', () => {
    const invalid = pack({
      challenges: [{ id: '', skillIds: [], gameMode: 'prompt-stack', difficulty: 1 } as never],
    })
    expect(() => registerContentPack(invalid)).toThrow()
  })

  it('returns undefined for a provider that was never registered', () => {
    expect(getCourse('does-not-exist')).toBeUndefined()
  })
})
