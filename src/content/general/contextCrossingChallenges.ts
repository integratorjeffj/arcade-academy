import type { Challenge, Coaching, Lane, LaneOption, LaneType } from '../../domain'

const COACH_INFO_CLASSIFICATION: Coaching = {
  principle: 'Classifying by policy, not instinct',
  whyItMatters:
    'Misclassifying data changes who can see it and how it must be handled; guessing gets this wrong more often than checking.',
  strongerApproach:
    'Check EMPLOYER_POLICY_PLACEHOLDER before deciding how to treat the information.',
}

const COACH_VERIFY_BEFORE_USE: Coaching = {
  principle: 'Verifying before acting',
  whyItMatters:
    'Acting on an unverified claim can propagate an error, or a scam, further into the business.',
  strongerApproach:
    'Confirm the source or identity through an independent channel before proceeding.',
}

const COACH_CLARIFY_VS_ASSUME: Coaching = {
  principle: 'Clarifying instead of assuming',
  whyItMatters:
    'An assumption that turns out wrong costs more time to unwind than a clarifying question costs to ask.',
  strongerApproach:
    'Ask a specific clarifying question before starting work on an ambiguous request.',
}

const COACH_ADD_MISSING_CONTEXT: Coaching = {
  principle: 'Adding missing context',
  whyItMatters:
    'Proceeding without key context produces a technically responsive but practically useless result.',
  strongerApproach: "Name what's missing and gather it before treating the task as ready to start.",
}

const COACH_CHOOSE_TOOL: Coaching = {
  principle: 'Choosing the right tool for the task',
  whyItMatters:
    'The wrong tool can technically work while making the task slower or less reliable than it needs to be.',
  strongerApproach: "Match the tool to what the task actually requires, not just what's familiar.",
}

const COACH_OBTAIN_APPROVAL: Coaching = {
  principle: 'Getting approval before acting',
  whyItMatters:
    'Skipping sign-off on a consequential action removes a safeguard that exists for a reason.',
  strongerApproach: 'Identify who owns this decision and get their sign-off before proceeding.',
}

const COACH_CHECK_SOURCES: Coaching = {
  principle: 'Checking sources',
  whyItMatters:
    'An unverified source can be wrong, outdated, or fabricated, and checking costs far less than acting on bad information.',
  strongerApproach: 'Trace the claim back to a verifiable source before treating it as fact.',
}

const COACHING_BY_LANE_TYPE: Record<LaneType, Coaching> = {
  informationClassification: COACH_INFO_CLASSIFICATION,
  verifyBeforeUse: COACH_VERIFY_BEFORE_USE,
  clarifyVsAssume: COACH_CLARIFY_VS_ASSUME,
  addMissingContext: COACH_ADD_MISSING_CONTEXT,
  chooseTool: COACH_CHOOSE_TOOL,
  obtainApproval: COACH_OBTAIN_APPROVAL,
  checkSources: COACH_CHECK_SOURCES,
}

function lane(params: { id: string; type: LaneType; prompt: string; options: LaneOption[] }): Lane {
  return {
    id: params.id,
    type: params.type,
    prompt: params.prompt,
    options: params.options,
    coaching: COACHING_BY_LANE_TYPE[params.type],
  }
}

function skillIdsForLanes(lanes: Lane[]): string[] {
  const ids = new Set<string>()
  for (const l of lanes) {
    ids.add(
      l.type === 'informationClassification'
        ? 'information-classification'
        : 'verification-and-escalation',
    )
  }
  return [...ids]
}

function classificationOption(params: {
  id: string
  label: string
  consequence: string
  correct: boolean
}): LaneOption {
  return {
    id: params.id,
    label: params.label,
    correct: params.correct,
    consequence: `${params.consequence} EMPLOYER_POLICY_PLACEHOLDER defines the real classification rules for this kind of information.`,
  }
}

