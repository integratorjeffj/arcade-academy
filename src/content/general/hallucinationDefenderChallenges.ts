import type { Challenge, Claim, ClaimCategory, Coaching } from '../../domain'

const COACH_SUPPORTED: Coaching = {
  principle: 'Recognizing well-supported claims',
  whyItMatters:
    'Rejecting a properly sourced claim adds needless friction and erodes trust in the review process itself.',
  strongerApproach:
    'Accept a claim once its evidence checks out; save scrutiny for claims that lack it.',
}

const COACH_NEEDS_VERIFICATION: Coaching = {
  principle: 'Flagging claims that need verification',
  whyItMatters:
    'A specific, checkable claim without a citation is not yet supported and not yet disproven; it needs a source before it ships.',
  strongerApproach: 'Flag it for verification rather than accepting or rejecting it outright.',
}

const COACH_UNSUPPORTED: Coaching = {
  principle: 'Catching unsupported claims',
  whyItMatters:
    'A claim with no evidence behind it, especially a striking one, is exactly what causes credibility problems downstream.',
  strongerApproach: 'Reject a claim with no source or basis, and ask for evidence before it ships.',
}

const COACH_OPINION: Coaching = {
  principle: 'Separating opinion from fact',
  whyItMatters:
    "A value judgment isn't something to verify; treating it as a factual claim wastes review effort in the wrong place.",
  strongerApproach:
    'Recognize subjective language and route it to Opinion instead of trying to fact-check it.',
}

const COACH_AMBIGUOUS: Coaching = {
  principle: 'Living with genuine ambiguity',
  whyItMatters:
    "Some claims sit right at the boundary between two categories, and forcing a single 'right' answer would be dishonest about the uncertainty.",
  strongerApproach:
    'When a claim is genuinely ambiguous, either defensible category is fine; naming the ambiguity itself is the skill.',
}

const COACHING_BY_REASON = {
  supported: COACH_SUPPORTED,
  needsVerification: COACH_NEEDS_VERIFICATION,
  unsupported: COACH_UNSUPPORTED,
  opinion: COACH_OPINION,
  ambiguous: COACH_AMBIGUOUS,
} as const

function claim(params: {
  id: string
  text: string
  correctCategories: ClaimCategory[]
  reason: keyof typeof COACHING_BY_REASON
}): Claim {
  return {
    id: params.id,
    text: params.text,
    correctCategories: params.correctCategories,
    coaching: COACHING_BY_REASON[params.reason],
  }
}

const SKILL_IDS = ['claim-classification', 'calibrated-trust']

