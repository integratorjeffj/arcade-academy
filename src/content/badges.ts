import { badgeSchema, type Badge } from '../domain'

// Icon values are shape keywords rendered by <BadgeIcon>, not markup, so
// there is no HTML string to sanitize anywhere in the badge system.
export const badges: Badge[] = [
  {
    id: 'prompt-builder',
    name: 'Prompt Builder',
    description: 'Complete 5 Prompt Stack challenges at difficulty 2 or higher.',
    criteria: { type: 'challengeCount', gameMode: 'prompt-stack', minDifficulty: 2, count: 5 },
    icon: 'stack',
  },
  {
    id: 'context-keeper',
    name: 'Context Keeper',
    description: 'Clear a Context Crossing run with zero classification errors.',
    criteria: { type: 'perfectRun', gameMode: 'context-crossing' },
    icon: 'crossing',
  },
  {
    id: 'verification-scout',
    name: 'Verification Scout',
    description:
      'Finish a Hallucination Defender round with under 10 percent false-positive and false-negative rates.',
    criteria: {
      type: 'errorRateThreshold',
      gameMode: 'hallucination-defender',
      maxFalsePositiveRate: 0.1,
      maxFalseNegativeRate: 0.1,
    },
    icon: 'target',
  },
  {
    id: 'clean-signal',
    name: 'Clean Signal',
    description: 'Complete any challenge at difficulty 3 with zero hints.',
    criteria: { type: 'difficultyNoHints', difficulty: 3 },
    icon: 'spark',
  },
  {
    id: 'second-look',
    name: 'Second Look',
    description: 'Improve accuracy by 20 points or more on a retry of the same challenge.',
    criteria: { type: 'retryImprovement', minAccuracyDeltaPoints: 0.2 },
    icon: 'arrowUp',
  },
  {
    id: 'transfer-complete',
    name: 'Transfer Complete',
    description: 'Pass any boss challenge at 70 percent or higher.',
    criteria: { type: 'bossPass', minScore: 0.7 },
    icon: 'shield',
  },
  {
    id: 'tool-navigator',
    name: 'Tool Navigator',
    description: 'Level 4 content: choosing the right AI tool for a task.',
    criteria: { type: 'locked', reason: 'Level 4 curriculum is in development.' },
    icon: 'compass',
  },
  {
    id: 'workflow-architect',
    name: 'Workflow Architect',
    description: 'Level 5 content: designing repeatable AI-assisted workflows.',
    criteria: { type: 'locked', reason: 'Level 5 curriculum is in development.' },
    icon: 'blueprint',
  },
  {
    id: 'deployment-lead',
    name: 'Deployment Lead',
    description: 'Level 7 content: responsibly helping deploy an AI-enabled process.',
    criteria: { type: 'locked', reason: 'Level 7 curriculum is in development.' },
    icon: 'rocket',
  },
  {
    id: 'chatgpt-explorer',
    name: 'ChatGPT Explorer',
    description: 'Complete the ChatGPT boss challenge.',
    criteria: { type: 'providerBossComplete', providerId: 'chatgpt' },
    icon: 'orbit',
    providerId: 'chatgpt',
  },
  {
    id: 'claude-explorer',
    name: 'Claude Explorer',
    description: 'Locked preview. Claude curriculum is in development.',
    criteria: { type: 'locked', reason: 'Claude curriculum is in development.' },
    icon: 'orbit',
    providerId: 'claude',
  },
  {
    id: 'gemini-explorer',
    name: 'Gemini Explorer',
    description: 'Locked preview. Gemini curriculum is in development.',
    criteria: { type: 'locked', reason: 'Gemini curriculum is in development.' },
    icon: 'orbit',
    providerId: 'gemini',
  },
]

export function getBadge(badgeId: string): Badge | undefined {
  return badges.find((badge) => badge.id === badgeId)
}

badges.forEach((badge) => {
  const result = badgeSchema.safeParse(badge)
  if (!result.success) {
    throw new Error(`Invalid badge "${badge.id}": ${result.error.message}`)
  }
})
