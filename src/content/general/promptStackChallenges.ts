import type { Challenge, Coaching, PromptSlot, PromptToken } from '../../domain'

const COACH_OBJECTIVE: Coaching = {
  principle: 'Naming the objective',
  whyItMatters:
    'Without a stated goal, the result can drift into generic output instead of addressing what is actually needed.',
  strongerApproach:
    'State the outcome you want before anything else: what should the result accomplish?',
}

const COACH_CONTEXT: Coaching = {
  principle: 'Providing situational context',
  whyItMatters:
    'Context grounds the result in what actually happened, so it does not read like a form letter.',
  strongerApproach:
    'Include the specific detail (what happened, when, to whom) so the result can reference it directly.',
}

const COACH_SOURCE_MATERIAL: Coaching = {
  principle: 'Pointing to source material',
  whyItMatters:
    'Without a named source, the model has no way to distinguish facts from assumptions.',
  strongerApproach:
    'Say explicitly what the result should be based on, and treat everything else as out of scope.',
}

const COACH_CONSTRAINTS: Coaching = {
  principle: 'Setting a constraint',
  whyItMatters:
    'A limit like length, scope, or a prohibition changes what a passing answer looks like.',
  strongerApproach:
    'State the boundary explicitly rather than hoping the result happens to respect it.',
}

const COACH_EXAMPLES: Coaching = {
  principle: 'Giving a worked example',
  whyItMatters:
    'An example shows the shape of a good answer more precisely than a description can.',
  strongerApproach: 'Include a short sample of the style or structure you want matched.',
}

const COACH_OUTPUT_FORMAT: Coaching = {
  principle: 'Specifying output format',
  whyItMatters: 'Without a format constraint, length and structure are left to chance.',
  strongerApproach: 'Name the exact shape the result should take: length, layout, and structure.',
}

const COACH_QUALITY_CRITERIA: Coaching = {
  principle: 'Setting quality criteria',
  whyItMatters:
    'A quality bar has to be explicit, or a result can answer the question and still miss the mark.',
  strongerApproach:
    'State the standard the output must meet, not just the content it must contain.',
}

const COACH_DISCARD_VAGUE: Coaching = {
  principle: 'Discarding vague instructions',
  whyItMatters:
    'A phrase like this carries no instruction the model can act on; it just sounds like guidance.',
  strongerApproach:
    'Replace vague asks with a specific, checkable requirement, or leave them out entirely.',
}

const COACH_DISCARD_IRRELEVANT: Coaching = {
  principle: 'Discarding irrelevant information',
  whyItMatters:
    "Information that doesn't bear on the task adds noise the model has to sort through for no benefit.",
  strongerApproach: 'Keep only what changes what a correct answer looks like.',
}

const COACH_DISCARD_VERBOSE: Coaching = {
  principle: 'Discarding verbosity padding',
  whyItMatters:
    'Stacking adjectives ("excellent," "high quality," "thorough") restates the ask without adding a checkable requirement.',
  strongerApproach:
    'If a phrase could be deleted without losing any actual instruction, discard it.',
}

function token(params: {
  id: string
  label: string
  text: string
  correctSlot: PromptSlot
  coaching: Coaching
  isVerbosityPadding?: boolean
}): PromptToken {
  return {
    id: params.id,
    label: params.label,
    text: params.text,
    correctSlot: params.correctSlot,
    coaching: params.coaching,
    isVerbosityPadding: params.isVerbosityPadding ?? false,
  }
}

