import type { Course, Lesson, Level, Skill } from '../../domain'

export const GENERAL_PROVIDER_ID = 'general'

export const levels: Level[] = [
  {
    id: 'level-1',
    order: 1,
    title: 'Prompt Foundations',
    objective: 'Structure a prompt so the result is consistent and easy to evaluate.',
    skillIds: ['prompt-structure', 'prompt-precision'],
    prerequisiteSkillIds: [],
    bossChallengeId: null,
    status: 'available',
  },
  {
    id: 'level-2',
    order: 2,
    title: 'Verification & Trust',
    objective: 'Judge whether an AI-produced claim can be trusted before it ships.',
    skillIds: ['claim-classification', 'calibrated-trust'],
    prerequisiteSkillIds: ['prompt-structure', 'prompt-precision'],
    bossChallengeId: 'boss-meeting-summary',
    status: 'available',
  },
  {
    id: 'level-3',
    order: 3,
    title: 'Workflow Judgment',
    objective: 'Move a task from problem to usable result through a defensible workflow.',
    skillIds: ['information-classification', 'verification-and-escalation'],
    prerequisiteSkillIds: ['claim-classification', 'calibrated-trust'],
    bossChallengeId: 'boss-workflow-verification',
    status: 'available',
  },
  {
    id: 'level-4',
    order: 4,
    title: 'Tool Selection',
    objective: 'Choose the right AI tool and configuration for a given task.',
    skillIds: ['tool-selection'],
    prerequisiteSkillIds: ['information-classification', 'verification-and-escalation'],
    bossChallengeId: null,
    status: 'in-development',
  },
  {
    id: 'level-5',
    order: 5,
    title: 'Workflow Architecture',
    objective: 'Design a repeatable workflow that chains multiple AI steps reliably.',
    skillIds: ['workflow-architecture'],
    prerequisiteSkillIds: ['tool-selection'],
    bossChallengeId: null,
    status: 'in-development',
  },
  {
    id: 'level-6',
    order: 6,
    title: 'Governance & Risk',
    objective: 'Apply responsible-use judgment to higher-stakes AI work.',
    skillIds: ['governance-and-risk'],
    prerequisiteSkillIds: ['workflow-architecture'],
    bossChallengeId: null,
    status: 'in-development',
  },
  {
    id: 'level-7',
    order: 7,
    title: 'Responsible Deployment',
    objective: 'Responsibly help deploy an AI-enabled business process.',
    skillIds: ['responsible-deployment'],
    prerequisiteSkillIds: ['governance-and-risk'],
    bossChallengeId: null,
    status: 'in-development',
  },
]

export const skills: Skill[] = [
  {
    id: 'prompt-structure',
    levelId: 'level-1',
    name: 'Prompt Structure',
    description:
      'Routing the right information into objective, context, constraints, and output format.',
  },
  {
    id: 'prompt-precision',
    levelId: 'level-1',
    name: 'Prompt Precision',
    description: 'Discarding irrelevant or vague input instead of stuffing it into the prompt.',
  },
  {
    id: 'claim-classification',
    levelId: 'level-2',
    name: 'Claim Classification',
    description: 'Sorting claims into supported, needs verification, unsupported, or opinion.',
  },
  {
    id: 'calibrated-trust',
    levelId: 'level-2',
    name: 'Calibrated Trust',
    description:
      'Balancing false negatives against false positives instead of rejecting everything.',
  },
  {
    id: 'information-classification',
    levelId: 'level-3',
    name: 'Information Classification',
    description: 'Applying handling rules based on how information is classified.',
  },
  {
    id: 'verification-and-escalation',
    levelId: 'level-3',
    name: 'Verification and Escalation',
    description:
      'Knowing when to verify, ask for clarification, or get approval instead of assuming.',
  },
  {
    id: 'tool-selection',
    levelId: 'level-4',
    name: 'Tool Selection',
    description: 'Curriculum in development.',
  },
  {
    id: 'workflow-architecture',
    levelId: 'level-5',
    name: 'Workflow Architecture',
    description: 'Curriculum in development.',
  },
  {
    id: 'governance-and-risk',
    levelId: 'level-6',
    name: 'Governance and Risk',
    description: 'Curriculum in development.',
  },
  {
    id: 'responsible-deployment',
    levelId: 'level-7',
    name: 'Responsible Deployment',
    description: 'Curriculum in development.',
  },
]

export const lessons: Lesson[] = [
  {
    id: 'lesson-prompt-structure',
    skillId: 'prompt-structure',
    principle: 'A prompt is a small spec, not a sentence. Each part of the task gets its own slot.',
    workedExample:
      'Weak: "Summarize this call." Strong: Objective: produce a decision log. Context: 45-minute vendor call. ' +
      'Output Format: bulleted list of decisions, owners, and next steps. Naming each slot separately is what makes the result predictable.',
  },
  {
    id: 'lesson-prompt-precision',
    skillId: 'prompt-precision',
    principle:
      'More words are not more context. Padding and vague asks dilute the signal the model needs.',
    workedExample:
      'A token like "please make it good" carries no instruction the model can act on. Discarding it, rather than ' +
      'forcing it into a slot, keeps the prompt legible.',
  },
  {
    id: 'lesson-claim-classification',
    skillId: 'claim-classification',
    principle:
      'A claim is only as trustworthy as the evidence behind it, and evidence has categories.',
    workedExample:
      '"Revenue grew 12 percent" needs a cited source to be Supported. "The team worked hard" is an Opinion, not a fact ' +
      'to verify. Sorting by evidence type, not by how confident the sentence sounds, is the skill.',
  },
  {
    id: 'lesson-calibrated-trust',
    skillId: 'calibrated-trust',
    principle:
      'Rejecting everything is not caution, it is a different kind of error with its own cost.',
    workedExample:
      'A reviewer who flags every claim as unsupported produces a report nobody can act on. Calibration means ' +
      'accepting well-supported claims as readily as catching unsupported ones.',
  },
  {
    id: 'lesson-information-classification',
    skillId: 'information-classification',
    principle: 'Classification determines handling, not the other way around.',
    workedExample:
      'EMPLOYER_POLICY_PLACEHOLDER defines what counts as confidential in a given organization. The game teaches the ' +
      'decision pattern; the real thresholds always come from that policy, not from guessing.',
  },
  {
    id: 'lesson-verification-and-escalation',
    skillId: 'verification-and-escalation',
    principle: 'Proceeding on an assumption is a choice, and it should be a visible one.',
    workedExample:
      'When a source cannot be checked, naming that gap and asking is stronger than quietly filling it with a guess ' +
      'and moving on.',
  },
]

export const generalCourse: Course = {
  providerId: GENERAL_PROVIDER_ID,
  levels,
  skills,
  lessons,
}
