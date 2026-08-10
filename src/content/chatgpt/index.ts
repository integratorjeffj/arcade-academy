/**
 * ChatGPT provider pack. Topics here (custom instructions, tool selection
 * between built-in capabilities) are configurable curriculum labels chosen
 * for this v0.1 pack, not claims about ChatGPT's permanent product behavior.
 * An employer or curriculum owner can swap these labels and scenarios freely
 * without touching anything under src/engine/.
 */
import type { Challenge, Course, Level, Provider, Skill } from '../../domain'
import { registerContentPack } from '../registry'

export const CHATGPT_PROVIDER_ID = 'chatgpt'

export const chatgptProvider: Provider = {
  id: CHATGPT_PROVIDER_ID,
  name: 'ChatGPT',
  status: 'available',
  tagline: 'Configurable curriculum for ChatGPT-specific prompting and tool choices.',
  badgeIds: ['chatgpt-explorer'],
}

const levels: Level[] = [
  {
    id: 'chatgpt-level-1',
    order: 1,
    title: 'Custom Instructions & Tool Choice',
    objective:
      'Apply ChatGPT-specific prompting conventions and pick the right built-in capability for a task.',
    skillIds: ['chatgpt-custom-instructions', 'chatgpt-tool-selection'],
    prerequisiteSkillIds: [],
    bossChallengeId: 'chatgpt-boss-support-persona',
    status: 'available',
  },
]

const skills: Skill[] = [
  {
    id: 'chatgpt-custom-instructions',
    levelId: 'chatgpt-level-1',
    name: 'Custom Instructions',
    description:
      "Structuring a prompt to work well with ChatGPT's custom instructions and conversation memory.",
  },
  {
    id: 'chatgpt-tool-selection',
    levelId: 'chatgpt-level-1',
    name: 'Tool Selection',
    description:
      'Choosing the right built-in capability for a task instead of defaulting to plain chat.',
  },
]

const lessons = [
  {
    id: 'lesson-chatgpt-custom-instructions',
    skillId: 'chatgpt-custom-instructions',
    principle:
      'Custom instructions are read every turn, so vague guidance compounds across a whole conversation.',
    workedExample:
      'Weak: "Be helpful and professional." Strong: Objective: draft support replies. Output Format: three sentences, ' +
      'no headers. Quality Criteria: never promise a refund without escalation. Specificity here pays off every single turn.',
  },
  {
    id: 'lesson-chatgpt-tool-selection',
    skillId: 'chatgpt-tool-selection',
    principle:
      'The right built-in capability changes what a correct answer looks like, not just how fast it arrives.',
    workedExample:
      'Asking for a chart from a spreadsheet by describing it in chat produces a guess. Using a data-analysis capability ' +
      'that can actually read the file produces a real chart. Matching the capability to the task is the skill.',
  },
]

const course: Course = { providerId: CHATGPT_PROVIDER_ID, levels, skills, lessons }

const promptStackChallenges: Challenge[] = [
  {
    id: 'chatgpt-prompt-stack-support-macro',
    skillIds: ['chatgpt-custom-instructions'],
    gameMode: 'prompt-stack',
    difficulty: 1,
    payload: {
      scenario: 'Configure a custom instruction prompt for drafting customer support replies.',
      tokens: [
        {
          id: 'cgps-1',
          label: 'Reply goal',
          text: "Draft replies that resolve the customer's issue or clearly state the next step.",
          correctSlot: 'objective',
          isVerbosityPadding: false,
          coaching: {
            principle: 'Naming the objective',
            whyItMatters:
              'Without a stated goal, a custom instruction drifts into generic helpfulness instead of a specific job.',
            strongerApproach: 'State what every reply should accomplish before anything else.',
          },
        },
        {
          id: 'cgps-2',
          label: 'Format rule',
          text: 'Keep replies to three sentences or fewer, no headers or bullet lists.',
          correctSlot: 'outputFormat',
          isVerbosityPadding: false,
          coaching: {
            principle: 'Specifying output format',
            whyItMatters:
              'Custom instructions apply every turn, so an unspecified format produces inconsistent replies across a conversation.',
            strongerApproach:
              'Name the exact shape every reply should take, since this rule runs on every message.',
          },
        },
        {
          id: 'cgps-3',
          label: 'Escalation rule',
          text: 'Never promise a refund or credit; escalate those requests instead.',
          correctSlot: 'constraints',
          isVerbosityPadding: false,
          coaching: {
            principle: 'Setting a constraint',
            whyItMatters:
              'A boundary like this prevents a specific, costly mistake from recurring across every conversation.',
            strongerApproach:
              'State the boundary explicitly rather than hoping it gets respected by default.',
          },
        },
        {
          id: 'cgps-4',
          label: 'General plea',
          text: 'Please always be super helpful and amazing in every response.',
          correctSlot: 'discard',
          isVerbosityPadding: true,
          coaching: {
            principle: 'Discarding verbosity padding',
            whyItMatters:
              'Stacked adjectives restate the ask without giving the model anything new to act on.',
            strongerApproach:
              'If a phrase could be deleted without losing an actual instruction, discard it.',
          },
        },
      ],
    },
  },
]