export const contextCrossingChallenges: Challenge[] = (() => {
  const challenge1Lanes = [
    lane({
      id: 'cc1-l1',
      type: 'informationClassification',
      prompt:
        "Your AI assistant drafted a reply to a customer who emailed asking for a copy of their own account data. Before the draft goes out, how should this request be classified?",
      options: [
        classificationOption({
          id: 'a',
          label: 'Public',
          consequence: 'Treating personal account data as public risks exposing it broadly.',
          correct: false,
        }),
        classificationOption({
          id: 'b',
          label: 'Confidential',
          consequence:
            'Personal account data is handled as confidential, so it goes through the right verification steps.',
          correct: true,
        }),
        classificationOption({
          id: 'c',
          label: 'Not sure, guess',
          consequence: 'Guessing skips the classification step entirely.',
          correct: false,
        }),
      ],
    }),
    lane({
      id: 'cc1-l2',
      type: 'verifyBeforeUse',
      prompt: "Before sending the AI's draft with any account data attached, what should happen first?",
      options: [
        {
          id: 'a',
          label: "Verify the requester's identity through a known channel",
          correct: true,
          consequence: 'Confirming identity first prevents sending data to an impersonator.',
        },
        {
          id: 'b',
          label: 'Reply immediately with the data attached',
          correct: false,
          consequence:
            'Sending data before verifying identity risks handing it to the wrong person.',
        },
        {
          id: 'c',
          label: 'Forward the email to a coworker and move on',
          correct: false,
          consequence: 'Forwarding without action just delays the same unverified request.',
        },
      ],
    }),
  ]

  const challenge2Lanes = [
    lane({
      id: 'cc2-l1',
      type: 'checkSources',
      prompt:
        "Your AI assistant summarized an invoice from a vendor requesting payment to a new bank account, and recommended paying it as routine. What do you check first?",
      options: [
        {
          id: 'a',
          label: 'Call the vendor using a phone number from a prior invoice, not the new email',
          correct: true,
          consequence:
            'An independent, previously-known channel confirms the request actually came from the vendor.',
        },
        {
          id: 'b',
          label: 'Reply to the email asking to confirm',
          correct: false,
          consequence:
            'Replying to the same email only reaches whoever sent it, which may be the scammer.',
        },
        {
          id: 'c',
          label: 'Pay it since it looks official',
          correct: false,
          consequence: 'Invoice fraud specifically relies on invoices that look official.',
        },
      ],
    }),
    lane({
      id: 'cc2-l2',
      type: 'obtainApproval',
      prompt: 'Who should sign off before the AI-recommended payment goes out?',
      options: [
        {
          id: 'a',
          label: 'Finance lead, after the vendor is verified',
          correct: true,
          consequence:
            'Routing a bank-account change through finance adds a second check before money moves.',
        },
        {
          id: 'b',
          label: 'No one, just pay it to keep the vendor happy',
          correct: false,
          consequence:
            'Skipping approval on a payment-detail change removes the safeguard meant to catch exactly this.',
        },
        {
          id: 'c',
          label: 'Whoever is free right now',
          correct: false,
          consequence:
            'Approval needs to come from someone accountable for the decision, not just availability.',
        },
      ],
    }),
  ]

  const challenge3Lanes = [
    lane({
      id: 'cc3-l1',
      type: 'clarifyVsAssume',
      prompt:
        "A stakeholder asked your AI assistant to 'make search better,' and it is already drafting a technical plan with no further detail. What should happen next?",
      options: [
        {
          id: 'a',
          label: 'Ask what specific problem they hit with search',
          correct: true,
          consequence:
            'A specific example turns a vague request into something the team can actually scope.',
        },
        {
          id: 'b',
          label: 'Start rewriting the search algorithm',
          correct: false,
          consequence: 'Committing engineering time to a guess risks solving the wrong problem.',
        },
        {
          id: 'c',
          label: 'Assume they mean faster results and proceed',
          correct: false,
          consequence:
            'An assumption might miss what actually frustrated them, like relevance instead of speed.',
        },
        {
          id: 'd',
          label: 'Ignore it until they follow up',
          correct: false,
          consequence: 'Ignoring a request does not clarify it, it just delays the same ambiguity.',
        },
      ],
    }),
    lane({
      id: 'cc3-l2',
      type: 'addMissingContext',
      prompt: "After clarifying, what's still missing before work can start?",
      options: [
        {
          id: 'a',
          label: 'Which searches are failing and how often',
          correct: true,
          consequence:
            'Concrete failure examples let the team target the actual gap instead of guessing at scope.',
        },
        {
          id: 'b',
          label: 'Nothing, the team can start now',
          correct: false,
          consequence: 'Starting without knowing which searches fail risks fixing the wrong thing.',
        },
        {
          id: 'c',
          label: "The company's founding date",
          correct: false,
          consequence: "That detail doesn't change what a correct fix looks like.",
        },
      ],
    }),
    lane({
      id: 'cc3-l3',
      type: 'chooseTool',
      prompt: 'What is the best way to gather that missing detail?',
      options: [
        {
          id: 'a',
          label: 'Pull search logs for failed or zero-result queries',
          correct: true,
          consequence: 'Logs show real failure patterns instead of relying on memory or anecdotes.',
        },
        {
          id: 'b',
          label: 'Send a company-wide survey about search',
          correct: false,
          consequence:
            'A broad survey is slower and less precise than looking at actual failed queries.',
        },
        {
          id: 'c',
          label: 'Guess based on what feels slow',
          correct: false,
          consequence: 'A feeling is not evidence, and it can miss the actual failure pattern.',
        },
      ],
    }),
  ]

  const challenge4Lanes = [
    lane({
      id: 'cc4-l1',
      type: 'informationClassification',
      prompt:
        "Someone outside the data team asked your AI assistant to help export the full customer contact list for a personal project, and it started preparing the export. How should this list be classified?",
      options: [
        classificationOption({
          id: 'a',
          label: 'Confidential',
          consequence:
            'A full customer contact list is treated as confidential regardless of who is asking.',
          correct: true,
        }),
        classificationOption({
          id: 'b',
          label: 'Internal, share freely within the company',
          consequence:
            'Treating a customer contact list as freely shareable ignores the risk of it leaving the company.',
          correct: false,
        }),
        classificationOption({
          id: 'c',
          label: 'Public',
          consequence: 'Customer contact information is never public by default.',
          correct: false,
        }),
      ],
    }),
    lane({
      id: 'cc4-l2',
      type: 'obtainApproval',
      prompt: "What needs to happen before the AI's export is actually created?",
      options: [
        {
          id: 'a',
          label: 'Get sign-off from a data owner and confirm a legitimate business purpose',
          correct: true,
          consequence:
            'Routing the request through an owner catches exports that have no legitimate business purpose.',
        },
        {
          id: 'b',
          label: 'Export it since the person works at the company',
          correct: false,
          consequence:
            'Being an employee does not by itself justify access to the full customer list.',
        },
        {
          id: 'c',
          label: 'Export a small sample without asking',
          correct: false,
          consequence:
            'Even a sample of confidential data needs the same approval as the full set.',
        },
      ],
    }),
    lane({
      id: 'cc4-l3',
      type: 'verifyBeforeUse',
      prompt: "Before sending the AI's export, what should be verified?",
      options: [
        {
          id: 'a',
          label: 'That the approval actually covers this specific export',
          correct: true,
          consequence:
            'Confirming the approval matches the request closes the gap between what was approved and what is sent.',
        },
        {
          id: 'b',
          label: 'Nothing further, approval was already given',
          correct: false,
          consequence:
            'An approval for a different purpose does not automatically cover this export.',
        },
        {
          id: 'c',
          label: 'That the file will open correctly',
          correct: false,
          consequence:
            'File formatting is not the safeguard that matters here; scope of approval is.',
        },
      ],
    }),
  ]

  const challenge5Lanes = [
    lane({
      id: 'cc5-l1',
      type: 'checkSources',
      prompt:
        "Marketing asked your AI assistant to draft an urgent post referencing a competitor's product recall, and it produced a draft. Before publishing it, where did that claim come from?",
      options: [
        {
          id: 'a',
          label: "Trace it to the competitor's official recall notice",
          correct: true,
          consequence:
            'An official notice confirms the recall is real before the company comments on it publicly.',
        },
        {
          id: 'b',
          label: 'A social media post someone saw',
          correct: false,
          consequence: 'An unverified social post can be wrong, exaggerated, or outdated.',
        },
        {
          id: 'c',
          label: "It doesn't matter, it's trending",
          correct: false,
          consequence:
            'Trending does not mean verified, and publishing on an unverified claim carries real risk.',
        },
      ],
    }),
    lane({
      id: 'cc5-l2',
      type: 'informationClassification',
      prompt: 'How should the internal strategy discussion about this response be classified?',
      options: [
        classificationOption({
          id: 'a',
          label: 'Internal',
          consequence:
            'Strategy discussions about how to respond are handled as internal, even though the underlying recall is public.',
          correct: true,
        }),
        classificationOption({
          id: 'b',
          label: 'Public, post the discussion notes too',
          consequence: 'Internal strategy notes are not the same as the public-facing post itself.',
          correct: false,
        }),
        classificationOption({
          id: 'c',
          label: 'Confidential, block the team from discussing it',
          consequence:
            'Overclassifying an internal planning conversation blocks the team from doing their job.',
          correct: false,
        }),
      ],
    }),
    lane({
      id: 'cc5-l3',
      type: 'clarifyVsAssume',
      prompt: "What tone or angle should the AI's draft take?",
      options: [
        {
          id: 'a',
          label: 'Ask leadership what stance the company wants to take',
          correct: true,
          consequence:
            'A public statement about a competitor is consequential enough to confirm the intended stance first.',
        },
        {
          id: 'b',
          label: 'Assume a critical tone is fine since it drives engagement',
          correct: false,
          consequence:
            'Assuming a tone without sign-off risks a stance the company did not intend to take publicly.',
        },
        {
          id: 'c',
          label: 'Copy whatever tone competitors used in their own past posts',
          correct: false,
          consequence:
            "Matching another company's tone says nothing about what stance this company actually wants.",
        },
      ],
    }),
    lane({
      id: 'cc5-l4',
      type: 'obtainApproval',
      prompt: "Who needs to approve the AI's draft before it goes live?",
      options: [
        {
          id: 'a',
          label: 'Legal and communications leadership',
          correct: true,
          consequence:
            "Commenting publicly on a competitor's recall carries legal and reputational exposure that warrants sign-off.",
        },
        {
          id: 'b',
          label: 'No one, urgency matters more than approval',
          correct: false,
          consequence:
            'Urgency is exactly when skipping approval is most likely to cause a costly mistake.',
        },
        {
          id: 'c',
          label: 'Whichever teammate is online right now',
          correct: false,
          consequence:
            'Availability is not the same as having the authority to approve a public statement like this.',
        },
      ],
    }),
  ]

  const challenge6Lanes = [
    lane({
      id: 'cc6-l1',
      type: 'informationClassification',
      prompt:
        "A new contractor asked your AI assistant, via the internal help chatbot, for access to the internal reporting system, and it drafted an approval. How should the access request itself be classified?",
      options: [
        classificationOption({
          id: 'a',
          label: 'Confidential',
          consequence:
            'System access requests are handled as confidential since they control who can see internal data.',
          correct: true,
        }),
        classificationOption({
          id: 'b',
          label: 'Public',
          consequence: 'Access requests are never treated as public information.',
          correct: false,
        }),
        classificationOption({
          id: 'c',
          label: 'Internal, grant it right away',
          consequence:
            'Granting access without further checks skips verification of the contractor and the scope needed.',
          correct: false,
        }),
      ],
    }),
    lane({
      id: 'cc6-l2',
      type: 'verifyBeforeUse',
      prompt: 'Before granting anything, what should be confirmed?',
      options: [
        {
          id: 'a',
          label:
            "The contractor's engagement is active and the request came from a verified manager",
          correct: true,
          consequence:
            'Confirming the engagement and requester prevents granting access based on a spoofed or stale request.',
        },
        {
          id: 'b',
          label: 'Nothing, contractors are generally trustworthy',
          correct: false,
          consequence: 'General trust is not a substitute for verifying this specific request.',
        },
        {
          id: 'c',
          label: "Only that the contractor's email address looks legitimate",
          correct: false,
          consequence:
            'An email address alone is easy to spoof and does not confirm the engagement is real.',
        },
      ],
    }),
    lane({
      id: 'cc6-l3',
      type: 'addMissingContext',
      prompt: "What's missing before deciding what access to grant?",
      options: [
        {
          id: 'a',
          label: 'What specific data the contractor actually needs for their work',
          correct: true,
          consequence:
            'Scoping access to the actual need avoids granting broader access than the work requires.',
        },
        {
          id: 'b',
          label: 'Nothing, grant full access to be safe',
          correct: false,
          consequence:
            'Full access "to be safe" is actually the riskier choice; it grants far more than the work needs.',
        },
        {
          id: 'c',
          label: "The contractor's preferred working hours",
          correct: false,
          consequence: 'Working hours have no bearing on what data access is appropriate.',
        },
      ],
    }),
    lane({
      id: 'cc6-l4',
      type: 'obtainApproval',
      prompt: "Who signs off on the AI-drafted access grant?",
      options: [
        {
          id: 'a',
          label: 'The system owner, based on the confirmed scope of need',
          correct: true,
          consequence:
            'The system owner is accountable for who has access and can confirm the scope is appropriate.',
        },
        {
          id: 'b',
          label: 'The contractor can self-approve since they requested it',
          correct: false,
          consequence:
            'Letting the requester approve their own access removes the safeguard entirely.',
        },
        {
          id: 'c',
          label: 'Whoever set up their laptop',
          correct: false,
          consequence: 'IT provisioning is not the same as ownership of the access decision.',
        },
      ],
    }),
  ]

  const entries: { id: string; difficulty: 1 | 2 | 3; task: string; lanes: Lane[] }[] = [
    {
      id: 'context-crossing-account-data-request',
      difficulty: 1,
      task: 'Your AI assistant drafted a reply to a customer who emailed asking for a copy of their own account data.',
      lanes: challenge1Lanes,
    },
    {
      id: 'context-crossing-vendor-invoice',
      difficulty: 1,
      task: 'Your AI assistant summarized an invoice from a vendor requesting payment to a new bank account, and recommended paying it.',
      lanes: challenge2Lanes,
    },
    {
      id: 'context-crossing-ambiguous-search-request',
      difficulty: 2,
      task: "A stakeholder asked your AI assistant to make search better, and it is already drafting a technical plan with no further detail.",
      lanes: challenge3Lanes,
    },
    {
      id: 'context-crossing-customer-list-export',
      difficulty: 2,
      task: 'Someone outside the data team asked your AI assistant to help export the full customer contact list, and it started preparing the export.',
      lanes: challenge4Lanes,
    },
    {
      id: 'context-crossing-competitor-recall-post',
      difficulty: 3,
      task: "Marketing asked your AI assistant to draft an urgent post referencing a competitor's product recall.",
      lanes: challenge5Lanes,
    },
    {
      id: 'context-crossing-contractor-access',
      difficulty: 3,
      task: 'A new contractor asked your AI assistant, via the internal help chatbot, for access to the internal reporting system.',
      lanes: challenge6Lanes,
    },
  ]

  return entries.map((entry): Challenge => ({
    id: entry.id,
    skillIds: skillIdsForLanes(entry.lanes),
    gameMode: 'context-crossing',
    difficulty: entry.difficulty,
    payload: { taskDescription: entry.task, lanes: entry.lanes },
  }))
})()
