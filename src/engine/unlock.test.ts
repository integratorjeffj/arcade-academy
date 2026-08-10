import { describe, expect, it } from 'vitest'
import { isLevelUnlocked, unlockRequirementText } from './unlock'

describe('isLevelUnlocked', () => {
  it('unlocks level 1: no prerequisites and no prior level to have a boss', () => {
    expect(
      isLevelUnlocked({
        prerequisiteMasteries: [],
        priorLevelHasBoss: false,
        priorLevelBossScore: null,
      }),
    ).toBe(true)
  })

  it('unlocks a later level whose prior level simply has no boss challenge', () => {
    expect(
      isLevelUnlocked({
        prerequisiteMasteries: [60],
        priorLevelHasBoss: false,
        priorLevelBossScore: null,
      }),
    ).toBe(true)
  })

  it('requires every prerequisite skill at mastery 60+', () => {
    expect(
      isLevelUnlocked({
        prerequisiteMasteries: [60, 60],
        priorLevelHasBoss: true,
        priorLevelBossScore: 0.7,
      }),
    ).toBe(true)
  })

  it('stays locked when only some prerequisites are met', () => {
    expect(
      isLevelUnlocked({
        prerequisiteMasteries: [60, 59],
        priorLevelHasBoss: true,
        priorLevelBossScore: 0.7,
      }),
    ).toBe(false)
  })

  it('stays locked when prerequisites are met but the boss score is below 70%', () => {
    expect(
      isLevelUnlocked({
        prerequisiteMasteries: [60, 60],
        priorLevelHasBoss: true,
        priorLevelBossScore: 0.69,
      }),
    ).toBe(false)
  })

  it('stays locked when the boss challenge was never attempted', () => {
    expect(
      isLevelUnlocked({
        prerequisiteMasteries: [60, 60],
        priorLevelHasBoss: true,
        priorLevelBossScore: null,
      }),
    ).toBe(false)
  })

  it('unlocks at exactly the boundary values', () => {
    expect(
      isLevelUnlocked({
        prerequisiteMasteries: [60],
        priorLevelHasBoss: true,
        priorLevelBossScore: 0.7,
      }),
    ).toBe(true)
  })
})

describe('unlockRequirementText', () => {
  it('names the missing skills and the boss requirement', () => {
    const text = unlockRequirementText({
      prerequisiteSkillNames: ['Prompt Anatomy', 'Source Verification'],
      prerequisiteMasteries: [40, 60],
      priorLevelTitle: 'Foundations',
      priorLevelBossScore: 0.5,
    })
    expect(text).toContain('Prompt Anatomy')
    expect(text).not.toContain('Source Verification')
    expect(text).toContain('Foundations')
  })

  it('reports fully unlocked when nothing is missing', () => {
    const text = unlockRequirementText({
      prerequisiteSkillNames: [],
      prerequisiteMasteries: [],
      priorLevelTitle: null,
      priorLevelBossScore: null,
    })
    expect(text).toBe('Unlocked.')
  })
})
