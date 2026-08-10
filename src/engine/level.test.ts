import { describe, expect, it } from 'vitest'
import { calculateLevel } from './level'

describe('calculateLevel', () => {
  it.each([
    [0, 1],
    [99, 1],
    [100, 2],
    [399, 2],
    [400, 3],
    [899, 3],
    [900, 4],
    [1599, 4],
    [1600, 5],
    [2499, 5],
    [2500, 6],
    [3600, 7],
  ])('totalXp=%s -> level %s', (totalXp, expected) => {
    expect(calculateLevel(totalXp)).toBe(expected)
  })
})