export const promptStackChallenges: Challenge[] = [
  {
    id: 'prompt-stack-support-login',
    skillIds: ['prompt-structure'],
    gameMode: 'prompt-stack',
    difficulty: 1,
    payload: {
      scenario: 'Draft a response to a customer who cannot log into their account.',
      tokens: [
        token({
          id: 'psl-1',
          label: 'Resolution goal',
          text: 'The reply should explain the fix and reassure the customer.',
          correctSlot: 'objective',
          coaching: COACH_OBJECTIVE,
        }),
        token({
          id: 'psl-2',
          label: 'What happened',
          text: 'The customer reset their password yesterday and still cannot log in.',
          correctSlot: 'context',
          coaching: COACH_CONTEXT,
        }),
        token({
          id: 'psl-3',
          label: 'Length and format',
          text: 'A short email, three sentences or fewer.',
          correctSlot: 'outputFormat',
          coaching: COACH_OUTPUT_FORMAT,
        }),
        token({
          id: 'psl-4',
          label: 'Tone bar',
          text: 'Calm and reassuring tone, not defensive.',
          correctSlot: 'qualityCriteria',
          coaching: COACH_QUALITY_CRITERIA,
        }),
      ],
    },
  },
  {
    id: 'prompt-stack-feature-announcement',
    skillIds: ['prompt-structure'],
    gameMode: 'prompt-stack',
    difficulty: 1,
    payload: {
      scenario: 'Draft a promotional email announcing a new product feature.',
      tokens: [
        token({
          id: 'psf-1',
          label: 'What the email should do',
          text: 'Announce the new feature and prompt users to try it.',
          correctSlot: 'objective',
          coaching: COACH_OBJECTIVE,
        }),
        token({
          id: 'psf-2',
          label: "What's new",
          text: 'The feature lets users export reports as PDF, launching this week.',
          correctSlot: 'context',
          coaching: COACH_CONTEXT,
        }),
        token({
          id: 'psf-3',
          label: 'Structure',
          text: 'Subject line plus a two-paragraph body.',
          correctSlot: 'outputFormat',
          coaching: COACH_OUTPUT_FORMAT,
        }),
        token({
          id: 'psf-4',
          label: 'Tone guardrail',
          text: "Enthusiastic but not exaggerated; no superlatives like 'revolutionary.'",
          correctSlot: 'qualityCriteria',
          coaching: COACH_QUALITY_CRITERIA,
        }),
      ],
    },
  },
  {
    id: 'prompt-stack-meeting-recap',
    skillIds: ['prompt-structure'],
    gameMode: 'prompt-stack',
    difficulty: 1,
    payload: {
      scenario: 'Ask for a recap of a project kickoff meeting.',
      tokens: [
        token({
          id: 'psm-1',
          label: 'Purpose of the recap',
          text: 'Produce a recap the team can act on this week.',
          correctSlot: 'objective',
          coaching: COACH_OBJECTIVE,
        }),
        token({
          id: 'psm-2',
          label: 'What to base it on',
          text: 'Use the meeting transcript provided below as the only source.',
          correctSlot: 'sourceMaterial',
          coaching: COACH_SOURCE_MATERIAL,
        }),
        token({
          id: 'psm-3',
          label: 'Structure',
          text: 'Bulleted list grouped by: decisions, owners, open questions.',
          correctSlot: 'outputFormat',
          coaching: COACH_OUTPUT_FORMAT,
        }),
        token({
          id: 'psm-4',
          label: 'What to leave out',
          text: 'Do not include small talk or scheduling logistics.',
          correctSlot: 'constraints',
          coaching: COACH_CONSTRAINTS,
        }),
      ],
    },
  },
  {
    id: 'prompt-stack-faq-entry',
    skillIds: ['prompt-structure'],
    gameMode: 'prompt-stack',
    difficulty: 1,
    payload: {
      scenario: 'Generate a short FAQ entry for a product help center.',
      tokens: [
        token({
          id: 'psq-1',
          label: 'Question to answer',
          text: 'Answer the most common question about canceling a subscription.',
          correctSlot: 'objective',
          coaching: COACH_OBJECTIVE,
        }),
        token({
          id: 'psq-2',
          label: 'Style reference',
          text: 'Match the existing FAQ entries: question as a heading, answer in 2 to 3 sentences.',
          correctSlot: 'examples',
          coaching: COACH_EXAMPLES,
        }),
        token({
          id: 'psq-3',
          label: 'Format',
          text: 'One question, one answer, no extra sections.',
          correctSlot: 'outputFormat',
          coaching: COACH_OUTPUT_FORMAT,
        }),
        token({
          id: 'psq-4',
          label: 'Readability bar',
          text: 'Plain language, no internal jargon or ticket numbers.',
          correctSlot: 'qualityCriteria',
          coaching: COACH_QUALITY_CRITERIA,
        }),
      ],
    },
  },
  {
    id: 'prompt-stack-complaint-response',
    skillIds: ['prompt-structure', 'prompt-precision'],
    gameMode: 'prompt-stack',
    difficulty: 2,
    payload: {
      scenario: 'Respond to a customer complaint about a delayed shipment.',
      tokens: [
        token({
          id: 'psc-1',
          label: 'Response goal',
          text: 'Apologize for the delay and give a concrete next step.',
          correctSlot: 'objective',
          coaching: COACH_OBJECTIVE,
        }),
        token({
          id: 'psc-2',
          label: "Why it's late",
          text: 'The order shipped four days late due to a warehouse backlog.',
          correctSlot: 'context',
          coaching: COACH_CONTEXT,
        }),
        token({
          id: 'psc-3',
          label: 'Length limit',
          text: 'Email, under 120 words.',
          correctSlot: 'outputFormat',
          coaching: COACH_OUTPUT_FORMAT,
        }),
        token({
          id: 'psc-4',
          label: 'Accountability bar',
          text: 'Own the delay without blaming the courier by name.',
          correctSlot: 'qualityCriteria',
          coaching: COACH_QUALITY_CRITERIA,
        }),
        token({
          id: 'psc-5',
          label: 'General instruction',
          text: 'Make it sound good.',
          correctSlot: 'discard',
          coaching: COACH_DISCARD_VAGUE,
        }),
        token({
          id: 'psc-6',
          label: 'Unrelated fact',
          text: "The company's fiscal year ends in March.",
          correctSlot: 'discard',
          coaching: COACH_DISCARD_IRRELEVANT,
        }),
      ],
    },
  },
  {
    id: 'prompt-stack-sales-call-summary',
    skillIds: ['prompt-structure', 'prompt-precision'],
    gameMode: 'prompt-stack',
    difficulty: 2,
    payload: {
      scenario: 'Summarize a discovery call with a prospective customer for the sales team.',
      tokens: [
        token({
          id: 'pss-1',
          label: 'Purpose',
          text: 'Capture what the prospect needs and what to do next.',
          correctSlot: 'objective',
          coaching: COACH_OBJECTIVE,
        }),
        token({
          id: 'pss-2',
          label: 'Source',
          text: 'Base it on the call notes pasted below.',
          correctSlot: 'sourceMaterial',
          coaching: COACH_SOURCE_MATERIAL,
        }),
        token({
          id: 'pss-3',
          label: 'Structure',
          text: 'Three sections: Needs, Objections, Next Step.',
          correctSlot: 'outputFormat',
          coaching: COACH_OUTPUT_FORMAT,
        }),
        token({
          id: 'pss-4',
          label: 'Length constraint',
          text: 'Keep each section to two sentences maximum.',
          correctSlot: 'constraints',
          coaching: COACH_CONSTRAINTS,
        }),
        token({
          id: 'pss-5',
          label: 'General instruction',
          text: 'Make the summary really thorough and detailed.',
          correctSlot: 'discard',
          coaching: COACH_DISCARD_VAGUE,
        }),
        token({
          id: 'pss-6',
          label: 'Unrelated fact',
          text: 'The sales team uses a shared calendar for booking demos.',
          correctSlot: 'discard',
          coaching: COACH_DISCARD_IRRELEVANT,
        }),
      ],
    },
  },
  {
    id: 'prompt-stack-onboarding-checklist',
    skillIds: ['prompt-structure', 'prompt-precision'],
    gameMode: 'prompt-stack',
    difficulty: 2,
    payload: {
      scenario: 'Create a first-week checklist for a new hire.',
      tokens: [
        token({
          id: 'pso-1',
          label: 'Purpose',
          text: 'Give the new hire a clear list of what to complete in week one.',
          correctSlot: 'objective',
          coaching: COACH_OBJECTIVE,
        }),
        token({
          id: 'pso-2',
          label: "Who it's for",
          text: 'The role is a remote customer support associate.',
          correctSlot: 'context',
          coaching: COACH_CONTEXT,
        }),
        token({
          id: 'pso-3',
          label: 'Format',
          text: 'Numbered checklist, one action per line.',
          correctSlot: 'outputFormat',
          coaching: COACH_OUTPUT_FORMAT,
        }),
        token({
          id: 'pso-4',
          label: 'Sample items',
          text: "Include items like 'Set up email' and 'Shadow two support calls.'",
          correctSlot: 'examples',
          coaching: COACH_EXAMPLES,
        }),
        token({
          id: 'pso-5',
          label: 'General instruction',
          text: 'Make onboarding feel welcoming.',
          correctSlot: 'discard',
          coaching: COACH_DISCARD_VAGUE,
        }),
        token({
          id: 'pso-6',
          label: 'Unrelated fact',
          text: 'The company was founded eight years ago.',
          correctSlot: 'discard',
          coaching: COACH_DISCARD_IRRELEVANT,
        }),
      ],
    },
  },
  {
    id: 'prompt-stack-quarterly-report',
    skillIds: ['prompt-structure', 'prompt-precision'],
    gameMode: 'prompt-stack',
    difficulty: 3,
    payload: {
      scenario: 'Summarize a quarterly performance report for an internal all-hands update.',
      tokens: [
        token({
          id: 'psr-1',
          label: 'Purpose',
          text: 'Summarize performance so the team understands what changed and why.',
          correctSlot: 'objective',
          coaching: COACH_OBJECTIVE,
        }),
        token({
          id: 'psr-2',
          label: 'Source',
          text: 'Use the attached quarterly report as the only source of numbers.',
          correctSlot: 'sourceMaterial',
          coaching: COACH_SOURCE_MATERIAL,
        }),
        token({
          id: 'psr-3',
          label: 'Format',
          text: 'Five bullet points, one metric per bullet.',
          correctSlot: 'outputFormat',
          coaching: COACH_OUTPUT_FORMAT,
        }),
        token({
          id: 'psr-4',
          label: 'Accuracy bar',
          text: 'Every number must be traceable to the source report, no estimates.',
          correctSlot: 'qualityCriteria',
          coaching: COACH_QUALITY_CRITERIA,
        }),
        token({
          id: 'psr-5',
          label: 'Length limit',
          text: 'Keep the summary under 100 words total.',
          correctSlot: 'constraints',
          coaching: {
            principle: 'Setting a constraint',
            whyItMatters:
              'This limit conflicts with the regional-detail request below; a strong prompt would flag that tension instead of silently picking a winner.',
            strongerApproach:
              'When two constraints conflict, name the conflict explicitly rather than letting one quietly override the other.',
          },
        }),
        token({
          id: 'psr-6',
          label: 'Regional detail requirement',
          text: "Include a dedicated paragraph explaining each region's performance separately.",
          correctSlot: 'constraints',
          coaching: {
            principle: 'Setting a constraint',
            whyItMatters:
              'Five dedicated paragraphs cannot fit inside a 100-word limit; both constraints belong here, but they cannot both be satisfied as written.',
            strongerApproach:
              'Resolve the conflict before sending the prompt: pick brevity or regional detail, or raise the word limit.',
          },
        }),
        token({
          id: 'psr-7',
          label: 'General quality plea',
          text: 'Please make sure this is really excellent and high quality and well written and thorough in every way.',
          correctSlot: 'discard',
          coaching: COACH_DISCARD_VERBOSE,
          isVerbosityPadding: true,
        }),
        token({
          id: 'psr-8',
          label: 'For instance...',
          text: "For instance, do not use the word 'unfortunately' anywhere in the summary.",
          correctSlot: 'constraints',
          coaching: {
            principle: 'Reading intent, not wording',
            whyItMatters:
              "This token opens with 'for instance,' which sounds like an example, but it states a rule to follow, not a sample to imitate.",
            strongerApproach:
              'Classify a token by what it does (require, prohibit, illustrate), not by its opening words.',
          },
        }),
      ],
    },
  },
]
