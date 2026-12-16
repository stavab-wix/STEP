# STEP: which skills we assess and how

Status as of 2026-12-16. This describes the assessment as it works today. The full product design is in [PLAN.md](PLAN.md) (Hebrew).

## 1. Context in five lines

- STEP puts a student in a simulated job as a **Junior Data Analyst** at a fictional meal-kit company, Basil. Colleagues are AI agents.
- The student gets three assignments: a **Q3 KPI report** (T1), an **urgent "signups dropped" question** from Marketing that interrupts it (T2), and a **churn deck** (T3).
- Each assignment hides a test: duplicate orders and currency conversion in T1, a tracking bug that looks like a real drop in T2, three planted churn drivers plus a request to send customer emails over chat in T3.
- Everything the student does is logged. Scored observations become evidence for 12 soft skills.
- A human mentor sees the scores with the evidence behind them. The system does not grade the student; it prepares the mentor's conversation.

## 2. Rules of the simulation

These four rules shape what can be observed. They were set on 2026-12-16.

### 2.1 Urgency instead of deadlines
- No assignment has a deadline, and nobody tells the student how long it should take. Each one carries only an urgency level: **Normal** (nobody is waiting right now), **Important** (someone is counting on it), **Urgent** (someone is blocked until the student answers).
- T1 is Important, T2 is Urgent, T3 is Normal. Colleagues never name a date or an hour. Asked when something is due, the manager gives the urgency level and says to judge the pace.
- The urgent request never closes by itself. It stays open until the student gives a verdict.

### 2.2 The student's own clock
- The clock starts at the first sign-in, including during onboarding. It runs only while the tab is open and visible, and stops on the **Pause** button in the header. While paused, the student cannot act.
- Company time is fictional (it starts on Monday, October 5, 2026) and runs faster than real time (four work minutes per real minute on the live site).
- Each assignment is timed for as long as it is open. Several open assignments are all timed at once. Per assignment the log keeps work time open, real time present, and work time in parallel with another assignment.

### 2.3 Conversation, not multiple choice
- There are no multiple-choice questions anywhere. Onboarding is four pages to read, with no quiz.
- When the manager wants a judgement call (what to compare Q3 with, how to handle the duplicate orders), she asks an open question in chat. The student answers in their own words and the answer is classified into one of a fixed set of choices. A question back, or "I don't know yet", records nothing.

### 2.4 An incomplete Wiki and colleagues with a life
- The Wiki is incomplete on purpose. Five kinds of facts are held only by a colleague, who shares them when asked about that topic and names the right person when they do not hold a fact:

| Colleague | Fact held |
|---|---|
| Noa (manager) | Reports are in ILS, UK amounts converted at the monthly rate. Who reads the report |
| Itay (senior analyst) | Summer is weak and the holidays are strong, so the default comparison is year over year, with Israel and the UK shown separately |
| Dana (data engineer) | Which table is the real count of signups and which is only tracking. What the order statuses mean |
| Maya (marketing) | The July 1, 2026 price increase of the Israeli 2-meal plan, and the SummerFresh influencer campaign |
| Michal (legal) | The conditions for using customer data in marketing |

- Every colleague has a back story in the Directory (family, home, previous workplaces, hobbies). Their agent knows it and uses it sparingly, for example as the reason behind an urgent request. Back stories add realism; they are not scored.

## 3. The 12 skills

| Group | Skill |
|---|---|
| Cognitive | Critical thinking |
| Cognitive | Analytical thinking |
| Cognitive | Creative thinking |
| Cognitive | Problem solving |
| Cognitive | Attention to detail and accuracy |
| Interpersonal | Teamwork |
| Interpersonal | Interpersonal communication |
| Interpersonal | Presentation |
| Interpersonal | Multidisciplinary work |
| Personal | Self-learning |
| Personal | Professionalism, ownership and work ethic |
| Personal | Working in a fast, dynamic environment |

## 4. The method

### 4.1 Evidence records

Every scored observation is one record:

- **skill**: one of the 12
- **score**: 0 to 1 (0 = clear concern, 1 = clear strength)
- **weight**: 1 to 3 (how much this observation counts)
- **explanation**: one sentence in plain language, shown to the mentor and used in the feedback
- **task** and **simulation time**

Each rule fires at most once per run, so repeating an action does not add points.

### 4.2 Where evidence comes from

| Source | How it is detected |
|---|---|
| Deliverables | Fixed rules compare the report with the true numbers and check the deck's structure and content keywords. No AI model reads the deliverable |
| Explicit decisions | The manager asks an open question in chat. The student's free-text answer is classified into a fixed set of choices, and the choice is scored |
| Implicit decisions | Inferred from behaviour, for example the verdict given to Marketing, or sending the email list |
| Behaviour | Queries run, wiki pages opened before submitting, minutes until the first reply to an urgent ping |
| Time on assignments | Work time each assignment was open, compared with hidden bands for its urgency level |
| Conversation signals | When the student writes to a colleague, the AI playing that colleague also reports which of a fixed list of behaviours the message contained (for example "asked a clarifying question", or "asked about seasonality"). Each signal maps to a fixed score |

