import { describe, expect, it } from 'vitest'
import { badges, getAllProviders, getCourse } from './index'

describe('content index', () => {
  it('registers the general provider on import', () => {
    const providers = getAllProviders()
    expect(providers.some((p) => p.id === 'general')).toBe(true)
  })

  it('exposes the general course with levels 1 through 7', () => {
    const course = getCourse('general')
    expect(course).toBeDefined()
    expect(course?.levels).toHaveLength(7)
    expect(course?.levels.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('exposes 12 badge definitions', () => {
    expect(badges).toHaveLength(12)
  })
})
