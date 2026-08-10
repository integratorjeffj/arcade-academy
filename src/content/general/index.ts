import { registerContentPack } from '../registry'
import { GENERAL_PROVIDER_ID, generalCourse } from './curriculum'
import { promptStackChallenges } from './promptStackChallenges'
import { contextCrossingChallenges } from './contextCrossingChallenges'
import { hallucinationDefenderChallenges } from './hallucinationDefenderChallenges'
import { bossChallenges } from './bossChallenges'
import type { Provider } from '../../domain'

export const generalProvider: Provider = {
  id: GENERAL_PROVIDER_ID,
  name: 'General AI',
  status: 'available',
  tagline: 'Skills that transfer across any AI assistant.',
  badgeIds: [
    'prompt-builder',
    'context-keeper',
    'verification-scout',
    'clean-signal',
    'second-look',
    'transfer-complete',
    'tool-navigator',
    'workflow-architect',
    'deployment-lead',
  ],
}

registerContentPack({
  provider: generalProvider,
  course: generalCourse,
  challenges: [
    ...promptStackChallenges,
    ...contextCrossingChallenges,
    ...hallucinationDefenderChallenges,
  ],
  bossChallenges,
})