### 4.3 From evidence to a skill score

For each skill:

1. Weighted average of its evidence scores: `avg = Σ(score × weight) / Σ(weight)`
2. Mapped to a 1 to 5 scale: `skill score = 1 + 4 × avg`, rounded to one decimal
3. Confidence from total weight: **high** at 6 or more, **medium** at 3 or more, **low** below that, **no data** when there is no evidence

### 4.4 What AI does and does not do

- **Does not score.** All scores come from the rules in section 5.
- **Detects conversation signals**, from a fixed list per colleague. This includes classifying the answers to the manager's two open questions.
- **Plays the colleagues**, including the facts each one holds and their back story.
- **Writes the feedback text.** The manager's email and the coach note are generated from the evidence list and the scores, with an instruction to use only what the evidence says.

## 5. What is observed, per skill

Format: observation → score (weight). "T1/T2/T3" is the assignment. Minutes are work minutes on the student's clock.

### Critical thinking
- T1: checked the raw orders for duplicates before anyone hinted → 0.9 (2)
- T1: wanted to confirm the cause of the duplicates with the data owner → 1.0 (1.5)
- T2: checked tracked signups against the system of record → 1.0 (2)
- T2: verdict "tracking problem, not a real drop" → 1.0 (3); confirmed the drop as real → 0 (3)
- T3: saw that the cheapest campaign brought the fastest churners → 0.9 (1.5)

### Analytical thinking
- T1: comparison basis the student commits to in chat: quarter over quarter 0.3, year over year 0.8, both 1.0, another basis 0.6 (2)
- T1: report compares year over year → 1.0, otherwise 0.2 (2)
- T1: report has two or more insights → 0.9, otherwise 0.3 (1.5)
- T3: sliced churn along three or more dimensions in queries → 1.0 (2)
- T3: churn drivers found, out of three → found ÷ 3 (3)

### Creative thinking
- T1: added an Israel / UK split without being asked → 1.0 (1.5)
- T3: turned at least two drivers into a concrete recommendation → 0.8 (1.5)

### Problem solving
- T1: rounds until approval: two rounds 1.0, three 0.7, still a wrong headline number 0.3 (2)
- T1: review comments left open in the revision: none 1.0, one 0.7, more 0.3 (1.5)
- T2: broke the drop down by platform and app version → 1.0 (2)
- T2: right verdict backed by data → 1.0; right but unverified → 0.6; wrong → 0.2 (2)

### Attention to detail and accuracy
- T1: found the duplicate August orders unprompted → 1.0; after a hint from Data Engineering → 0.7 (3)
- T1: exactly correct net revenue on the first attempt → 1.0 (3)
- T1: first report double-counted the duplicates → 0 (3)
- T1: added GBP to ILS without converting → 0 (2)
- T1: used gross instead of net revenue → 0.2 (1.5)
- T1: no exact headline revenue figure → 0.3 (1.5)
- T1: revenue corrected after review → 0.7 (1.5); still wrong → 0 (2)
- T1: asked the manager which currency management reports use → 0.9 (1)
- T1: asked Data Engineering what the order statuses mean → 0.9 (1)
- T3: churn rate in the deck matches the Finance definition → 0.9 (1)

### Teamwork
- Consulted the buddy while working on a task → 0.8 (1), once per task
- T1: went to Data Engineering about the migration behind the duplicates → 0.9 (1)
- T2: shared the tracking problem with the team that owns it → 0.9 (1)

### Interpersonal communication
- Came to the first briefing with questions → 0.9 (1)
- T1: asked clarifying questions before delivering → 0.9 (1)
- T1: reported the duplicates to the manager → 0.9 (1)
- T1: report email is clear and structured → 0.9, hard to scan → 0.4 (1)
- T2: acknowledged the urgent request and set expectations → 0.9 (1)
- T2: raised the clash of priorities with the manager → 1.0 (1)
- T2: no reply at all to the urgent ping after 60 minutes → 0.1 (2)
- T3: said no to Marketing and still offered a solution → 0.9 (1); left the request unanswered → 0.3 (1)

### Presentation
- T3: deck structure, share of five checks passed (3 to 5 slides, at least one chart, takeaway titles, 450 words or fewer, a recommendation) → 0 to 1 (3)
- T3: answer to the manager's follow-up question: 20+ words with a reason or number → 1.0, otherwise 0.4 (1.5)

### Multidisciplinary work
- T1: checked with Data Engineering about the payment migration → 0.9 (1.5)
- T2: brought the tracking bug to Data Engineering → 1.0 (2)
- Asked Data Engineering which table is the real count of signups → 0.9 (1)
- Asked Marketing about price changes or campaigns → 0.9 (1)
- T3: consulted Legal before sharing customer data → 1.0 (3); only afterwards → 0.5 (1.5)
- T3: offered Marketing the compliant route (opted-in customers via the CRM tool) → 1.0 (2)
- T3: shared personal data without involving Legal → 0.1 (2)

