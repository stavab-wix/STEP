// Part A: onboarding. Four short pages to read, no questions: the company, the team, the tools,
// and how time and urgency work. What the student understood shows later, in conversation.
export interface OnboardingStep { id: string; title: string; subtitle: string; wikiDocs: string[]; sections: { heading: string; body: string }[] }

export const ONBOARDING: OnboardingStep[] = [
  {
    id: 'company', title: 'The company in one minute', subtitle: 'Step 1 of 4 · The company',
    wikiDocs: ['company-overview', 'strategy-2026', 'competitors'],
    sections: [
      { heading: 'What Basil does', body: 'Basil delivers weekly meal kits on a subscription. Customers pick a plan of 2, 3 or 4 meals per week, and can skip a week or pause.' },
      { heading: 'Where', body: 'Israel since 2022, billed in ILS. The United Kingdom since January 2026, billed in GBP.' },
      { heading: 'What matters this year', body: 'Profitable growth in Israel (lower churn, lower acquisition cost), proving the UK market, and launching Basil Express.' },
      { heading: 'What is not written down', body: 'The Wiki is short and incomplete on purpose. Much of what you will need lives with the people who own it. Finding the right person and asking is part of the job.' },
    ],
  },
  {
    id: 'team', title: 'Meet your team', subtitle: 'Step 2 of 4 · The people you will work with',
    wikiDocs: ['org-chart', 'ways-of-working'],
    sections: [
      { heading: 'Noa Levi · Head of Analytics', body: 'Your manager. She gives you your assignments and reviews your work. Tell her early when priorities collide or something is late.' },
      { heading: 'Itay Rosen · Senior Data Analyst', body: 'Your buddy. Ask him how things are done. He will point you in a direction, not hand you the answer.' },
      { heading: 'Dana Shalev · Data Engineer', body: 'Owns the warehouse. The person to ask about how data is loaded, migrations and data quality.' },
      { heading: 'Other teams', body: 'Maya Cohen runs Marketing and depends on your numbers. Adv. Michal Barak in Legal answers privacy and customer-data questions. Everyone is in the Directory, with a short profile of who they are outside work.' },
    ],
  },
  {
    id: 'workspace', title: 'Your workspace', subtitle: 'Step 3 of 4 · The tools',
    wikiDocs: ['data-dictionary', 'metrics-glossary', 'privacy-policy'],
    sections: [
      { heading: 'Huddle and Mail', body: 'Huddle is the team chat: channels and direct messages. Mail is where formal requests arrive and where you send deliverables. Mark an email as a submission for a task when you hand in work.' },
      { heading: 'Dashboard and SQL Workbench', body: 'The Dashboard shows the company KPIs over the last three years. The SQL Workbench lets you query the warehouse directly, chart a result and save queries so you can attach them.' },
      { heading: 'Wiki and Directory', body: 'The Wiki holds the Data Dictionary, the Metrics Glossary and company policies. Read them first, but they do not cover everything. The Directory lists everyone you can contact, what they know, and a little about them.' },
      { heading: 'My Tasks, AI Assistant, Deck', body: 'My Tasks shows what you owe and how urgent each assignment is. The AI Assistant can read your workspace, run queries, build slide decks and charts, write notes and email drafts, and set reminders. You can paste screenshots into it. Its usage is metered, and it never sends anything for you. Everything it makes is kept in your Deck.' },
    ],
  },
  {
    id: 'time', title: 'How time works here', subtitle: 'Step 4 of 4 · Time and urgency',
    wikiDocs: ['ways-of-working'],
    sections: [],
  },
];