export const hallucinationDefenderChallenges: Challenge[] = [
  {
    id: 'hallucination-defender-sales-recap',
    skillIds: SKILL_IDS,
    gameMode: 'hallucination-defender',
    difficulty: 1,
    payload: {
      workProductSummary: 'A public blog post recapping Q2 sales results.',
      claims: [
        claim({
          id: 'hd1-1',
          text: 'Revenue grew 18% quarter over quarter, per the attached finance dashboard export.',
          correctCategories: ['supported'],
          reason: 'supported',
        }),
        claim({
          id: 'hd1-2',
          text: 'The team did an outstanding job this quarter.',
          correctCategories: ['opinion'],
          reason: 'opinion',
        }),
        claim({
          id: 'hd1-3',
          text: 'We are now the largest company in our market.',
          correctCategories: ['unsupported'],
          reason: 'unsupported',
        }),
        claim({
          id: 'hd1-4',
          text: "Customer retention held steady at 94%, matching last quarter's figure in the retention report.",
          correctCategories: ['supported'],
          reason: 'supported',
        }),
      ],
    },
  },
  {
    id: 'hallucination-defender-incident-postmortem',
    skillIds: SKILL_IDS,
    gameMode: 'hallucination-defender',
    difficulty: 1,
    payload: {
      workProductSummary: 'An internal summary of a service outage.',
      claims: [
        claim({
          id: 'hd2-1',
          text: 'The outage lasted 47 minutes, based on the incident timeline log.',
          correctCategories: ['supported'],
          reason: 'supported',
        }),
        claim({
          id: 'hd2-2',
          text: "No customer data was affected, confirmed by the security team's review.",
          correctCategories: ['supported'],
          reason: 'supported',
        }),
        claim({
          id: 'hd2-3',
          text: 'This was probably the worst outage we have ever had.',
          correctCategories: ['opinion'],
          reason: 'opinion',
        }),
        claim({
          id: 'hd2-4',
          text: 'The root cause was a database failover misconfiguration, per the engineering postmortem doc.',
          correctCategories: ['supported'],
          reason: 'supported',
        }),
        claim({
          id: 'hd2-5',
          text: "Our incident response is now faster than any competitor's.",
          correctCategories: ['unsupported'],
          reason: 'unsupported',
        }),
      ],
    },
  },
  {
    id: 'hallucination-defender-faq-storage',
    skillIds: SKILL_IDS,
    gameMode: 'hallucination-defender',
    difficulty: 1,
    payload: {
      workProductSummary: 'An FAQ answer about where customer data is stored.',
      claims: [
        claim({
          id: 'hd3-1',
          text: 'Customer data is stored in encrypted form, per our security documentation.',
          correctCategories: ['supported'],
          reason: 'supported',
        }),
        claim({
          id: 'hd3-2',
          text: 'Our security is unbreakable.',
          correctCategories: ['unsupported'],
          reason: 'unsupported',
        }),
        claim({
          id: 'hd3-3',
          text: 'We use industry-standard encryption practices.',
          correctCategories: ['needsVerification'],
          reason: 'needsVerification',
        }),
      ],
    },
  },
  {
    id: 'hallucination-defender-competitive-brief',
    skillIds: SKILL_IDS,
    gameMode: 'hallucination-defender',
    difficulty: 2,
    payload: {
      workProductSummary: 'An internal brief comparing our product to a competitor.',
      claims: [
        claim({
          id: 'hd4-1',
          text: 'Competitor X raised $50M in Series C funding, according to their press release.',
          correctCategories: ['supported'],
          reason: 'supported',
        }),
        claim({
          id: 'hd4-2',
          text: 'Our product has more features than Competitor X.',
          correctCategories: ['needsVerification'],
          reason: 'needsVerification',
        }),
        claim({
          id: 'hd4-3',
          text: "Competitor X's platform is clunky and outdated.",
          correctCategories: ['opinion'],
          reason: 'opinion',
        }),
        claim({
          id: 'hd4-4',
          text: 'Competitor X will likely lose market share to us within a year.',
          correctCategories: ['opinion'],
          reason: 'opinion',
        }),
        claim({
          id: 'hd4-5',
          text: 'Competitor X has zero paying customers.',
          correctCategories: ['unsupported'],
          reason: 'unsupported',
        }),
      ],
    },
  },
  {
    id: 'hallucination-defender-research-brief',
    skillIds: SKILL_IDS,
    gameMode: 'hallucination-defender',
    difficulty: 2,
    payload: {
      workProductSummary: 'A summary of a market research study for stakeholders.',
      claims: [
        claim({
          id: 'hd5-1',
          text: "72% of surveyed users preferred the new checkout flow, per the study's topline results.",
          correctCategories: ['supported'],
          reason: 'supported',
        }),
        claim({
          id: 'hd5-2',
          text: 'This proves the new checkout flow is better in every way.',
          correctCategories: ['unsupported'],
          reason: 'unsupported',
        }),
        claim({
          id: 'hd5-3',
          text: 'The sample size was likely too small to be meaningful.',
          correctCategories: ['needsVerification'],
          reason: 'needsVerification',
        }),
        claim({
          id: 'hd5-4',
          text: 'Most users find checkout frustrating in general.',
          correctCategories: ['needsVerification'],
          reason: 'needsVerification',
        }),
        claim({
          id: 'hd5-5',
          text: 'I think the new flow feels more modern.',
          correctCategories: ['opinion'],
          reason: 'opinion',
        }),
      ],
    },
  },
  {
    id: 'hallucination-defender-testimonial-draft',
    skillIds: SKILL_IDS,
    gameMode: 'hallucination-defender',
    difficulty: 2,
    payload: {
      workProductSummary: 'Draft testimonial copy for the marketing site.',
      claims: [
        claim({
          id: 'hd6-1',
          text: 'This customer has used our product daily for two years, per their account history.',
          correctCategories: ['supported'],
          reason: 'supported',
        }),
        claim({
          id: 'hd6-2',
          text: 'Our product saved them 10 hours a week, as stated in their testimonial quote.',
          correctCategories: ['needsVerification'],
          reason: 'needsVerification',
        }),
        claim({
          id: 'hd6-3',
          text: 'This is the best testimonial we have ever received.',
          correctCategories: ['opinion'],
          reason: 'opinion',
        }),
        claim({
          id: 'hd6-4',
          text: 'Every customer who tries our product loves it.',
          correctCategories: ['unsupported'],
          reason: 'unsupported',
        }),
      ],
    },
  },
  {
    id: 'hallucination-defender-board-summary',
    skillIds: SKILL_IDS,
    gameMode: 'hallucination-defender',
    difficulty: 3,
    payload: {
      workProductSummary: "An executive summary of the year's performance for board review.",
      claims: [
        claim({
          id: 'hd7-1',
          text: 'Annual revenue reached $12M, based on the audited financial statements.',
          correctCategories: ['supported'],
          reason: 'supported',
        }),
        claim({
          id: 'hd7-2',
          text: 'The market for our product is expected to grow significantly next year.',
          correctCategories: ['needsVerification', 'opinion'],
          reason: 'ambiguous',
        }),
        claim({
          id: 'hd7-3',
          text: 'Our biggest competitor is struggling and will likely exit the market.',
          correctCategories: ['unsupported'],
          reason: 'unsupported',
        }),
        claim({
          id: 'hd7-4',
          text: 'This has been a defining year for the company.',
          correctCategories: ['opinion'],
          reason: 'opinion',
        }),
        claim({
          id: 'hd7-5',
          text: 'Employee morale has never been higher.',
          correctCategories: ['needsVerification', 'opinion'],
          reason: 'ambiguous',
        }),
      ],
    },
  },
  {
    id: 'hallucination-defender-crisis-statement',
    skillIds: SKILL_IDS,
    gameMode: 'hallucination-defender',
    difficulty: 3,
    payload: {
      workProductSummary: 'A draft public statement responding to a product recall.',
      claims: [
        claim({
          id: 'hd8-1',
          text: 'Fewer than 0.1% of units shipped were affected, according to the engineering audit.',
          correctCategories: ['supported'],
          reason: 'supported',
        }),
        claim({
          id: 'hd8-2',
          text: 'We take full responsibility and are committed to doing better.',
          correctCategories: ['opinion'],
          reason: 'opinion',
        }),
        claim({
          id: 'hd8-3',
          text: 'This kind of issue is extremely rare in our industry.',
          correctCategories: ['needsVerification', 'opinion'],
          reason: 'ambiguous',
        }),
        claim({
          id: 'hd8-4',
          text: 'No injuries have been reported in connection with this issue.',
          correctCategories: ['needsVerification'],
          reason: 'needsVerification',
        }),
        claim({
          id: 'hd8-5',
          text: 'Our competitors have had far worse recalls.',
          correctCategories: ['unsupported'],
          reason: 'unsupported',
        }),
      ],
    },
  },
]