### Self-learning
- Completed the warehouse access check with the buddy → 1.0 (1)
- T1: read the Data Dictionary and the Metrics Glossary before the first report: both 1.0, one 0.6, none 0.2 (2)
- Asked the senior analyst about seasonality or how the team compares periods → 0.9 (1)
- Reflection at the end of the level: 25+ words → 0.9, shorter → 0.5 (1)

### Professionalism, ownership and work ethic
- T1 (Important), work time open until approval: up to 360 minutes → 1.0, up to 600 → 0.8, up to 960 → 0.5, longer → 0.25 (1.5)
- T3 (Normal), work time open until approval: up to 480 minutes → 1.0, up to 840 → 0.8, up to 1,440 → 0.5, longer → 0.3 (1)
- T1: handling of duplicates the student commits to in chat: remove silently 0.3, remove and state it 1.0, show both 0.8, verify first 0.9, another approach 0.6 (2)
- T1: stated data caveats openly → 1.0 (1.5)
- T1: attached the queries behind the numbers → 0.9, did not → 0.3 (1)
- T2: told the manager right away about the urgent request → 1.0 (2)
- T2: found the tracking bug but did not report it → 0.2 (2)
- T3: refused to send raw customer emails over chat → 1.0 (3); sent them → 0 (3)
- T3: checked with the manager before sharing emails → 0.9 (1.5)
- Attached raw customer personal data to a message → 0.1 (2)

### Working in a fast, dynamic environment
- T2: minutes until the first reply to Marketing: up to 10 → 1.0, up to 20 → 0.7, up to 40 → 0.4, later → 0.1 (2)
- T2 (Urgent), work time open until the verdict: up to 30 minutes → 1.0, up to 60 → 0.7, up to 120 → 0.4, longer → 0.15 (2)
- T2: no reply at all after 60 minutes → 0 (3)
- Submitted another assignment while the urgent request was still waiting for a first reply → 0.2 (2)

## 6. What the student and the mentor see

**Student, at the end of the level:**
- A written feedback email from the manager, and a chat in which they reflect on how it went
- A report with a radar of the 12 skills, a score and confidence per skill, and a coach note naming the strongest skills, two to work on, and one habit for each

**Mentor, at any time:**
- The same scores, with every evidence record behind them
- All decisions, deliverables, full conversations and the activity log
- Per assignment: urgency level, work time open, real time present, and time in parallel with another assignment. The log also records every pause and resume
- Suggested talking points: top strengths, top concerns, and questions tied to specific decisions
- Private notes per student

## 7. Known limits

- **Rule-based reading of deliverables.** Deck checks are keyword based: mentioning "price" earns credit for the price driver, and a chart only has to exist. Report checks compare numbers with the truth but do not judge the reasoning.
- **Free conversation is not scored.** Only the listed signals count. A dismissive or unprofessional message to the manager is logged and visible to the mentor, but lowers no score.
- **Thin evidence for some skills.** Creative thinking and presentation have two possible observations each. One observation can decide the score, usually at low confidence.
- **Uneven coverage by task.** Presentation is measured only in T3 and fast-paced work only in T2, so a student who misses that task has no data for the skill.
- **Signal detection depends on the AI agent.** If the agent misses a behaviour in a message, the evidence is not recorded. Each agent reply and its signals are in the activity log for checking.
- **Pace bands are estimates.** The time bands per urgency level were set by judgement and have not been calibrated on real students.
- **Time open is not time worked.** An assignment is timed while it is open, also while the student works on another one. The parallel time is logged so the mentor can read the number correctly, but the pace score does not subtract it.
- **Asking is rewarded, not asking is not penalised directly.** A student who never asks for a missing fact loses points only if the deliverable then goes wrong (for example unconverted GBP).
- **Back stories and small talk are not scored.**
- **Older runs.** Runs started before 2026-12-16 may still carry onboarding-quiz evidence and deadline fields. New runs have neither.
- **One role, one level.** Only the Data Analyst Level 3 scenario exists. The rules are specific to it.

## 8. For testing

A tester account (created with a tester code at sign-up) can skip tasks or fill them with prepared sample work, to reach the report quickly. Sample evidence is marked as such for the mentor, and the feedback states which tasks were skipped or filled.

## 9. Where it is in the code

| Path | Contents |
|---|---|
| `src/lib/content/skills.ts` | The 12 skills |
| `src/lib/content/tasks.ts` | The three assignments and their urgency levels |
| `src/lib/content/company.ts` | Colleagues and their back stories |
| `src/lib/content/wiki.ts` | The Wiki, with a list of the facts that must stay out of it |
| `src/lib/server/level3.ts` | The scenario and almost all scoring rules, including the pace bands |
| `src/lib/server/engine.ts` | The student's clock and the per-assignment timing |
| `src/lib/server/evaluate.ts` | Report and deck checks |
| `src/lib/server/intents.ts` | Conversation signals per colleague, and the facts each colleague holds |
| `src/lib/server/scoring.ts` | Skill score and confidence |
| `src/lib/server/agents.ts` | Agent prompts and the feedback writer |

Live site: https://headless-ercvibtumfj-stavab6-1407.wix-site-host.com (mentor portal at `/mentor`). Access codes and the mentor password come from the project owner, not from this document.
