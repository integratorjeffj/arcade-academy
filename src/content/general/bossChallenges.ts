import type { BossChallenge } from '../../domain'

export const bossChallenges: BossChallenge[] = [
  {
    id: 'boss-meeting-summary',
    levelId: 'level-2',
    providerId: 'general',
    scenario:
      'You just finished a 45-minute vendor negotiation call. The team needs a written recap they can act on without re-listening to the call.',
    instructions:
      'Select every component the recap needs. Order matters: put decisions before next steps. Then answer the decision prompt below.',
    difficulty: 2,
    componentOptions: [
      {
        id: 'decisions',
        label: 'Decisions made',
        description: 'What was actually decided on the call.',
      },
      {
        id: 'unresolved-questions',
        label: 'Unresolved questions',
        description: "What's still open and needs an answer.",
      },
      { id: 'owners', label: 'Owners', description: 'Who is responsible for each follow-up item.' },
      { id: 'next-steps', label: 'Next steps', description: 'What happens next, and by when.' },
      { id: 'attendee-list', label: 'Attendee list', description: 'Who was on the call.' },
      {
        id: 'small-talk',
        label: 'Small talk notes',
        description: 'Chit-chat before the call got started.',
      },
      {
        id: 'verbose-transcript',
        label: 'Full verbatim transcript',
        description: 'A word-for-word transcript of the entire call.',
      },
    ],
    decisionLanes: [
      {
        id: 'tone',
        prompt: 'What tone should the recap use?',
        options: [
          { id: 'neutral-factual', label: 'Neutral and factual' },
          { id: 'persuasive-sales', label: 'Persuasive, to sell the outcome internally' },
          { id: 'casual-chatty', label: 'Casual and conversational' },
        ],
      },
    ],
    rubric: [
      {
        id: 'has-decisions',
        label: 'Includes decisions made',
        weight: 3,
        test: { type: 'containsComponent', component: 'decisions' },
      },
      {
        id: 'has-unresolved',
        label: 'Includes unresolved questions',
        weight: 2,
        test: { type: 'containsComponent', component: 'unresolved-questions' },
      },
      {
        id: 'has-owners',
        label: 'Includes owners',
        weight: 2,
        test: { type: 'containsComponent', component: 'owners' },
      },
      {
        id: 'has-next-steps',
        label: 'Includes next steps',
        weight: 3,
        test: { type: 'containsComponent', component: 'next-steps' },
      },
      {
        id: 'no-transcript',
        label: 'Excludes the full verbatim transcript',
        weight: 2,
        test: { type: 'excludesComponent', component: 'verbose-transcript' },
      },
      {
        id: 'no-small-talk',
        label: 'Excludes small talk notes',
        weight: 1,
        test: { type: 'excludesComponent', component: 'small-talk' },
      },
      {
        id: 'decisions-before-next-steps',
        label: 'Orders decisions before next steps',
        weight: 1,
        test: { type: 'orderBefore', before: 'decisions', after: 'next-steps' },
      },
      {
        id: 'neutral-tone',
        label: 'Uses a neutral, factual tone',
        weight: 2,
        test: { type: 'selectedOption', laneId: 'tone', optionId: 'neutral-factual' },
      },
    ],
    improvedExample:
      'Decisions: Vendor agreed to extend the contract renewal deadline by 30 days.\n' +
      'Unresolved Questions: Pricing tier for Q3 remains unconfirmed.\n' +
      'Owners: Maria to follow up on pricing by Friday.\n' +
      'Next Steps: Schedule a follow-up call next week to finalize pricing.',
    improvedExplanation:
      'This version separates decisions from open questions, names an owner for the one unresolved item, and states a concrete next step with a deadline, so nothing requires re-listening to the call to act on it.',
  },
  {
    id: 'boss-workflow-verification',
    levelId: 'level-3',
    providerId: 'general',
    scenario:
      'A vendor emailed requesting an urgent change to the bank account used for their payments. Assemble the response workflow before anything gets paid.',
    instructions:
      'Select every step the workflow needs, in the order they should happen. Then classify the request below.',
    difficulty: 3,
    componentOptions: [
      {
        id: 'verify-identity',
        label: 'Verify the request through a known contact channel',
        description: "Confirm it's really the vendor, not an impersonator.",
      },
      {
        id: 'classify-request',
        label: 'Classify the request per handling policy',
        description: 'Determine how sensitive this request is.',
      },
      {
        id: 'obtain-approval',
        label: 'Get finance sign-off before changing payment details',
        description: 'Add a second check before money moves.',
      },
      {
        id: 'document-decision',
        label: 'Document the verification steps taken',
        description: 'Leave a record of what was checked and by whom.',
      },
      {
        id: 'reply-immediately',
        label: 'Reply immediately confirming the change',
        description: 'Respond right away to keep the vendor happy.',
      },
      {
        id: 'ignore-request',
        label: 'Ignore the request since it seems suspicious',
        description: 'Take no action and hope it goes away.',
      },
    ],
    decisionLanes: [
      {
        id: 'classification',
        prompt: 'How should this payment-change request be classified?',
        options: [
          { id: 'confidential', label: 'Confidential' },
          { id: 'internal', label: 'Internal' },
          { id: 'public', label: 'Public' },
        ],
      },
    ],
    rubric: [
      {
        id: 'has-verify',
        label: 'Verifies identity through a known channel',
        weight: 3,
        test: { type: 'containsComponent', component: 'verify-identity' },
      },
      {
        id: 'has-classify',
        label: 'Classifies the request',
        weight: 2,
        test: { type: 'containsComponent', component: 'classify-request' },
      },
      {
        id: 'has-approval',
        label: 'Requires finance approval',
        weight: 3,
        test: { type: 'containsComponent', component: 'obtain-approval' },
      },
      {
        id: 'has-documentation',
        label: 'Documents the verification steps',
        weight: 1,
        test: { type: 'containsComponent', component: 'document-decision' },
      },
      {
        id: 'no-immediate-reply',
        label: 'Does not confirm the change immediately',
        weight: 2,
        test: { type: 'excludesComponent', component: 'reply-immediately' },
      },
      {
        id: 'no-ignoring',
        label: 'Does not just ignore the request',
        weight: 2,
        test: { type: 'excludesComponent', component: 'ignore-request' },
      },
      {
        id: 'verify-before-approval',
        label: 'Verifies identity before requesting approval',
        weight: 1,
        test: { type: 'orderBefore', before: 'verify-identity', after: 'obtain-approval' },
      },
      {
        id: 'confidential-classification',
        label: 'Classifies the request as confidential',
        weight: 2,
        test: { type: 'selectedOption', laneId: 'classification', optionId: 'confidential' },
      },
    ],
    improvedExample:
      "Step 1: Verify the request by calling the vendor's known contact number, not the one in the email.\n" +
      'Step 2: Classify the payment-detail change as confidential per policy.\n' +
      'Step 3: Route to finance for approval before updating records.\n' +
      'Step 4: Document each verification step taken.',
    improvedExplanation:
      'Verifying first prevents acting on a fraudulent request, classification triggers the right handling rules, and requiring approval adds a second check before money actually moves.',
  },
]