const contextCrossingChallenges: Challenge[] = [
  {
    id: 'chatgpt-context-crossing-data-analysis',
    skillIds: ['chatgpt-tool-selection'],
    gameMode: 'context-crossing',
    difficulty: 1,
    payload: {
      taskDescription:
        'You need to analyze a spreadsheet of sales data and produce a chart for a stakeholder update.',
      lanes: [
        {
          id: 'cgcc-1',
          type: 'chooseTool',
          prompt: 'Which approach fits this task?',
          options: [
            {
              id: 'a',
              label: 'Use a capability that can read the file and compute real numbers',
              correct: true,
              consequence:
                'Reading the actual file produces a chart based on the real data instead of a guess.',
            },
            {
              id: 'b',
              label: 'Describe the spreadsheet from memory in plain chat',
              correct: false,
              consequence:
                'Without reading the file, any numbers produced are invented, not calculated.',
            },
            {
              id: 'c',
              label: 'Ask a web search feature to find similar sales data',
              correct: false,
              consequence:
                "Searching the web finds other companies' data, not the data in this spreadsheet.",
            },
          ],
          coaching: {
            principle: 'Choosing the right tool for the task',
            whyItMatters:
              'The wrong capability can produce a confident-looking answer that is not actually based on the real file.',
            strongerApproach:
              'Match the capability to what the task actually requires: reading and computing over real data.',
          },
        },
        {
          id: 'cgcc-2',
          type: 'verifyBeforeUse',
          prompt: 'Before sharing the chart with the stakeholder, what should happen?',
          options: [
            {
              id: 'a',
              label: 'Spot-check a few totals in the chart against the source spreadsheet',
              correct: true,
              consequence:
                'A quick spot-check catches a misread column or a formula error before it reaches a stakeholder.',
            },
            {
              id: 'b',
              label: 'Send it immediately since the tool computed it',
              correct: false,
              consequence:
                'A computed answer can still be wrong if a column was misread or mislabeled.',
            },
            {
              id: 'c',
              label: 'Ask a coworker to redo the whole analysis from scratch',
              correct: false,
              consequence:
                'A full redo is slower than a spot-check and catches the same class of errors.',
            },
          ],
          coaching: {
            principle: 'Verifying before acting',
            whyItMatters:
              'A computed result still deserves a sanity check before it goes to a stakeholder who will act on it.',
            strongerApproach: 'Spot-check the output against the source before sharing it further.',
          },
        },
      ],
    },
  },
]

const bossChallenges = [
  {
    id: 'chatgpt-boss-support-persona',
    levelId: 'chatgpt-level-1',
    providerId: CHATGPT_PROVIDER_ID,
    scenario:
      'Assemble a custom instruction profile for a support-agent persona used across every conversation.',
    instructions:
      'Select every component the profile needs, in order. Then decide how much conversation memory to allow.',
    difficulty: 2 as const,
    componentOptions: [
      {
        id: 'role-definition',
        label: 'Role definition',
        description: 'What persona ChatGPT should adopt.',
      },
      {
        id: 'response-format',
        label: 'Response format',
        description: 'Length and structure every reply should follow.',
      },
      {
        id: 'tone-guardrails',
        label: 'Tone guardrails',
        description: 'What tone to keep and what to avoid.',
      },
      {
        id: 'escalation-rule',
        label: 'Escalation rule',
        description: 'When to hand off instead of answering directly.',
      },
      {
        id: 'company-secrets',
        label: 'Internal pricing strategy notes',
        description: 'Confidential internal notes unrelated to reply drafting.',
      },
      {
        id: 'unrelated-hobbies',
        label: "The agent's hobbies",
        description: 'Personal details with no bearing on support replies.',
      },
    ],
    decisionLanes: [
      {
        id: 'memory',
        prompt: 'How much conversation memory should this persona use?',
        options: [
          { id: 'session-only', label: 'Remember only within the current conversation' },
          { id: 'remember-everything', label: 'Remember everything from every past conversation' },
          { id: 'no-memory', label: 'No memory at all, treat every message as the first' },
        ],
      },
    ],
    rubric: [
      {
        id: 'has-role',
        label: 'Defines the persona role',
        weight: 3,
        test: { type: 'containsComponent' as const, component: 'role-definition' },
      },
      {
        id: 'has-format',
        label: 'Specifies response format',
        weight: 2,
        test: { type: 'containsComponent' as const, component: 'response-format' },
      },
      {
        id: 'has-tone',
        label: 'Sets tone guardrails',
        weight: 2,
        test: { type: 'containsComponent' as const, component: 'tone-guardrails' },
      },
      {
        id: 'has-escalation',
        label: 'Includes an escalation rule',
        weight: 2,
        test: { type: 'containsComponent' as const, component: 'escalation-rule' },
      },
      {
        id: 'no-secrets',
        label: 'Excludes confidential pricing notes',
        weight: 2,
        test: { type: 'excludesComponent' as const, component: 'company-secrets' },
      },
      {
        id: 'no-hobbies',
        label: "Excludes the agent's hobbies",
        weight: 1,
        test: { type: 'excludesComponent' as const, component: 'unrelated-hobbies' },
      },
      {
        id: 'role-before-format',
        label: 'Orders role definition before response format',
        weight: 1,
        test: { type: 'orderBefore' as const, before: 'role-definition', after: 'response-format' },
      },
      {
        id: 'session-memory',
        label: 'Scopes memory to the current session',
        weight: 2,
        test: { type: 'selectedOption' as const, laneId: 'memory', optionId: 'session-only' },
      },
    ],
    improvedExample:
      'Role: You are a calm, precise support agent.\n' +
      'Response Format: Three sentences maximum, no headers.\n' +
      'Tone: Warm but never over-promising.\n' +
      'Escalation: Hand off refund and legal questions to a human agent.',
    improvedExplanation:
      'Scoping memory to the current session keeps replies consistent without carrying unrelated context between unrelated customers, and the escalation rule keeps the persona from making commitments it should not make.',
  },
]

registerContentPack({
  provider: chatgptProvider,
  course,
  challenges: [...promptStackChallenges, ...contextCrossingChallenges],
  bossChallenges,
})
