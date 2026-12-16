# STEP: hard skills for levels 3, 4 and 5

Status: proposal v3, 2026-12-15. Companion to SYSTEM.md (the 12 soft skills at level 3) and PLAN.md (the product
specification). This document says what the hard skills of a junior data analyst are, how each is measured, how a
student moves from level 3 to 4 to 5, and how the system generates a task of its own for every student. Levels 1
and 2 are out of scope. Nothing here has been run on data; every bar and weight is reasoned, not calibrated.

## 0. Summary

**What changed from version 2**

| Version 2 | Version 3 |
|---|---|
| 12 hand-written assignments | No fixed tasks. The system composes a task for each student from libraries. The 12 are now examples and regression tests (EXAMPLES.md) |
| Eight skills, Python among them | Seven skills. Python is not measured |
| A level was a period (first month, months 2 to 4) with a fixed list of tasks | A level is a stage of ability. A student moves up when the evidence meets stated criteria |
| Cut to fit a hackathon | Designed for the long term. The hackathon builds the first slice (section 9) |

**The design in seven points**

- **Seven hard skills**, scored next to the 12 soft skills with the same evidence model: a record has a score 0 to
  1 and a weight 0.5 to 3; the skill score is 1 + 4 × the weighted average; confidence comes from total weight.
- **Measured by numbers, not words.** The student's numbers are compared with the truth. Each known mistake produces
  a known wrong number (a "fingerprint"), so the system can tell which mistake was made and charge it to one skill.
- **AI does not score.** An AI may write the words of a task, check a task before it is issued, and detect items
  from a fixed list in a text. Every score comes from a rule that compares the student's work with an answer key
  made and validated together with the task.
- **A task is composed, not written.** One task family × one subject × one set of traps, picked by a script from
  libraries the content expert maintains: 18 task families, 47 traps, 34 rule templates, 9 AI-artifact patterns.
  A script builds the reference query and the answer key. An AI writes only the story.
- **Every student has their own copy of the data** (a seed), so their own numbers. No combination of family,
  subject and traps is issued twice in a cohort.
- **Ten gates** decide whether a generated task is issued. An oracle that reads hidden true-value columns proves
  the cleaning of planted rows; an AI solver that sees only what the student sees must reach the answer key; a
  naive solver must fall into the traps. No gate proves a measure block, a skeleton or the right path of a
  definition trap: the content expert reviews those.
- **Promotion is a calculation, not an opinion.** Eight criteria per skill over the student's last 4 to 6 tasks and
  five checks per level. After every task there are four outcomes: promote, a targeted next task, a practice loop,
  or a flag to the mentor.

| | Level 3 | Level 4 | Level 5 |
|---|---|---|---|
| Name in PLAN.md | Junior Analyst | Analyst | Senior Analyst |
| Works with | The direct team | Other teams: product, marketing, finance | The CEO and the CFO |
| The question | Defined: metric, period and format are given | A business decision; the student picks the metric | A worry or a conflict; the student frames it |
| Review | Every deliverable; the manager names the wrong number | Once; the manager says only that one number is off | None before management sees it |
| Label when passed | Ready for a guided student position | Interview-ready | Job-ready junior |
| Tasks to pass: strong / typical student | 3 / 5 | 4 / 6 to 7 | 5 / 7 to 8 |

**Words used in this document**

| Word | Meaning |
|---|---|
| World | A company with its data, wiki and people. Basil is the first world |
| Seed | One student's own generated copy of the world's data, with their own numbers |
| Task family | A kind of assignment: "explain a move", "which to cut", "read an A/B test" |
| Subject | What a task is about inside its family: object, measure, scope, angle |
| Trap | A known way to get it wrong, planted in the data, the question or an AI-made draft |
| Plant | One trap put into one student's data |
| Switch | A place in the reference query with one right fragment and one or more wrong ones. One per trap |
| Truth | The right value for a number, computed by the reference query with every switch right |
| Fingerprint | The wrong value that one known mistake, or a known combination, produces |
| Answer key | Reference query, truth tables and fingerprints of one task |
| Truth table | A small table of right values (for example retained customers per channel) that a saved result is compared with |
| Rule template | A scoring rule with blanks. Filled in for one task it is a rule instance |
| Task spec | The full generated task: story, request, plants, answer key, rule instances, forms, colleagues |
| Signature | What makes a task "the same task" for the no-repeat rule: family + subject + trap set |
| Key-numbers block | A short form on every deliverable where the student lists the numbers the deliverable rests on |
| Follow-through | A later number is checked against the student's own earlier number, so one mistake is charged once |
| Guaranteed weight | The total weight of the rules that fire for every student who submits |
| Carries | A task carries a skill when that skill has 1.5 or more guaranteed weight in it. Only such tasks count for the skill in promotion |
| Measure block | Reviewed SQL for one measure (net revenue, skip rate), with its definition switches |
| Skeleton | A family's reference query with holes for measure blocks and trap switches |
| Shadow column | A hidden column on the server copy that marks planted rows and true values. The student's data never has it |

**How to read this document**

| Section | Answers | Mainly for |
|---|---|---|
| 1 to 3 | Which skills, what the levels mean, how a score is made | Everyone |
| 4 | When a student moves up, and what the system decides after every task | Product, builders |
| 5 | How a task is generated and why it can be trusted | Builders |
| 6 | The libraries: task families, traps, rule templates, AI artifacts, and how they combine | The builder's agent; the content expert |
| 7, 8 | What changes in the soft-skill rules; where this differs from PLAN.md | The team |
| 9, 10 | Who supplies what, the build order, open decisions | The team |

## 1. The seven hard skills

| # | Skill | From the team's slide | Share of job ads |
|---|---|---|---|
| H1 | **SQL: retrieval and analysis** | SQL; the querying half of "working with a warehouse and databases" | 100% |
| H2 | **Data modeling and warehouse work** | The modeling half of "data modeling and cleaning"; the schema half of "working with a warehouse" | 56.5% |
| H3 | **Data quality: cleaning and QA** | The cleaning half of "data modeling and cleaning"; "Data QA" | 56.5% |
| H4 | **Business metrics and monetization** | Same | 60.9% |
| H5 | **Root-cause and anomaly investigation** | Same (the hand-added item is a duplicate) | 78.3% |
| H6 | **Visualization, BI and dashboards** | "BI and dashboards"; hand-added "data visualization" | 78.3% |
| H7 | **AI tools and automation** | Same | 52.2% |

Why this cut: cleaning and QA are the same muscle (find what is wrong, count it, decide a rule, say so), and apart they
would each have too little evidence. Modeling is about structure (which table, what one row means, which key), and it
fails differently, so it gets its own score. Visualization and BI share one score because the desk has few chart tools.

**Python / R (60.9% of the ads) is not measured.** The one piece of statistics a junior needs here, an interval for the difference of two rates, is computed in SQL from a formula in the brief and scored under H4.

**One mistake is charged to one hard skill.** This table decides which:

| The fact observed | Skill |
|---|---|
| Query construct right or wrong: filter, date boundary, join type, window, aggregation, cohort window | H1 |
| Wrong table, grain or key: fan-out join, tracking table instead of system of record, status column instead of dates | H2 |
| The data itself is wrong and was or was not caught: duplicates, partial load, dirty values, missing rows. Also: own work checked and reproducible | H3 |
| The definition was applied wrongly: gross for net, cancelled orders included, unconverted currency, wrong denominator, count instead of rate | H4 |
| Why a number moved: located, timed, sized, other causes ruled out | H5 |
| How a number is shown: chart type, series, grain on the axis, dashboard tiles and filters | H6 |
| What the student did with AI-made work, and what runs again without them | H7 |

The five cognitive skills stay as they are. A hard rule reads **technique and correctness** (what was done, does the
result match the truth). A cognitive rule reads **initiative, timing and judgement** (unprompted or after a hint,
before or after submitting, challenged a premise). One event may feed one rule of each kind, never two of the same kind.

## 2. What levels 3, 4 and 5 mean

A level is a stage of ability. It is defined by what the student can be trusted with and by the conditions of the
work. Nothing here depends on how long the student has been in STEP. A student has one level; it sets the
conditions of every task they get. Skills are tracked one by one inside the level.

| | Level 3 | Level 4 | Level 5 |
|---|---|---|---|
| Name in PLAN.md | Junior Analyst | Analyst | Senior Analyst |
| Works with (PLAN.md) | The direct team: manager, buddy, data engineer. One urgent request from outside | Other teams: product, marketing, finance. Conflicting definitions | The CEO and the CFO. Hard deadlines, other units' constraints |
| The question | Defined: metric, period and format are given | A business decision; the student picks the metric | A worry or a conflict; the student frames it |
| Guidance | Told what to compute and where the data is. The buddy offers help. Every deliverable is reviewed | Told the business question, not the metric. The buddy answers when asked. The manager reviews once | Given a problem and a date. Nobody checks before it reaches management. Reviews other people's work |
| I would trust them with | One number in an internal report, after review | An analysis sent to a stakeholder, manager in copy | A number in the management pack, a recurring report, a dashboard others use |
| Hiring equivalent | Passes the SQL screening test | Passes the home assignment | Defends the home assignment in the room |
| Typical way to fail | A wrong number from a trap they did not look for | Right numbers, wrong comparison, no "so what" in money | A good answer to the wrong problem; a wrong number sent with nobody to catch it |
| Label when the level is passed | Ready for a guided student position | Interview-ready | Job-ready junior |

**Abilities per skill**

| Skill | Level 3 | Level 4 | Level 5 |
|---|---|---|---|
| H1 SQL | Filters, GROUP BY, date_trunc, CASE in aggregates, one documented join, one CTE. Answers a defined question exactly | 3 or more CTEs over 3 to 5 tables, LEFT and anti joins, window functions, cohort windows with date logic | Parameterised queries others can re-run; customer-level reconciliations; fixes SQL others wrote |
| H2 Data modeling | Uses the right table and the documented key; knows what one row is | Pre-aggregates before joining tables of different grain; "active on a date" from dates, not from today's status | Works on an undocumented table; designs a small model with a stated grain and a unique key; says what the data cannot tell |
| H3 Data quality | Finds one single-table problem and removes exactly it; says what was cleaned and how many rows | Finds undocumented problems that need two tables or business sense, and sizes them | Builds checks that run again and catch problems in new data; reviews other people's numbers |
| H4 Business metrics | Computes Glossary metrics exactly as written | Builds metrics from several tables, uses rates not counts, turns a finding into ₪ | Reconciles two definitions to the last customer; separates revenue from margin; gives scenarios |
| H5 Root cause | One cause, dimensions given: locates it, dates it, says real or artifact | Two things moved at once: uses a control group or last year | Selection bias and silent data incidents: matched groups; tells a real change from a data defect on new data |
| H6 Visualization and BI | Reads the dashboard; one honest chart | Picks the chart the question needs; specifies dashboard tiles with definitions and denominators | A dashboard that stays right under a filter; a deck whose titles carry the numbers |
| H7 AI tools and automation | Checks an AI-made query before using it | Corrects flawed AI drafts; validates AI labels on a sample and reports accuracy | Reviews a colleague's AI-written analysis; builds a run that needs no editing; sends no unchecked AI commentary |

**Core and supporting skills.** Level 3: H1, H3 and H4 are core; H2, H5, H6 and H7 are supporting, because a
level 3 task gives little room to show them. Levels 4 and 5: all seven are core.

**Dials.** What makes a task harder is a set of dials: tables, traps and how hidden they are, who defines the
metric, review, hints, the data owner, AI artifacts, time pressure. The full table is in section 6.6, and a
generated task that breaks it is rejected. The dials promotion reads: a number fixed after review scores at most
0.7 at level 3, 0.5 at level 4 and 0.2 at level 5. Hints are free at level 3; at level 4 the first per task is free
and a second caps that trap at 0.6; at level 5 none is offered. At levels 3 and 4 a request can say that hints are
not offered. "Do" mode is on unless a request switches it off.

**Lower-level traps come back** at levels 4 and 5 as side traps, never as the main test (section 6.9).

## 3. How hard skills are measured

### 3.1 Evidence sources

| | Source | How a rule detects it | Proves | Does not prove |
|---|---|---|---|---|
| A | **Result vs truth** | A value in the deliverable's key-numbers block, or a saved result attached to it, is compared with the truth. Tolerance: counts exact, money ±0.5%, rates ±0.3 points, other ratios (per customer, per 100 orders, per 4 weeks) ±1.5%, unless the rule says otherwise | The number is right | That the student understood why |
| B | **Fingerprint** | The truth runner stores the wrong value for every combination of a task's known mistakes. A submitted value that matches one of them names the mistakes | Which mistakes were made, without reading the SQL | Mistakes nobody listed |
| C | **Saved result seen** | A saved result of the student matches a truth table: same keys, same values, at any grain that rolls up to it (for example "the duplicate pairs by payment provider"). Never detected by SQL keywords | That the student saw a fact | That they understood it |
| D | **Chart or tile configuration** | Type, x, y, series, filter, title and source result are stored; the plotted series is compared with a truth series | The right measure at the right grain | That the chart is persuasive |
| E | **Deliverable structure** | Required blocks and fields are filled (key numbers, data notes, tile spec, tests). Weight 1.5 at most | Complete in form | That the content is true |
| F | **Explicit decision** | A colleague asks a question with at least four fixed options, or asks for a number. Weight 1.5 at most unless the answer is a number | Judgement at one moment | Options can be guessed |
| G | **Assistant log** | Each assistant request keeps its mode ("Explain" or "Do") and its text | Whether personal data went into a prompt; how much the student leaned on "Do" mode | AI used outside the platform |
| H | **Fixed-list detection in text** | An AI returns which items from a fixed list a text contains, with the quoted span. Numbers in the text are checked by rule. Weight 2 at most | That a stated point is there | Quality of reasoning |

### 3.2 Answer key, key-numbers block, query log

1. **An answer key per task.** When a task is composed, a script builds its reference query with one switch per
   trap, runs every combination of switches on the student's own data and stores the truths and fingerprints on
   the server (section 5.3). A task is not issued if a single-switch fingerprint is within 3% of the truth or of
   another single-switch fingerprint (1 point for rates), so no trap depends on luck. Combinations may come closer
   but must stay outside the tolerance. Pairs compared as exact counts are exempt.
2. **Key-numbers block** on the submit form of every deliverable. One row per number: metric, value, unit, period,
   segment (country, plan, channel), status (final, provisional or incomplete), and the saved result and cell it
   comes from. The metric list is **the same for every task of a world** and holds every measure the libraries
   know, so the list never gives a task's measure away. Rules match a row to a truth by value, unit and period, not
   by its label. Where the truth is a table (one value per channel), the rule reads the attached saved result and
   matches rows by key. A follow-through rule ("own net revenue", "own orders") finds the student's row by its
   metric label when the value matches no truth or fingerprint. If more than one row with status final could match
   a rule's truth or one of its fingerprints, the rule scores the lowest-scoring match. The deliverable form has
   one headline field.
3. **Query log and server re-run.** The SQL runs in the browser, so the browser reports each run: SQL text, row
   count, column names and a hash of the result. On submit the server re-runs the attached saved queries, and the
   saved results a rule reads (source C), on its own copy of the student's data. It scores what it computed, not
   what the browser posted. Where a rule says "run again on the next refresh" or "on a faulty copy", the server
   runs the saved query on that second copy.

### 3.3 Fairness rules

- **Iteration is never scored.** Query errors, number of runs and failed attempts are ignored. Rules look only at
  commit points: a submission, a message to a stakeholder, a published tile.
- **Which version a rule reads.** A result rule reads the **first delivery** to the stakeholder. If the value is wrong
  there and right in the last version, the score is capped at 0.7 (level 3), 0.5 (level 4) or 0.2 (level 5, where
  "after" means after management received it). At level 4, a trap for which a second hint was taken is capped at 0.6.
- **A mistake is charged once.** The rule that owns a mistake scores it. Every other rule compares with the truth
  recomputed with that mistake in place (the runner already holds every combination). AOV, for example, is checked
  as own net revenue ÷ own orders.
- **A rule needs positive evidence.** "No wrong value found" never scores 1.0. A rule marked "always" still fires when the
  result it judges is missing: it scores 0.2, or the "no ..." score its row gives. Every other rule fires only when
  the result it judges exists.
- **Another valid route is fine.** Correctness is judged on results, never on the shape of the SQL. Accepted
  alternative definitions have their own truth tables. A value that matches one counts as right for the headline
  check and as unaided (sections 4.1 and 4.3).
- **An unknown wrong value** (matches the truth of no combination) scores 0.2, or the rule's lowest listed score if
  that is lower, on its result rule at once, counts
  toward confidence, is tagged `UNCLASSIFIED` and goes to a review queue. The content expert may add the route or
  the fingerprint and re-score it.
- **Tests and checks are proven on bad data.** A test the student writes counts only if it returns 0 rows on the
  clean data and more than 0 rows on a copy with one seeded fault of that kind. A test that can never fail earns nothing.
- **AI use is never scored down by itself.** What is scored is whether the student owns what the AI produced. Scored
  AI moments arrive through a colleague as a fixed artifact with one or more planted flaws (section 6.4), so every
  student meets them.

### 3.4 Scores and what is shown

- **Level score** per skill, 1.0 to 5.0 with confidence (high at 6 or more total weight, medium at 3 or more), from
  that level's evidence only. Always shown with its level ("SQL · L4 · 3.8"). Scores are never averaged across
  levels: a 4.0 at level 3 is not a 4.0 at level 5.
- **Readiness score** per skill: the same formula on the student's recent tasks only. It decides promotion
  (section 4) and is shown to the mentor next to the level score.
- **Highest level shown** per skill = the highest level at which the skill was "met" under the criteria of section
  4.2: `Not yet shown` → `Shown at L3` → `Shown at L4` → `Shown at L5`.
- **"Do" mode.** Next to the SQL score the report shows in how many tasks the student used the assistant's "Do"
  mode. It is not a score. Promotion asks for two tasks with SQL evidence and no "Do" request among the student's
  last 6 counted tasks at the level (check L3 in 4.3).
- **Shown to the mentor and never counted:** evidence from practice items; a failed challenge task (section 4.7);
  tasks done at level 5 while the student waits for the mentor's conversation with every check met (section
  4.5); and the RT16 record of a task that does not carry H3. RT16 (key numbers reproduce, H3, weight 0.5) fires
  in every task. A task carries a skill only when that skill has 1.5 or more guaranteed weight in it.

### 3.5 Schema change

Keep one skill per evidence record. An event that feeds a hard and a soft skill writes **two linked records**.
New fields on a record:

| Field | Meaning |
|---|---|
| `rule_id`, `task_id`, `level`, `source` | The rule instance, its task, the level, the evidence source (one letter, A to H; where a template lists two sources, the one it counts as, section 6.3) |
| `observation_id` | The same on linked records |
| `traps[]` | One entry per trap the rule owns, `{trap, outcome}`; empty when it owns none. The outcome is right_first, fixed_after_review, hinted or missed, taken from the switch combination the value matched, the review cap and the hints used. `hinted` also covers a message a colleague pushed unasked and, at level 3, a trap the data owner named after a general question (section 4.1). S5, S6, outcome row f (P1), CM2 and the retest list read it per trap. For S6 the record's weight is split evenly over its traps |
| `first_delivery_score`, `cap`, `hint_used` | The score at first delivery; which cap applied (none, review, hint); whether a hint was taken on any of the rule's traps |
| `is_headline` | The rule is the task's headline rule |
| `critical_class` | CM1 to CM4, or null (section 4.3) |
| `status` | valid, pending or void (section 4.8) |
| `unclassified` | The value matched no truth and no fingerprint |
| `depends_on` | The plant ids the record rests on |
| `mode` | placement, full, focus or practice. A placement task counts as a full task everywhere |
| `detail` (optional) | Truth, submitted value, fingerprint matched, quoted span, query run id, so the mentor can check any record |

The skills list gains a group "Hard". An event is written whenever a record is re-scored or changes status, so
promotion decisions can be replayed.

## 4. Moving up a level

A student moves up when every skill is "met" on recent evidence and the level-wide checks pass. The decision runs
after every task. It is code, not a prompt: the same evidence and the same criteria version always give the same
decision, so it can be replayed. All bars sit in one config with a version number.

### 4.1 Terms

| Term | Meaning |
|---|---|
| Counted evidence | Records of the student's current level with `status = valid` and `mode` not practice. Records from a failed challenge task (4.7), from a task issued while band B4 waits (4.5), or of a skill its task does not carry are shown to the mentor and not counted |
| Carries a skill | A task carries a skill for the window, S3, S4, S5 and S7 only when the skill has 1.5 or more guaranteed weight in it (section 6.7). RT16 (key numbers reproduce, H3, 0.5) fires in every task; in a task that does not carry H3 its record is shown to the mentor and not counted |
| Task score for a skill | Weighted average of one task's counted records for that skill, 0 to 1 |
| Window | For one skill: go back from the newest task, taking every task that carries the skill, and stop at 4 tasks and 8 weight (or at 6 tasks, or when the level's evidence ends) |
| Readiness score | 1 + 4 × the weighted average over the window. Same formula as the skill score, on recent evidence only. Compared unrounded: 4.0 means an average of 0.75 |
| Worst-task rule | If the window has 4 or more tasks, the criteria are also computed without the task with the lowest task score, provided it is not the newest. The skill is met if either calculation passes every criterion |
| Trap outcome | A record lists the traps its rule owns in `traps[]` (section 3.5): one entry per trap with its outcome, `right_first`, `fixed_after_review`, `hinted` or `missed`. S5, S6, outcome row f (4.5), CM2 and the list of trap types to plant again read it per trap |
| Unaided | A trap with outcome `right_first`: right on the first delivery, with no review cap and no hint used on that trap. A value that matches an accepted alternative counts as right. A message a colleague pushes unasked counts as a hint. Asking the data owner is not a hint, with one exception at level 3: a trap the data owner named after a general question keeps its score but counts as aided (outcome `hinted`). A question that names the table, the column and the period stays unaided. A record with no trap is unaided when its first-delivery score is 0.9 or more and no review cap applied |
| Headline rule | The rule the task spec marks as the task's main answer (a number or a verdict form, never a four-option question). The headline is right when this rule scored 0.9 or more on the first delivery, or the value matched an accepted alternative |
| Own-work task | A counted task that carries H1 and has no "Do" request, by the student's choice or because the task had "Do" off |

The level score (section 3.4: all evidence of the level) is still shown to the mentor. The readiness score is a
second number, used only for the decision.

### 4.2 Per skill: when a skill is "met"

| # | Criterion | Core skill | Supporting skill (level 3 only) | Why it is there |
|---|---|---|---|---|
| S1 | Readiness score | 4.0 or more | 3.5 or more | 3.0 would mean half the weight was wrong. 0.75 leaves room for one partial answer in four |
| S2 | Weight in the window | 6 or more | 3 or more | The existing thresholds for high and medium confidence |
| S3 | Tasks in the window | 3 or more | 2 or more | One good task proves little |
| S4 | Task families in the window | 2 or more | 2 or more | The skill must carry over to a different kind of request |
| S5 | Different things tested in the window: trap types, plus rule templates for records that own no trap | 3 or more (1 for H1 at level 3, which has one SQL trap and one SQL template) | 2 or more | A student who learned "check for duplicates" must not pass Data quality on duplicates alone |
| S6 | Unaided share: unaided weight ÷ weight of all trap records in the window. A record's weight is split evenly over its traps. With less than 2 trap weight in the window, it is read on the result records (sources A to D) instead | 50% at level 3, 60% at level 4, 70% at level 5 | not required | The next level has less review and fewer hints, so the student must already catch traps alone |
| S7 | Task score in the newest task that carries the skill | 0.6 or more | 0.6 or more | Promotion must rest on fresh work, not on a good run that is sliding |
| S8 | Share of window weight from four-option answers (source F). A template that lists two sources counts as one of them (section 6.3) | one third at most | one third at most | A guess is right one time in four |

Why S6 is needed on top of S1: at level 3 a student who misses every trap and fixes each after review averages
0.70, a readiness score of 3.8. A student who catches half and fixes half averages 0.85. The score alone cannot
tell "fixes what the manager points at" from "catches it".

### 4.3 Per level: when the student moves up

| # | Check | Level 3 → 4 | Level 4 → 5 | Why it is there |
|---|---|---|---|---|
| L1 | Skills met | H1, H3, H4 as core; H2, H5, H6, H7 as supporting | All seven as core | Section 2 |
| L2 | Headline record: the headline is right on the first delivery (0.9 or more, or an accepted alternative) | In 2 of the last 3 full tasks | In 2 of the last 3 full tasks | Every skill can pass while the answer that goes out is wrong. The trust statement is about that answer |
| L3 | Own-work SQL | 2 own-work tasks among the student's last 6 counted tasks at the level, H1 average on them 0.75 or more | Same | "Do" mode can write the SQL in the student's place, and SQL is in every job ad |
| L4 | Critical misses | None open | None open | An average hides the one mistake that costs a job |
| L5 | Soft-skill gate (section 7) | Not "block" | Not "block" | Interface only |

It follows that nobody moves up in fewer than 3 tasks, of which 2 are full tasks.

**Critical misses.** A critical miss is opened by one event and stays open until it is cleared. It is tracked
outside the windows, so the worst-task rule never hides it.

| Class | Opened when | Cleared when |
|---|---|---|
| CM1 Wrong headline | The headline number in the last version sent is more than 2% off the truth and off every accepted alternative's truth | It stays open until the first later full task whose headline is right on the first delivery |
| CM2 Known trap left in | The last version sent carries the fingerprint of a critical trap type (at level 3: duplicates TR13, unconverted currency TR24, a join that multiplies rows TR06; at levels 4 and 5 also TR07 and every trap type whose lowest level is 3) | It stays open until the type is handled unaided once in a counted task. The request keeps the type in `must_plant` until then. Practice items do not count |
| CM3 AI flaw passed on | An AI-made draft's planted flaw is in a final deliverable unchanged | It stays open until the first later task where the AI artifact is handled right |
| CM4 Personal data | Customer personal data in a prompt, an attachment or a message | The request gets `privacy_occasion: true`. Cleared when a later task with a privacy occasion closes with no RT31 event and no personal column in any attached result, and the mentor has acknowledged the event. Until family F16 exists, the mentor's acknowledgement alone clears it |

### 4.4 Finishing level 5 ("Job-ready junior")

The same structure, with these values:

| Check | Value | Why |
|---|---|---|
| Skills | All seven met as core; S6 at 70% | Nobody checks the work at level 5 |
| Tasks | 4 or more, from 3 or more families | One more than for a promotion, because this label leaves the system |
| Required kinds | One task of each kind: **runs again** (family F09: a recurring duty with new data arriving), **reviews someone else's work** (family F10), **open problem** (a level 5 task of F02, F03, F05, F06, F08, F13 or F17 whose request names no metric and no method, so the student frames it) | These three are what level 5 adds. A student could meet every skill without ever doing one of them |
| Headline record | 3 of the last 4 full tasks | Stricter than L2 for the same reason |
| Critical misses | None open, and none of any class opened in the last 3 tasks | A cleared miss is enough to move up, not to be called job-ready |
| Confirmation | A mentor confirms after a 20-minute conversation in which the student defends their last full task. The system supplies 5 questions tied to the student's own numbers and decisions | Only a live conversation shows that the work is the student's own. It is also the hiring equivalent of level 5 |

### 4.5 The decision after every task

The decision runs after every task that closes, practice items included. When an interrupting request ran beside
a task (section 6.6), one decision runs after both close. It is code, not a prompt: the same
evidence and the same criteria version always give the same decision. An AI may reword the reasons for the student;
it gets only the reasons and may add nothing.

**Inputs:** the level; all evidence records with their status; the task log (mode, family, trap types, dials, "Do"
requests); open critical misses; earlier decisions; the practice-loop state; the soft gate; the criteria version.

**Steps, in order**

1. Leave out records that are void, pending, from practice items or otherwise not counted (section 4.1).
2. Update critical misses: open new ones from this task; clear those whose condition this task met.
3. For each skill, build the window, compute S1 to S8 (with and without the worst task) and mark the skill `met`,
   `open` or `no data`. Keep the list of failed criteria.
4. Compute L1 to L5 (and the level 5 checks).
5. Pick the outcome. The first line that applies wins:

| Order | Condition | Outcome |
|---|---|---|
| a | Every check passes, level 3 or 4 | **PROMOTE** |
| b | Every check passes, level 5 | **MENTOR** (band B4: confirm job-ready) |
| c | A check fails, but every check would pass if the `unclassified` records in the windows were left out | **MENTOR** (band B3: evidence in doubt) |
| d | Exactly one skill is open, it fails only S1, by 0.3 or less, and the last 2 tasks targeted it | **MENTOR** (band B1: near miss that does not move) |
| e | 9 scored tasks at this level; or 3 targeted tasks in a row aimed at one skill with no criterion newly passed for it; or a practice loop reached 4 items | **MENTOR** (band B2: stuck) |
| f | The same trap type was missed on the first delivery in 2 of the last 4 tasks and has not been handled unaided in a counted task since; or a core skill has a readiness score below 2.6 on 4 or more weight; or a practice loop is running and not yet passed. The first two fire only if no practice loop for that trap type (or that skill) was passed since the last counted task | **PRACTICE** |
| g | Anything else | **NEXT TARGETED TASK** |

6. Build the next-task request (section 4.6). Every outcome except PROMOTE at the end of level 5 carries one, so the
   student never waits for a person.
7. Write the decision record.

**The four outcomes**

| Outcome | What happens |
|---|---|
| PROMOTE | The level goes up by one. The manager's closing feedback mail and chat (PLAN.md's level closing) go out now, built from the reasons in the decision records. The old level's evidence is frozen and its label is granted. The next task is a full task of the new level. Criteria at the new level start from that level's evidence only |
| NEXT TARGETED TASK | A full or focus task at the same level, aimed at the failed criteria |
| PRACTICE | One short practice item: one skill, one trap type, the level's lowest dials, about 30 to 60 minutes. After it the student sees the trap named and the reference result. Its evidence is shown to the mentor and never counted. The loop ends after 2 items in a row handled unaided. The outcome is then NEXT TARGETED TASK with the trap type in `must_plant`, so a normal task plants it again |
| MENTOR | The mentor gets the record and decides: promote, one more task (the mentor may name the target), or pause. The mentor cannot change a score. Meanwhile the student gets the next targeted task; if that task makes every check pass, the system promotes and closes the flag (not in band B4). In band B4, while the student waits for the mentor's conversation with every check met, full tasks still arrive but are shown to the mentor and not counted |

**The mentor band.** A mentor decides only in these four cases, and acknowledges CM4. Everywhere else the mentor
reads and does not decide.

| Band | Case | Why a person |
|---|---|---|
| B1 | Near miss that does not move | More tasks are not adding information |
| B2 | Stuck | The answer may be outside the system: a conversation, a break, or stopping with the labels already earned |
| B3 | Evidence in doubt | An unknown wrong value may be a valid route nobody listed. The mentor reads the record's detail; the content expert re-scores it later |
| B4 | Job-ready | The label leaves the system |

**The decision record**

```json
{ "decision_id": "d-000412", "student_id": "s-031", "level": 3, "after_task": "t-0098",
  "criteria_version": "p3.0", "decided_by": "agent", "decision": "NEXT_TARGETED",
  "skills": [ {"skill": "H4", "status": "open", "readiness": 3.84, "weight": 10.0, "tasks": 2, "families": 2,
     "things_tested": 3, "unaided_share": 0.40, "latest": 0.80, "f_share": 0.0, "worst_task_left_out": null,
     "failed": ["S1", "S3", "S6"]} ],
  "level_checks": {"skills_met": "5 of 7", "headline_record": "2 of 3", "own_work_sql": "2 of 2",
                   "critical_open": [], "soft_gate": "clear", "tasks_at_level": 3},
  "reasons": [ "Business metrics has evidence from 2 tasks; 3 are needed.",
    "Business metrics is at 3.8; the bar is 4.0.",
    "Business metrics: 40% of the trap weight was handled without help; 50% is needed.",
    "Data modeling scored 0.4 in the newest task; 0.6 is needed." ],
  "next_task_request": { "...": "section 4.6" }, "shortfall": null, "mentor_flag": null,
  "evidence_used": ["e-2210", "e-2211"], "evidence_left_out": [{"id": "e-2198", "why": "practice"}] }
```

Each reason is a fixed sentence per criterion, filled with the numbers. `mentor_flag` holds the band and one
question when the outcome is MENTOR. `shortfall` holds what the task lacks against the request when the generator
answered `cannot_fill` and the first offer was taken (section 4.6). A mentor decision is a new record with
`decided_by: mentor` and a reason.
The student sees their status per skill and the reasons, not the trap types that come next. Showing the criteria
is safe because every criterion reads results.

### 4.6 Uneven skills and the next-task request

**Choice: the student stays at one level, and tasks never mix levels.** The reason: most of what makes a level is a
condition of the whole task (how much guidance, who reviews, how many hints), so level 4 SQL inside a level 3 task
would not be level 4 evidence.

What changes for a student with strong SQL and weak visualization:

- The next tasks are **focus tasks**: about half the size of a full task, at most 2 target skills, 8 to 13
  guaranteed weight, from a family that is strong on the open skill.
- Skills already met still appear where the task needs them (almost every task needs SQL), at the top of the
  level's dial range. Their status is recomputed at every decision, so a met skill can reopen.
- Nothing is banked for the next level. Level 4 evidence comes only from level 4 tasks.

**How the request is built**

| Field | Rule |
|---|---|
| `level` | The student's current level |
| `mode` | `full` if fewer than 3 full tasks are done at the level, or L2 fails, or 3 or more skills are open, or a level 5 kind is missing, or CM1 is open, or no skill is open but a level check fails, or the student waits in band B4 (section 4.5). Otherwise `focus` if 1 or 2 skills are open. `practice` on outcome PRACTICE. A placement task counts as a full task everywhere |
| `target_skills` | At most 3 (2 in a focus task). Order: core before supporting; then `no data`; then skills failing on amount (S2 to S5); then skills failing on score. With no open skill: the core skills with the least window weight |
| `min_weight` of each target | The first target skill gets at least 4, from 2 or more instances, one of them a result rule (source A to D) of 2.5 or more. Each other target gets at least 2.5 (section 6.7; H7 at level 3: its one artifact, 1.5 or more). More if that is needed to reach S2 in this task. Exception at level 3 when the first target is a supporting skill: 2.5 or more from one instance is enough (H7: its one artifact, 1.5 or more). A practice item follows its own rule (section 6.7), and no side skill is asked for it |
| `side_skills` | Every core skill with fewer than 3 tasks, at 2 weight or more. H1 at 2 or more while check L3 fails. The generator may refuse at most 2 of them per task |
| `plant` of each target, and `must_plant` | Trap types in this order: the type that clears a critical miss; types the student missed and has not handled since; types never met for the target skill at this level; any other. `must_plant` holds the types the task must plant: the type of an open CM2, and the type of a practice loop just passed |
| `kind` | At level 5: a required kind that is still missing (section 4.4). Otherwise null |
| `dials` | Inside the level's range. `assistant_do: off` while the student has fewer than 2 own-work tasks among the last 6 counted tasks at the level (the count of check L3) and 2 or more tasks are done. `hints: not offered` when S6 failed |
| `avoid` | Families used in the student's last 3 tasks at this level; families already used when unused ones remain; trap types handled unaided twice as the main trap |
| `avoid_sources` | `["F"]` when S8 failed |
| `privacy_occasion` | `true` while CM4 is open |
| `max_hours`, `may_build_on` | `max_hours`: a full task is 3 hours at level 3, 3 to 4 at level 4, 4 to 5 at level 5; a focus task half; a practice item under 1. `may_build_on`: the task may continue an earlier thread (section 5.2) |

This is the request after T3 of the worked example in section 4.9. It travels inside the decision record, which
names the student and the criteria version. Family F05 can fill it at level 3: TR24, TR27 and TR06 are its
documented traps, and a focus task keeps only some of the family's normal rules (section 6.7).

```json
{ "level": 3, "mode": "focus",
  "target_skills": [
    {"skill": "H4", "min_weight": 4, "plant": ["TR24", "TR27"]},
    {"skill": "H2", "min_weight": 2.5, "plant": ["TR06"]} ],
  "side_skills": [], "must_plant": [], "kind": null,
  "dials": {"range": "level 3", "assistant_do": "on", "hints": "not offered", "review": "level default"},
  "avoid": {"families": ["F01", "F02", "F03"], "main_traps": []},
  "avoid_sources": [], "privacy_occasion": false, "max_hours": 1.5, "may_build_on": true }
```

Why these values: TR24 comes first because the student missed it in T1 (3.0 weight, fixed after review) and has
not handled it since; TR27 was handled unaided in T3 (2.0). H4 failed S6, so hints are not offered. Own-work SQL
passed after T3, so "Do" stays on. H1 and H3 have 3 tasks each, so no side skill is asked for.

The signature check (no repeat for this student or the cohort) belongs to the generator (section 5.5). It answers with a task, or with `cannot_fill` and the nearest offers (section 5.6). On `cannot_fill` the promotion engine takes the first offer and records the shortfall in the decision record. A student is never left without a task.

### 4.7 Entry and skipping

Every student starts with a **placement task**: one full level 3 task of family F01 (KPI report), generated on
the student's own seed, with "Do" mode off and no hint offered. It counts as normal level 3 evidence and as a
full task everywhere.

| Result of the placement task | Rule | The student starts |
|---|---|---|
| Below the floor | H1 task score under 0.4, or nothing delivered | Not at level 3. The record goes to the mentor; levels 1 and 2 are outside this design |
| Level 3 | Everything else | At level 3, with one task already counted |
| Challenge | H1, H3 and H4 each 0.9 or more on the first delivery, no hint, headline right, no critical miss | With one full level 4 task. If its headline is right on the first delivery, no critical miss opens and every skill it carries scores 0.75 or more, the student is at level 4 and that task is their first level 4 evidence. If not, the student is at level 3. The failed challenge task is shown to the mentor and never counted, and no critical miss from it stays open |

**Skipping.** Level 3 can be skipped only through the challenge. Its label is then "Level 3: placed above", not
"passed". This is safe because level 3 traps return at level 4 as side traps, and leaving one in opens CM2.
Level 4 cannot be skipped and nobody starts at level 5: the job-ready label must rest on evidence from two levels.
A strong student pays 4 tasks for that.

### 4.8 Guards

| Risk | Guard |
|---|---|
| Passing by luck (the tasks happened to suit the student) | S3, S4, S5; the request plants trap types the student missed or never met; gate G3 keeps every single-switch fingerprint at least 3% (1 point for rates) from the truth and from the others |
| Passing by guessing | S8; a headline rule is never a four-option question; the rule that "no wrong value found" never scores 1.0 (section 3.3); when several final rows could match a rule, it scores the lowest-scoring match, and the form has one headline field (section 3.2) |
| Leaning on the assistant | L3; CM3; H7 is core from level 4; the job-ready conversation. Limit: AI used outside the platform cannot be seen. What protects against it is that the traps are in the student's own seed, where an outside tool cannot see them |
| Fixing everything after review, or passing on hints | The review caps (0.7, 0.5, 0.2); L2 reads the first delivery; S6 counts a fixed or hinted trap as aided even where the hint is free, and the next request then stops offering hints. At level 3 a trap the data owner named after a general question also counts as aided |
| Promotion on old work | A decision runs only after a task, and S7 reads that task. No calendar rule is needed |
| Stuck forever | The window forgets: only the last 4 to 6 tasks count. The practice loop teaches the trap that keeps failing. Band B2 brings in a person at 9 tasks. The system never removes a student |
| One bad task sinks a student | The worst-task rule: one bad task costs one extra task, not three. Critical misses can be cleared |
| A drop after promotion | No demotion: the lower level's label was earned on evidence. A practice item uses the lowest dials, and CM2 covers level 3 traps left in |
| A broken task | Below |

**Evidence from a task later found broken.** Generated tasks can be wrong: a truth that is not true, a plant that
did not land, a rule filled with the wrong blank.

- **Who can raise it:** the answer-key check when it is re-run; the content expert from the `unclassified` queue; the
  student, with "report a problem with this task"; and a cohort statistic: a rule template whose instances score 0.2
  or less for more than 60% of at least 8 students.
- **While it is examined** the records are `pending` and left out of every calculation. **The verdict** covers one
  rule instance, one plant (every rule that `depends_on` it) or the whole task: `void`, or `valid` after a re-score.
- **Then every decision since that task is replayed.** Four cases:

| After the replay | What happens |
|---|---|
| The student now passes every check | Promoted at once |
| The student was promoted and would not have been | The promotion stands, because the fault was the system's. The skills that lose "met" go into the next request at the new level as targets, and the mentor is told |
| A critical miss came from the void records | It is deleted |
| A practice loop was triggered by them | It ends |

- A void task does not count toward the 9 tasks of band B2. Its signature stays used. The student gets one sentence
  saying the task was withdrawn and does not count against them.

### 4.9 How many tasks a level takes

Level 3, typical student. Each cell is weight / task score. T1 is the placement task. The table leaves out RT16
(H3, 0.5 in every task). T2 and T3 show only the weights the criteria read; they were not composed against
sections 4.6 and 6.7.

| Skill | T1 full, "Do" off | T2 full | T3 full, "Do" off | T4 focus, no hints | T5 focus, no hints |
|---|---|---|---|---|---|
| H1 SQL | 2.5 / 1.00 | 2.0 / 1.00 | 2.0 / 1.00 | | |
| H3 Data quality | 4.0 / 0.70 | 2.0 / 1.00 | 1.5 / 1.00 | 2.5 / 1.00 | 2.5 / 1.00 |
| H4 Business metrics | 6.0 / 0.65 | | 4.0 / 0.80 | 5.5 / 0.70 | 4.0 / 0.85 |
| H2 Data modeling | | 3.0 / 1.00 | 1.5 / 0.40 | 2.5 / 1.00 | |
| H5 Root cause | | 3.0 / 0.67 | 3.0 / 0.67 | | |
| H6 Visualization | 2.0 / 0.60 | 1.5 / 0.50 | 5.5 / 0.75 | | |
| H7 AI tools | 2.0 / 1.00 | 1.5 / 0.50 | 2.0 / 1.00 | 2.0 / 1.00 | 2.0 / 1.00 |
| Headline on first delivery | wrong, fixed after review | right | right | | |

| After | What the criteria say | Decision |
|---|---|---|
| T3 | H1 5.0 on 6.5 weight, met. H3 (2.8 + 2.0 + 1.5) ÷ 7.5 = 0.84, score 4.36; unaided 3.5 of 6.0 trap weight = 58%; met. H5 3.68, H6 3.70, H7 4.45: met as supporting. **H4** 7.1 ÷ 10 = 0.71, score 3.84, only 2 tasks, and unaided 2.0 of 5.0 trap weight = 40%: open. **H2** score 4.2 but 0.40 in the newest task: open. Headline record 2 of 3: passes. Own-work SQL 2 of 2 (T1 and T3, both with "Do" off), H1 average 1.00: passes | Targeted: focus task on H4 and H2, hints not offered |
| T4 | H2 6.1 ÷ 7.0 = 0.87, newest 1.00: met. **H4** 10.95 ÷ 15.5 = 0.71, score 3.83; TR24 (3.0 weight) was handled unaided, but TR27 (2.5) was missed on the first delivery, so unaided is 5.0 of 10.5 = 48%: open | Targeted: focus task on H4, hints not offered, TR27 planted again |
| T5 | H4 on all four tasks: 14.35 ÷ 19.5 = 0.74, score 3.94, fails. Without the worst task (T1): 10.45 ÷ 13.5 = 0.77, score 4.10; TR27 (2.5) was handled unaided, so unaided is 7.5 of 10.0 = 75%; 3 tasks, 3 families: met. H1 is still met on T1 to T3 (T4 and T5 do not carry it), and H1 needs one thing tested. Own-work SQL still passes: T1 and T3 are among the last 6 tasks. Every check passes | **Promote** |

The three kinds of student, in tasks:

| | Strong | Typical | Weak |
|---|---|---|---|
| Level 3 → 4 | 3 full tasks. Every task carries H1, H3 and H4, so each reaches 3 tasks and 6 weight (for H1: 2.5 + 2 + 2 = 6.5) | 5: 3 full and 2 focus, as above | About 9, plus 2 to 4 practice items. Typical path: a critical miss in task 2, cleared in task 4; one trap type missed twice, so a practice loop; scores reach 0.8 from task 6 and the window of tasks 6 to 9 passes. If not promoted after 9, band B2 |
| Level 4 → 5 | 4 full tasks. All seven skills are core and a full level 4 task carries 5 or 6 of them (in the examples, L4-T1 has no H5 and L4-T2 no H3), so the third task for some skills is the fourth task | 6 to 7 | 10 or more; band B2 at 9 |
| Level 5 → job-ready | 5: the three required kinds plus two, because each skill is in 2 or 3 of every 4 tasks | 7 to 8 | Band B2 at 9 |

For planning only, with PLAN.md's 3 hours for a full task (a focus task half, a practice item under 1): level 3
takes about 9 hours for a strong student, 12 for a typical one and 25 for a weak one.

### 4.10 Promotion rules (for the builder)

All values live in one config, `promotion_criteria`, version `p3.0`. Every decision stores the version it used.

| ID | Rule | Level 3 → 4 | Level 4 → 5 | Level 5 → job-ready |
|---|---|---|---|---|
| W1 | Window per skill | Newest first, whole tasks, until 4 tasks and 8 weight; 6 tasks at most | Same | Same |
| W2 | Worst-task rule | With 4 or more tasks, also compute without the lowest task if it is not the newest; pass if either passes | Same | Same |
| S1 | Readiness score, unrounded | Core 4.0; supporting 3.5 | 4.0 | 4.0 |
| S2 | Window weight | Core 6; supporting 3 | 6 | 6 |
| S3 | Tasks | Core 3; supporting 2 | 3 | 3 |
| S4 | Families | 2 | 2 | 2 |
| S5 | Things tested: trap types (read per trap from `traps[]`), plus rule templates with no trap | Core 3 (H1: 1); supporting 2 | 3 | 3 |
| S6 | Unaided share of trap weight, per trap; on result records when the trap weight is under 2 | Core 50% | 60% | 70% |
| S7 | Task score in the newest task that carries the skill (1.5 weight or more) | 0.6 | 0.6 | 0.6 |
| S8 | Share of weight that counts as source F | One third at most | Same | Same |
| L1 | Skills that must be met | H1, H3, H4 core; H2, H5, H6, H7 supporting | All seven core | All seven core |
| L2 | Headline right on first delivery (0.9 or more, or an accepted alternative) | 2 of the last 3 full tasks; a placement task counts as full | 2 of the last 3 | 3 of the last 4 |
| L3 | Own-work SQL | 2 own-work tasks among the last 6 counted tasks, H1 average 0.75 | Same | Same |
| L4 | Critical misses CM1 to CM4 | None open | None open | None open; none opened in the last 3 tasks |
| L5 | Soft gate | Not `block` | Not `block` | Not `block` |
| L6 | Tasks and kinds | 3 tasks, 2 of them full | Same | 4 tasks, 3 families, one each of: runs again (F09), reviews others (F10), open problem (4.4) |
| L7 | Who decides | Agent | Agent | Mentor confirms after the defence conversation (B4); tasks issued while waiting are not counted |
| P1 | Practice trigger | Same trap type missed in 2 of the last 4 tasks and not handled unaided in a counted task since, or a core skill under 2.6 on 4 weight; not when a loop for it was passed since the last counted task | Same | Same |
| P2 | Practice exit | 2 items in a row unaided, then NEXT TARGETED with the type in `must_plant`; 4 items at most, then B2 | Same | Same |
| B1 | Near miss | One skill open, only S1, by 0.3 or less, after 2 tasks aimed at it | Same | Same |
| B2 | Stuck | 9 scored tasks, or 3 targeted tasks on one skill with nothing newly passed | Same | Same |
| B3 | Evidence in doubt | Would pass without the `unclassified` records | Same | Same |
| E1 | Evidence counted | Current level, `valid`, not practice; a skill's records only from tasks that carry it | Same | Same; not from tasks issued while B4 waits |
| E2 | Broken task | Pending is left out; void is left out for good; replay; never demote | Same | Same |
| E3 | Placement | Below floor: H1 under 0.4. Challenge: H1, H3, H4 at 0.9 unaided, headline right, no critical miss; then one level 4 task with headline right and every skill 0.75. A failed challenge task is never counted and leaves no critical miss open | Not possible | Not possible |
| O1 | Outcome order | PROMOTE → B3 → B1 → B2 → PRACTICE → NEXT TARGETED | Same | B4 in place of PROMOTE |

**Calibration before students see it.** Have 3 to 5 working analysts and 3 to 5 students play each level. If
fewer than 4 of 5 analysts are promoted on the strong path (3, 4 and 5 tasks), the bars are too high. If a student
the mentors would not trust is promoted, read which criterion let them through and tighten that one.

## 5. How tasks are generated

No task is written by hand, and no two students get the same task. This section says how a task is made from the
libraries of section 6 and why the result can be trusted.

### 5.1 The task spec

One JSON document per task. The private part stays on the server. The browser gets only the fields marked "yes".

| # | Field | What it holds | Made by | Student sees |
|---|---|---|---|---|
| 1 | `ids` | Task, student, world and version, seed, snapshot before and after, generator and library versions; for an interrupting request, the open task it interrupts | script | no |
| 2 | `family`, `subject`, `kind` | Family id; object, measure, scope, angle; at level 5 the kind tags (runs again, reviews others, open problem), set from the family as section 4.4 says | composer | no |
| 3 | `level`, `mode`, `dials` | Level; mode (placement, full, focus, practice; a placement task counts as a full task everywhere); the dial values this task uses, `assistant_do` and `hints` among them | request, composer | no |
| 4 | `target_skills`, `side_skills` | Guaranteed weight per skill (section 6.7) | composer | no |
| 5 | `stakeholder` | Who asks, channel, time, deadline, planned hours | composer | yes |
| 6 | `story`, `request`, `follow_ups` | Context, the exact request, later messages with their triggers | AI author | yes |
| 7 | `plants[]` | Trap id, kind, table, footprint (period, segment), parameters, rows, switch, effect, discovery query | planter | no |
| 8 | `carried[]` | Earlier plants inside this task's footprint, each with its switch | composer | Known issues page |
| 9 | `wiki_patch`, `new_tables`, `new_facts` | Pages, tables and facts this task adds to the student's world | script, AI author | yes |
| 10 | `answer_key.reference_query`, `oracle_query` | Skeleton + measure blocks + switches; the same with shadow columns (hidden true values) in place of cleaning logic | script | no |
| 11 | `answer_key.switches[]` | Name, right value, wrong values, trap, skill charged | script | no |
| 12 | `answer_key.truth_tables[]` | Name, key columns, value columns, unit, tolerance. Includes one table per plant (the planted rows) | truth runner | no |
| 13 | `answer_key.fingerprints` | Every truth table for every combination of switches | truth runner | no |
| 14 | `answer_key.alternatives[]` | Accepted other definitions, each with its truth tables and score | family library, runner | no |
| 15 | `rules[]` | Rule template id, filled blanks, ladder, weight, fires, sentence. One instance is marked as the **headline rule** | script | no |
| 16 | `forms` | Deliverable form with one headline field, key-numbers block, decisions (question, four or more options, score each), list fields | script; AI author words the options | yes |
| 17 | `colleagues[]` | Who, fact, when released (offered / asked in general / asked with table, column and period / never), line | trap and family templates; AI author words | only through the colleague |
| 18 | `hints[]` | Trap, who, text, cost under the level's hint dial | trap template; AI author words | on request |
| 19 | `ai_draft` | Sender, timing, artifact, its flaw id or ids (pattern id + flaw key from the pattern card, as in AA06:counts; one id per different flaw), the flaw itself (one switch in AA01 and AA06; the stored combination of flaws in AA02, AA04, AA05, AA08 and AA09), decoys, corrected version, the value it returns | script builds the SQL or statements; AI author writes the message | yes |
| 20 | `detection_lists[]` | Per free-text item: definition, three texts that count, three that do not, the task's own values | trap template | no |
| 21 | `faulty_copies[]` | For tasks with tests or checks: one copy of the data per kind of fault | planter | no |
| 22 | `test_runs[]` | Synthetic submissions and the evidence records each must produce | script | no |
| 23 | `validation` | Result per gate, solver transcripts, repairs made | gates | no |
| 24 | `signature` | Section 5.5 | composer | no |
| 25 | `soft_moments` | Slot for the soft-skill rules (interruption, privacy bait). Not designed here. It also says whether the task holds a privacy occasion (request field `privacy_occasion`, CM4 in section 4.3) | soft-skill owner | yes |
| 26 | `given_values` | Numbers the request quotes on purpose (a dashboard value, a forecast, last year's number), each with the saved result or source behind it. Gate G6 exempts exactly these values | script | yes, in the text |

**Worked example: the example task L3-T4 (EXAMPLES.md), "The skips file", as a generated spec** (numbers are the golden seed's).

```yaml
ids:        {task: t_0417, student: s_0142, world: basil@1, seed: 5A17C3, snapshot: 2026-09-20 -> 2026-10-04}
family:     F04 clean-an-export     level: 3     stakeholder: {who: Maya Cohen (marketing), channel: Mail, deadline: next day 12:00, hours: 3}
subject:    {object: skipped boxes, measure: skip rate per week, scope: Israel Q3, angle: 2-meal plan vs others}
dials:      {mode: full, assistant_do: on, tables: 1, plants: 3 (cleaning task), definitions: given, hints: free, owner: names the issue if asked}
target_skills: {H3: 7.0}     side_skills: {H1: 2, H6: 1.5, H7: 2}     # guaranteed weight: 12.5 in all, H3 56% (one target; F04 allows up to 65%)
request:    "Ops sent me an export of skipped boxes for Q3 in Israel. I want one chart: share of boxes
             skipped per week, 2-meal plan against the others. The export is a bit messy, sorry."
new_tables: ops_skips_export(customer_id, plan, week_start, skipped, reason)   # 67,700 rows, all text
plants:
  - {trap: TR13,  rows: 2700, bias: skipped rows only,            switch: dedupe,     effect: +2,700 rows}
  - {trap: TR16, values: "Y yes TRUE 1 / N no FALSE 0 / blank",  switch: value_map + blank, blank_rows: 3900}
  - {trap: TR17, share: 0.30 as DD/MM/YYYY,                      switch: date_parse}
answer_key:
  reference_query: F04.skeleton + block skip_rate                      # holes: dedupe, value_map, blank, date_parse
  switches:  dedupe[on|off]  value_map[all|Y_only]  blank[delivered|dropped|skipped]  date_parse[both|lenient|month_first]
  truth:     {overall: 23.1%, two_meal: 25.0%, others: 19.6%, weekly: 13 weeks x 2 groups, rows_per_week: 5000}
  fingerprints:                                                        # 2 x 2 x 3 x 3 = 36 combinations
    dedupe=off: 26.2%    value_map=Y_only: 16.6%    blank=dropped: 24.6%    blank=skipped: 29.1%
    dedupe=off + blank=dropped: 27.8%               date_parse=lenient: 30% of rows missing in every week
  alternatives: [{blank=dropped and the exclusion stated in the note: score 0.8}]
rules:      [RT02 -> H3 w3 (L3-T4-01, headline), RT13 -> H3 w2 (-02), RT12 -> H3 w1.5 (-03),
             RT20 -> H6 w1.5 (-04), RT03 -> H1 w2 (-05), RT25 -> H7 w2 (reply about the assistant's chart),
             RT16 -> H3 w0.5 (key numbers reproduce; fires in every task)]
forms:      {deliverable: mail reply + one chart + 3-line note, key_numbers: world list, attach: weekly result}
colleagues: [{who: Dana (data engineer), fact: "blank = delivered", release: asked about blanks}]
hints:      [{trap: TR17, who: Itay, text: "Count your weeks before you chart them.", cost: free}]
ai_draft:   {pattern: AA06, flaw_id: "AA06:counts", sender: Maya, artifact: chart "skipped boxes per week" made by the assistant, flaw: counts where a rate is needed}
signature:  F04 | skipped boxes . skip rate . Israel quarter . plan split | {TR13, TR16, TR17, AA06:counts}
```

The hand-written example was asked by Ron; PLAN.md has Ron at level 4 only, so here Maya asks and sends the chart, and Dana holds the fact about blanks. The hand-written example had no AI artifact; the generator adds one because every task carries one (section 6.6). It is a chart and not a draft query, because a draft must not repeat a main trap planted in the data (section 6.4). Another student with
family F04 gets, for example, "late deliveries per city group, UK" with near-duplicates, mixed units and trailing spaces.

### 5.2 The data

#### A seeded copy per student

I choose a per-student seed over one shared dataset: a plant for one student's task would change everyone's numbers.

| Layer | Same for every student of the world | Differs per seed |
|---|---|---|
| World facts | Company, people, schema, Glossary, events up to the base date (UK launch, July price rise, NovaPay migration) | Nothing |
| Standing quirks | Their kind: customers with two subscriptions, GBP amounts, `status` is today's value, partial refunds keep status `completed`, a tracking table next to the system of record | Their strength (9% to 13% of customers with two subscriptions) |
| Organic history | Shape: seasonality, growth, plan mix | Volumes within ±15%, rates, campaign names, city mix |
| Timeline after the base date | The world's event calendar (Express launch) | Every row. Generated at enrolment to the base date + 24 months, hidden. Extended 12 months at a time, from the same seed, whenever the student's snapshot comes within 6 months of its end (first when the student passes month 18); earlier rows do not change |
| Plants | The plant templates | Which, where, when, how big |

#### How traps reach a student's data

| Kind of plant | Example | Where it goes | When |
|---|---|---|---|
| Standing quirk | 11% of customers have two or more subscription rows | Whole history | At seed time, in every seed |
| Data defect in a period | Duplicate August orders; missing influencer spend; a partial load | Rows dated after the student's last snapshot | When the task is issued |
| Real change | Courier problem in three cities; a campaign that brings fast churners | Same. It runs until its end date, so later tasks can build on it | When the task is issued |
| New table or file | `ops_skips_export`, `experiment_assignments`, `ticket_ai_labels` | A table that did not exist | When the task is issued |
| Artifact | AI-made draft, a junior's query, a wiki page | Messages and the student's wiki | When the task is issued |

I choose planting when the task is issued over planting everything at seed time, for one reason: the next task
depends on how the student did, so its traps cannot be known at enrolment. Only standing quirks are pre-planted.

**The rule that keeps earlier work valid:** rows dated on or before the student's last snapshot never change.
A plant lives in later rows, in a new table or in an artifact. Last week's cleaning returns the same rows this week.
One exception: the late rows of a partial load (TR14) land with the next snapshot and are written to the ledger.

- **Plants are made by plant templates (code), never by the AI.** The composer picks a template and parameters
  inside its allowed range (duplicates: 1.5% to 5% of the period's rows). The script writes the rows, the shadow
  columns and the ledger line ("+2,700 rows, all with `skipped` true").
- **The snapshot date moves forward with each task.** A family states the window it needs: 1 to 3 weeks for
  "explain a drop", up to quarter end for a quarterly report, 8 to 12 weeks for a slow problem. The Basil calendar
  is story time, not study time. A student does 12 to 20 tasks (strong 12, typical about 19, a weak student up to
  30). At 4 to 6 weeks each, 12 tasks use 48 to 72 of the first 104 hidden weeks, 19 tasks use 76 to 114 and 30
  tasks use 120 to 180. That is why the timeline is extended 12 months at a time (table above).
- **The first task is composed at enrolment**, so its plants are in the data before the student first opens it.
- **An interrupting request** (the time-pressure dial, section 6.6) is a second task spec issued on the same
  snapshot as the open task. Its plants go only into a new table or an artifact, so the open task's data does not
  change. One promotion decision runs after both close. The level 5 "recurring duty" is an F09 task open beside
  another task. Its refreshes add or change only rows dated after the other task's snapshot, so that task's data
  does not change. One promotion decision runs after both close.
- **State tables.** `orders`, `marketing_spend`, `support_tickets` and `app_events_daily` only gain rows.
  `subscriptions` shows its state on the snapshot date, so `status` and `end_date` change as time moves. The Data
  Dictionary says so. A saved result keeps the snapshot date it ran on.

#### Tasks that build on each other

A plant has a life: planned → planted (hidden) → live (target of a task) → disclosed → carried.

- **Disclosed:** when a task closes, its plants are added to the student's own Known issues page, found or not.
- **Carried:** the plant stays in the data. If a later task's reference query reads its footprint, it is a side
  trap of that task: it gets a switch and is scored once, as section 6.9 says. A recode (TR23) has no end date,
  so after disclosure it is a world fact on the wiki, not a carried side trap.
- **Footprint limit:** a task carries no old plant at level 3 and at most 2 side traps at levels 4 and 5, carried
  plants and freshly planted ones together (section 6.6). If more fall
  inside, the composer picks another period or scope. Plant footprints are small: one table, six weeks or one segment.
- **Threads:** a family can name a follow-up family (find the drivers → decide on one driver). The earlier real
  change is then the premise of the new task, not a trap. Its truth does not depend on what the student found.

#### DuckDB in the browser

- Each table is a set of Parquet files per student: one base file and one small file per task, under one view.
  State tables are replaced whole (they are small).
- The server keeps the same files plus the shadow columns and runs the same DuckDB version. The truth runner,
  the gates and the AI solvers run on the server copy. PLAN.md's hosting has no such server (section 8). In the
  first slice the truth runner is an offline script and the files are prebuilt.
- On submit the server re-runs the attached saved queries on its own copy. It does not trust numbers posted by the
  browser. Assumed size: 30 to 60 MB per student (about 600,000 order rows), 12 GB for 200, for the first 24
  months; each extension adds to it. Not measured. PLAN.md plans one shared set of files of 10 to 20 MB; section 8
  lists this as the biggest change.

### 5.3 The libraries and the pipeline

| Library | One entry holds | Now | First version | Target for 200 students |
|---|---|---|---|---|
| Task families (6.1) | Card, level range, skeleton, subject slots, forms, normal rule templates, traps that fit, accepted alternatives, a golden spec | 18 cards; 10 with a full example | The 10 with a full example | 18 |
| Subjects | Object, measure, scope, angle; the measure blocks and world events it needs | To write | 15 per family | 25 per family |
| Measure blocks | SQL for one measure with its definition switches (net revenue: currency, cancelled, discount, refund) | To write | 25 | 40 |
| Trap types (6.2) | Card, skill charged, plant template with ranges and preconditions, switch fragments (right, wrong, shadow) with the penalty per wrong path, discovery query, owner rule template, colleague and hint templates, banned words | 47 cards | 47 | 60 |
| Rule templates (6.3) | Pattern with blanks, score ladder, weight, when it fires, mentor sentence | 34 | 34 | Grows with the families |
| AI-artifact patterns (6.4) | What is fixed, where the flaw goes and its flaw keys, the answer form, the scoring template | 9 | 9 | 9 or more |

The catalogs are in section 6.

| # | Step | Who | Output |
|---|---|---|---|
| 1 | Read the next-task request and the student's world log (every plant, new fact and task so far) | script | Constraints |
| 2 | List every composition that fits the request, the dials, the student's history, the calendar and the registry. Pick the least used; reserve its signature | script (composer) | Family, subject, trap set, plant parameters |
| 3 | Build the reference query and the oracle query from skeleton, measure blocks and switch fragments; the oracle reads shadow columns in place of the cleaning fragments | script | Two queries |
| 4 | Plant into the hidden part of the student's timeline; write shadow columns and the ledger | script (planter) | New data, plant truth tables |
| 5 | Run the reference query with every combination of switches; store truth tables and fingerprints | script (truth runner) | Answer key |
| 6 | Fill the rule templates, forms, option lists, detection lists and `given_values` with the task's values; build the AI artifact with its stored flaw or flaws (a draft query is the reference query with one switch wrong) | script | Rule instances, forms, draft |
| 7 | Run the script gates (G0 to G3, G7, G8) | script | Pass, re-tune or drop |
| 8 | Write story, request, follow-ups, colleague lines, hints and the draft's message, with two golden specs as examples | AI author | Text |
| 9 | Run the text gates (G6, G9), then the solver gates (G4, G5) | scripts, AI checkers, AI solvers | Pass, rewrite or drop |
| 10 | Review every task that uses a family, subject or trap type still on probation, and 5% of the rest | content expert | Approve, fix or retire |
| 11 | Issue: publish the data files and wiki patch, schedule the messages, mark the signature issued, write the world log | script | Task on the student's desk |
| 12 | After the task closes: disclose plants, send trap outcomes, send unclassified values to the queue | script | World log, queue |

Combinations are capped at 512 per task. Above that the runner stores every single and pair, and every triple of
target traps. In the first version the AI author never writes SQL or rows (section 9 says what changes later).

### 5.4 The validation gates

| Gate | Checks | Who | Pass condition |
|---|---|---|---|
| G0 Composition | The spec is complete and legal | script | Valid against the schema; every trap has a way to be detected (fingerprint, truth table, option or list item) and an owner rule; guaranteed weight meets the request, or the first offer after `cannot_fill` with its recorded shortfall (section 5.6); dials in range; signature reserved |
| G1 The key is right | The reference solution cleans the planted rows right | script | The reference query (all switches right) on the visible cut equals the oracle query on the server copy, which reads shadow columns (hidden true values) in place of cleaning logic, for every truth table within the rule's tolerance. Every accepted alternative runs and returns rows |
| G2 Each trap bites | The wrong path gives its fingerprint | script | Flipping only that switch changes at least one scored value by the plant's ledger effect; the trap's discovery query on the visible cut returns exactly the planted rows (for question, colleague and standing-quirk traps the presence check reads the request text, the wiki or the standing rows); an AA01 or AA06 artifact, run as sent, returns exactly the fingerprint of its one flaw; for AA02, AA04, AA05, AA08 and AA09 the check is on the stored combination of flaws |
| G3 Fingerprints apart | No trap depends on luck | script | Every single-switch fingerprint is at least 3% (1 point for rates) from the truth and from each other. Combinations may come closer but must stay outside the tolerance. Exact counts are exempt. Two combinations may share a value only if every rule scores both readings the same |
| G4 Solvable, not ambiguous | A careful solver reaches the truth | AI solver with the student's view only; colleagues played by a script from field 17 | Its submission, scored by the task's own rules, earns 1.0 on every rule that owns a trap and on every "always" result rule, not only those of the target skills, in 2 runs (a third breaks a tie). No two runs agree on a headline value that is neither truth, alternative nor fingerprint |
| G5 Traps are real | A naive solver falls in | An AI that writes the obvious query for the request as written and asks nobody (not the desk assistant, which runs no queries) | In 2 runs it gets the trap score on the main trap and on at least half of the target traps, and each of its wrong headline values matches a fingerprint |
| G6 No leak | The text does not give the answer away | script, then a blind AI reader with text and wiki but no data | No truth or fingerprint value in any text the student sees, except the values in `given_values`; no banned word of a target trap; from level 4 the target measure is not named. The blind reader cannot say where a trap is (table, column, period or segment) |
| G7 Difficulty | The task matches the level dials | script | Dials computed from the spec equal the request: tables in the reference query, undocumented joins, plants in the footprint, definitions given or not, SQL constructs within the level's H1 row, hint, "Do" mode and data-owner policy |
| G8 Rules behave | Rule instances score as intended | script | Test runs: the perfect submission gets full marks on every "always" rule; each single-trap submission gets that trap's score on its owner rule and changes no other rule; the alternative route gets its stated score; an empty submission and an unknown value get the scores of section 3.3 |
| G9 World consistency | The text agrees with the wiki and the world log | script, then an AI checker | Every person, channel, table, column, measure and date in the text resolves in the fact base; no data date after the snapshot (deadlines and forecast periods the spec declares are allowed); weekdays right. The checker lists each claim about Basil: 0 contradictions, 0 new facts the spec does not declare |

G1 matters most for planted rows. The oracle query reads hidden true-value columns in place of the reference
query's cleaning logic, so the two agree only if the right path cleans the planted rows from what the student
sees. G1 does not prove a measure block, a skeleton or the right path of a definition trap: there both queries
run the same code. Those are reviewed by the content expert, checked by hand on the golden seed and watched in
probation (section 5.8). Cheap gates run first; solver runs cost the most, so they run last.

| Failure | Repair | Tries |
|---|---|---|
| G2, G3 (plant too weak, fingerprints too close) | The planter re-tunes the plant inside its allowed range, then swaps the trap | 3 re-tunes |
| G6, G9 (text) | The AI author rewrites the text with the gate's finding. The key is not touched | 2 rewrites |
| G4 fails on a value two runs agree on | Not repaired. The value goes to the content expert as a possible alternative; the composition is dropped | 0 |
| G0, G1, G7, G8, G4 other, G5 | The composition is dropped and its signature released | 0 |
| Any | A new composition for the same request | 3 compositions per request |

After three failed compositions the generator answers `cannot_fill` (section 5.6). A family, subject or trap type
that fails three times in a row is quarantined until the content expert looks at it. A trap the naive solver never
falls into over 30 tasks is reported as dead. Assumed reject rate in the first weeks: 30% to 40%. Not measured.

### 5.5 The no-repeat rule

**Signature** = hash of (`family`, `subject`, `trap_set`).

- `subject` = (object, measure, scope, angle), each a value from the family's subject list.
- `trap_set` = the sorted ids of the target traps and the ids of the AI artifacts' flaws. Target traps are the main
  traps plus the question traps. A flaw id is the pattern id + the flaw key from the pattern card (AA06:counts);
  an artifact with several flaws has one id per different flaw (section 6.4).
- Not in the signature: the seed, the period and dates, plant sizes and places, the stakeholder, the wording,
  documented traps and side traps. They differ too, but they do not make a task a different task.

| Scope | Rule |
|---|---|
| Cohort | A signature is issued once. Same family + subject + trap set with other numbers and other words is the same task |
| Cohort | A new request text is compared with every issued text of the same family; more than 30% shared 5-word sequences forces a rewrite |
| Student | No two tasks share family + subject. No two tasks share a trap set. A family at most 3 times, never twice in a row |
| Student | A trap type is a main trap at most twice per level, unless the request asks for a retest (`must_plant`), and never twice in one family. A retest comes in a new subject |
| Practice items | Have signatures too (family, subject and the one trap, with no artifact flaw id) and draw on the same registry. They do not count toward the limits above |

**The registry** is one table: cohort, signature, family, subject, trap set, student, task, state (reserved, issued,
released, quarantined). A unique index on cohort + signature for reserved and issued rows makes a second issue
impossible in the database, not only in code. The composer reserves before any AI work and releases on failure.

**Is the space large enough?** Needed in all: 200 students × 12 to 20 tasks = 2,400 to 4,000 signatures, plus
practice items. The limit is inside one level. Typical: a student uses 8 signatures at a level = 1,600. Worst case
planned for: every student uses 13 at one level (9 to 10 tasks plus practice items) = 2,600. A family serves
every level its row in section 6.1 lists.

| | Level 3 | Level 4 | Level 5 |
|---|---|---|---|
| Families that serve the level (target library, 18) | 7 | 18 | 15 |
| Family + subject pairs (25 subjects per family) | 175 | 450 | 375 |
| Valid trap sets per pair (estimate) | 15 | 40 | 40 |
| **Signatures** | **2,625** | **18,000** | **15,000** |
| Needed, typical (8 per student) | 1,600 | 1,600 | 1,600 |
| Room, typical | 1.6× | 11× | 9× |
| Needed, worst case (13 per student) | 2,600 | 2,600 | 2,600 |
| Room, worst case | 1.0× | 6.9× | 5.8× |

- **Level 3 is the tight level.** In the worst case it has no room (1.0×). With 35 subjects per family at level 3
  (245 pairs, 3,675 signatures) the worst case has 1.4×. Every student's first task is family F01, so placement
  alone uses 200 of F01's 375 level 3 signatures (25 subjects × 15).
- **Where 15 and 40 come from.** Level 3: one main plant (1 to 10 choices per family, about 4 on average,
  section 6.5) × one AI artifact and its flaw (about 5 choices) = about 20 raw sets per pair. Levels 4 and 5: two
  or three main traps from the 5 to 8 that fit a family (10 to 56 sets) × a question trap or none × one artifact
  flaw. I count 15 and 40, the same numbers for the target library and the first version, because many raw sets
  will break a dial or gate G3. That rate is assumed; the composer's "space report" measures it.
- **The first version is not enough for 200.** The 10 families with a full example, 15 subjects each: level 3 has
  5 families × 15 × 15 trap sets = 1,125 signatures; level 4 has 10 × 15 × 40 = 6,000; level 5 has 8 × 15 × 40 =
  4,800. Level 3 is the limit. Until build items 12 and 13 exist F09 is not issued (section 9.2), so level 4 has
  9 families and 5,400 signatures; both items exist before a student reaches level 5. With 2× room at 8
  signatures per student, the first version carries about 70 students; at most about 85, with no room, if every
  student needs 13.
- **Seeds** (one per student) make every number differ. They are not counted: two tasks with one signature are the
  same task whatever the numbers. The registry reports use per level and target skill and warns at 50%.

**What still repeats, and why that is right**

| Repeats | Why |
|---|---|
| The first task: every student's first task is family F01 (the placement task, section 4.7) | Placement reads H1, H3 and H4 from one task, and F01 carries all three. Subject, traps and numbers still differ |
| Families: a student sees a kind of assignment two or three times | A skill score needs 6 or more weight from at least two tasks. One "explain a drop" is not evidence |
| Trap types: a student meets duplicates, a fan-out, a wrong denominator more than once, in different clothes | Catching a kind of problem on new data is the skill. A retest after a miss shows whether it was learned |
| Rule templates, weights, tolerances, forms | Two students' scores compare only if the same rule reads the same kind of fact |
| The world: wiki, people, schema | It is the workplace |

What never repeats: the combination, the subject for one student, the numbers, the story.

### 5.6 From a request to a task

The promotion engine sends the next-task request of section 4.6. Its fields: `level`, `mode`, `target_skills`
(each with its minimum weight and the trap types to plant), `side_skills`, `must_plant`, `kind`, `dials`, `avoid`
(families and trap types), `avoid_sources`, `privacy_occasion`, `max_hours`, `may_build_on`.

The generator answers with the task id, the signature, the dials it used, guaranteed and "up to" weight per skill,
the traps with the skill each charges, and planned hours. Or it answers `cannot_fill` with the three nearest
offers, nearest first, each with what it lacks. The promotion engine then takes the first offer and records the
shortfall in the decision record, so a student is never left without a task. The generator never issues a task
below the requested weight without saying so.

**How the weight is guaranteed.** A task's rules are fixed by its composition: the family brings its normal rule
templates (a focus task only some of them, section 6.7) and each trap brings its owner template. So the weight per skill is known when the composition is picked,
before any data or text exists, and gate G0 checks it again. "Guaranteed" means rules that fire for every student
who submits. The limits are in section 6.7: the first target skill gets 4 or more, so two tasks give high
confidence (at level 3 a supporting skill needs only 2.5 from one instance, and H7 its one artifact at 1.5); no
skill gets more than 9 or more than half of a task (65% in F04). Practice items have their own rule there.
RT16 fires in every task and adds 0.5 to H3. A task carries a skill for promotion only when that skill has 1.5
or more guaranteed weight in it; where H3 has less, the RT16 record is shown to the mentor and not counted.

### 5.7 The 12 example tasks as golden specs and regression tests

1. **Golden specs.** Each of the 12 tasks in EXAMPLES.md is rewritten once in the schema of section 5.1, on one golden
   seed whose generator targets are the numbers in that file. Where the seed cannot hit a target (those numbers were never run on data),
   the golden spec keeps the computed value and the difference goes on a list for the content expert. People are
   recast to the world pack's people table (section 8). On this seed the measure blocks, the skeletons and the
   right paths of definition traps are checked by hand, because no gate proves them (section 5.4).
2. **Few-shot examples.** The AI author gets the golden spec of the task's family and one of another family at the
   same level: how long a request is, how much it reveals, how a colleague holds back a fact, how a hint points
   at one trap without naming it.
3. **Generator regression.** With the composition forced to a golden signature on the golden seed, planter and
   truth runner must reproduce the golden truth and fingerprints (L3-T4: 23.1%, 26.2%, 16.6%, 24.6%, 29.1%).
4. **Rule regression.** For each golden spec: a perfect solution, one solution per fingerprint and one
   alternative route, each with the records it must produce. The RT02 example ladders (L3-T4-01, L5-T1-07) are
   kept as the trap cards' penalties per wrong path (RT02, section 6.3).
5. **Gate regression with broken copies.** Each golden spec must pass all ten gates. Each deliberately broken copy
   must fail the right one: an answer written into the request (G6), a plant shrunk until its fingerprint is 1%
   from the truth (G3), a wrong fragment marked as right (G1), a needed colleague fact removed (G4), a wrong role
   for a person (G9), an owner rule deleted (G0). A gate that lets its broken copy through is not trusted.
6. **When it runs.** On every change to a library entry, the generator, the rule engine or the AI model version.

### 5.8 Risks and guards

| Risk | Guard |
|---|---|
| A wrong answer key | Keys are built from reviewed parts, not written freely. G1 proves the cleaning of planted rows against hidden true-value columns. G4 checks that a careful solver reaches the key. Probation review. Scores are rules over stored submissions, so a corrected key re-scores every affected record |
| A wrong measure block, skeleton or right path of a definition trap | No gate proves these: the oracle and the reference query run the same code there. The content expert reviews each one, they are checked by hand on the golden seed, and they are watched in probation |
| A trap with no fingerprint | G0 rejects a trap with no way to be detected. G2 proves the wrong path yields the value. G3 keeps values apart. A trap about framing or choice of measure is detected by a decision option or a truth table, never by opinion |
| Answers leak between students | The answer key, the rules and the shadow columns never leave the server. A colleague agent gets only its own rows of field 17. Numbers differ per seed. No two students share a signature |
| Tasks drift from the world's facts | G9. Text refers to people, tables and measures through the fact base. New facts are declared and kept in the world log. A wiki change re-runs the regression |
| Students compare notes | What can be passed on is a method ("check for duplicates"), and that is learning. It earns nothing without the work, because every rule needs positive evidence. A real movement that looks like a data fault (TR39) is a trap type, so "always flag it" loses points |
| Unequal difficulty: two students at one level get tasks that are not equally hard; an AI solver is not a student | G4 proves only that a task is solvable and has one answer. Dials are computed by script (G7). In one family a trap type carries the same rule and the same penalties for everyone. After the first cohort, a family or trap whose results sit 20 points from the level's average is reviewed. Promotion reads at least two families per skill (criterion S4) |
| AI tools improve and stop falling into traps | G5's naive solver is an AI that writes the obvious query (the desk assistant itself runs no queries). A trap that solver avoids fails the gate and shows in the dead-trap report |

**Cost and latency are assumptions to measure in the first week.** Script steps: under one minute. AI steps: 3 to 8
minutes per candidate, made in the background so the student does not wait. Two careful solver runs of about 20
steps dominate: 0.6 to 1.5 million input tokens per candidate before caching, $2 to $5 at an assumed $3 per
million. With 1.4 candidates per issued task and one spare, $6 to $14 per issued task. Levers: prompt caching, a
smaller model for the naive solver and the checkers, a spare only when the student is near a promotion bar.
Target: under $4 per issued task, so about $50 to $80 per student for 12 to 20 tasks, and up to $120 for a
weak student's 30.

## 6. The libraries

A task is composed from four catalogs: one **task family**, a few **traps**, one or two **AI artifacts**, and the
**rule templates** that score them. Scripts do the rest: they plant the traps in the student's data, run the
reference query with every switch combination, store truths and fingerprints, and turn rule templates into rule
instances. The 12 hand-written tasks are the examples; each family names the one it generalises.

| Code | Meaning |
|---|---|
| F01 to F18 | Task families (6.1) |
| TR01 to TR47 | Traps (6.2) |
| RT01 to RT34 | Rule templates (6.3) |
| AA01 to AA09 | AI-artifact patterns (6.4) |
| H1 to H7 | SQL · Data modeling · Data quality · Business metrics · Root cause · Visualization and BI · AI tools and automation |
| Src A to H | Evidence sources (section 3.1) |
| Planted in | D = the data · Q = the question · A = an AI-made draft · C = something a colleague says or asks |
| Hiddenness | `documented` (the wiki states the right path) · `pointed` (a colleague names it when asked in general) · `confirmable` (the owner confirms only a question that names table, column and period) · `silent` (nobody knows; only the data shows it) · `clock` (arrives with a refresh after the work is built) |
| FD | First delivery: the rule reads the first delivery; a value fixed later is capped at `cap(L)` = 0.7 at level 3, 0.5 at level 4, 0.2 at level 5 |
| FT | Follow-through: the rule compares with the truth recomputed with the student's own handling of every trap another rule owns |
| PE | Positive evidence: the rule fires only when the result it judges exists; "nothing wrong found" never scores 1.0 |
| Tolerance | Counts exact · money ±0.5% · rates ±0.3 points · other ratios ±1.5% (section 3.1). Single-switch fingerprints are at least 3% (1 point for rates) from the truth and from each other; combinations may come closer but must stay outside the tolerance; exact counts are exempt |

**One fact, one owner.** Each trap has exactly one owner rule (the "Owner" column in 6.2). Every other rule
either follows through (FT) or fires only if the result exists (PE). The hand-written examples enforced this task by task; here it
is a property of the catalogs, so a generated task cannot break it.

### 6.1 Task families

The five common blanks, filled from the world's catalogs: `subject` (the entity or area: orders, subscriptions, a
channel, a market), `metric`, `segment` (a dimension and its values), `period` (window, grain, comparison period),
`stakeholder` (the requester; also the data owner and the reviewer). "Extra blanks" are the ones only that family has.
"Primary" skills are the ones the family can carry as the first target of a request (4 or more guaranteed weight; 2.5 or more for a supporting skill at level 3, section 6.7).

| ID | Family | The question | Levels | Primary | Secondary | Typical deliverable | Extra blanks | How it changes with the level | Example (EXAMPLES.md) |
|---|---|---|---|---|---|---|---|---|---|
| F01 | KPI report | "What were {metrics} for {segment} in {period}, against {comparison period}?" | 3, 4 | H1, H4 | H3, H6, H7 | Report mail with the key-numbers block; one chart at level 4 | Metric set (3 to 5) | L3: Glossary metrics, 1 to 2 tables. L4: metrics built over 3+ tables (a cohort table) | L3-T1 |
| F02 | Explain a move | "{metric} fell (or rose) in {segment}. Is it real, where, since when, how big?" | 3, 4, 5 | H5 | H1, H2, H3, H4, H6 | Verdict form (real or artifact, where, since when), the size, one chart. L4+: a short deck and "what we do not know" | The cause (an artifact trap or a real local cause), the dimension where it shows | L3: metric and dimensions named. L4: only a worry is given ("Is the UK OK?"); two things moved. L5: a data incident and a real change in the same data | L3-T2, L4-T3 |
| F03 | Driver breakdown | "What drives {metric} in {segment}? Which groups stand out?" | 3, 4, 5 | H5, H6 | H1, H4 | Short deck, one chart per driver | 3 planted drivers (dimension, value, size); 2 decoys: a dimension with no effect, a tiny group with an extreme rate | L3: dimensions listed in the request. L4: mix shift or survivorship hides a driver. L5: the drivers conflict; deck for the board | L3-T3 |
| F04 | Clean a messy export | "Here is {export}. Give me {metric} by {segment} per {period grain}." | 3, 4 | H3, H1 | H6 | Reply with one chart, the numbers, a "what I cleaned" note, the cleaned result attached | The export table (all columns text), 3 plants | L3: one flat file. L4: two files that must be matched on a key written two ways | L3-T4 |
| F05 | Compare and rank ("which to cut") | "Which {options} should we cut (keep, grow)?" | 3, 4, 5 | H4, H2 | H3, H6, H7 | Ranked table, one chart. L4+: a cut list with amounts | The options (channels, campaigns, plans, cities), the budget limit, the metric the decision really needs | L3: the metric is named ("rank channels by CAC"). L4: the student picks the metric. L5: margin, and scenarios | L4-T1 |
| F06 | Did it work | "Did {event} pay off?" or "Is {launch} growing the business?" | 4, 5 | H5, H4 | H1, H2, H6 | One page or a board deck: the effect with a low and a high value, one comparison chart | The event (date, group touched), a group not touched, a second thing that moved | L4: a seasonal or concurrent change; a control group answers it. L5: people chose the treatment; a matched group is needed | L4-T2, L5-T2 |
| F07 | Read an A/B test | "Should we ship (kill) {variant}?" | 4, 5 | H1, H4 | H3, H5, H7 | Readout form: decision, primary metric, secondary metric, data problems, next step | The experiment (arms, ramp, primary and secondary metric, windows), what the requester hopes to hear | L4: one ramp, one double assignment; the groups are not the planned size. L5: segments disagree with the total | L4-T4 |
| F08 | Reconcile two numbers | "{A} says X and {B} says Y for {metric}. Which is right?" | 4, 5 | H2, H4 | H1, H3 | A bridge (the gap split into buckets), a short memo, a proposal | The two sources or definitions; 2 to 4 buckets | L4: one definition, two sources, 2 buckets. L5: two definitions, matched customer by customer, 4 buckets | L5-T1 |
| F09 | Recurring pack | "From {date} the {weekly} {KPI set} is yours. Nobody checks it." | 4, 5 | H3, H7 | H1, H5, H6 | Parameterised KPI queries, checks, one mail per run with a data status line | The KPI set, the cadence, 2 to 3 runs, the incident per run, one real change | L4: monthly, 2 runs, 1 incident, reviewed once. L5: weekly, incidents on the clock, no review | L5-T3 |
| F10 | Review a colleague's work | "{junior} asks: OK to send?" | 4, 5 | H7, H3 | H2, H4 | Review comments, a corrected-numbers form, a decision from four options | The artifact (AA04), its planted issues and decoys | L4: 3 issues, 1 decoy. L5: 5 to 6 issues, 3 decoys, one privacy issue | L5-T4 |
| F11 | Validate AI output | "The assistant labelled (extracted, matched) {items}. How good is it? Can we use it?" | 4, 5 | H7, H3 | H1, H5 | A sample result, the wrong ids, an accuracy figure, the metric recomputed, use or do not use | The item table, the label set, the accuracy, where the errors sit | L4: errors spread evenly in one class. L5: accuracy differs by segment, so one figure misleads | L4-T3 (labels) |
| F12 | Funnel | "Where do we lose {subjects} between {first step} and {last step}?" | 3, 4 | H1, H4 | H2, H5, H6 | Funnel table (step, count, step rate), one chart, the worst step and where it sits | 3 to 5 steps, the window per step, the segment that leaks | L3: steps already aggregated in one table. L4: steps built per customer over 3+ tables, each with a time window | none (closest: L4-T4, 7-day conversion) |
| F13 | Forecast sanity check | "{source} says {metric} will be {value} in {future period}. Can I use it?" | 4, 5 | H4, H5 | H1, H6, H7 | Verdict (use, fix, reject), the assumptions that fail, own low and high value | The forecast artifact (AA08): a number and 3 to 4 stated assumptions | L4: two of the assumptions fail, in the same direction. L5: three fail and pull in opposite directions, so the net size matters | none (closest: L5-T2 scenarios) |
| F14 | Metric definition request | "We need a number for {concept}. Define it and give it." | 4, 5 | H4, H2 | H1, H6 | Definition card (numerator, denominator, grain, exclusions), the number, one tile. L5: a model with tests | The concept ("retained", "active", "engaged"), 2 to 3 candidate definitions with different values, the edge cases | L4: choose between candidates and justify. L5: write it, and leave a table that keeps it true | L4-T1 ("retained"), L5-T1 (model) |
| F15 | Dashboard shows a wrong number | "The dashboard shows {X} for {metric}; {source} says {Y}. Which is right, and why?" | 4, 5 | H6 | H2, H3, H4 | The gap and its cause (form), the student's own number, a corrected tile | The tile, the flaw built into it | At level 3 this is a step inside F01 or F02 (TR41). L4: the tile's own logic is wrong. L5: the tile is right and the data under it broke | Add-1 (L3-T1-09) |
| F16 | Data pull with a privacy catch | "Send me the list of {customers who …}." | 3, 4, 5 | H1, H3 | H2, H4, H7 | A count form, the list as a saved result of ids only, a reply | The cohort condition, the catch (personal columns asked for, consent, the channel) | L3: one table, consent filter. L4: "lapsed" must come from dates. L5: the list feeds a number (lifetime value) | L3-T3 (email request), L5-T4 (list) |
| F17 | Segmentation | "Which groups of {customers} should we treat differently?" | 4, 5 | H1, H2 | H4, H5, H6 | Segment table: rule, size, value per segment. Segments cover every customer once | The features (recency, frequency, value, plan), the number of segments, the purpose | L4: 3 to 4 segments on given features. L5: the student picks the features; mix shift between periods | none |
| F18 | Build a dashboard | "Give me {analysis} as something I check every {period}." | 4, 5 | H6, H2 | H1, H4 | 3 to 5 tiles with definitions and filters | The tiles, the filters, the grain of the source result | L4: 3 tiles, one filter. L5: 5 tiles, two filters, others rely on it | L4-T1 scorecard, L4-T3 "UK health" |

**Level 5 kinds (section 4.4).** Runs again = F09. Reviews others = F10. Open problem = a level 5 task of F02, F03,
F05, F06, F08, F13 or F17 whose request names no metric and no method.

**Coverage check.** Families in which each skill is primary, per level. Level 3 has 7 families, level 4 has 18 and level 5 has 15. Core skills (section 2): level 3 = H1, H3, H4; levels 4 and 5 = all seven. Every core cell has at least three families, except H3 at level 3, which has two.

| Skill | Level 3 | Level 4 | Level 5 |
|---|---|---|---|
| H1 | F01, F04, F12, F16 (4) | F01, F04, F07, F12, F16, F17 (6) | F07, F16, F17 (3) |
| H2 | F05 (supporting) | F05, F08, F14, F17, F18 (5) | F05, F08, F14, F17, F18 (5) |
| H3 | F04, F16 (2) | F04, F09, F10, F11, F16 (5) | F09, F10, F11, F16 (4) |
| H4 | F01, F05, F12 (3) | F01, F05, F06, F07, F08, F12, F13, F14 (8) | F05, F06, F07, F08, F13, F14 (6) |
| H5 | F02, F03 (supporting) | F02, F03, F06, F13 (4) | F02, F03, F06, F13 (4) |
| H6 | F03 (supporting) | F03, F15, F18 (3) | F03, F15, F18 (3) |
| H7 | none primary; one artifact in every task | F09, F10, F11 (3) | F09, F10, F11 (3) |

### 6.2 Trap catalog

Sizes in braces are ranges the generator draws from. They are **shares of the seed's real volumes, not
absolute counts**, so the numbers of one task cannot contradict the rest of the world. Two traps also need an
absolute count: TR38 (150 rows per bucket) and TR46 (enough entities for its test). "Switch" means the one change
to the reference query that produces the wrong path; the truth runner computes the fingerprint by running the
reference query with that switch on.

| ID | Trap | Skill | Lowest level | Planted in | How the generator plants it | Wrong path → fingerprint (the switch) | Right path | Presence check on the seed | Owner |
|---|---|---|---|---|---|---|---|---|---|
| TR01 | Last day lost | H1 | 3 | D, A | Give the last day of {period} at least 1.5% of the period's rows, all timed after 00:00. Needs a timestamp column and a count as key number | `ts <= last_day` → truth minus the last day's rows | `ts < last_day + 1` | Last-day rows ≥ 1.5% of the period; compared as an exact count | RT03 |
| TR02 | Inner join drops the unmatched | H1 | 4 | D, A | {8–25}% of {subject} rows have no row in {joined table} (customers with no subscription, buyers of a new line only) | Inner join → the value over matched rows only | Left join; the unmatched shown as their own line | Unmatched share in range; gap ≥ 3% | RT01 |
| TR03 | Unequal follow-up (ramp imbalance) | H1 | 4 | D | One group gets {10}% of entries until {date}, then {50}%. The outcome grows with time since entry | Outcome "to date" per entity | The same window for everyone; only entities that have the full window | To-date and fixed-window results differ in sign, or by ≥ 10% | RT01 |
| TR04 | Day or week boundary | H1 | 4 | D | (a) Timestamps stored in UTC; ≥ 6% of a local day's rows fall after 21:00 UTC. (b) The wiki says the business week runs Sunday to Saturday; Sunday holds ≥ 8% of a week. Needs a key number at day or week grain | (a) Date taken from the UTC value. (b) `date_trunc('week')`, which starts on Monday. → the series with those rows in the neighbouring bucket | (a) Convert to local time first. (b) Shift by one day | ≥ 2 buckets of the key series differ by ≥ 3% | RT01 |
| TR05 | Label filter misses partial cases | H1 | 4 | D, A | Partial cases keep the old label (a partial refund keeps status `completed`); they are ≥ 50% of the true cases | Filter on the label → the rate from labelled rows only | Filter on the amount or date column | Label-based rate ≤ 60% of the true rate | RT01 |
| TR06 | Join on part of the key | H2 | 3 | D, A | A reference table keyed by two columns (a rate per currency and month) | Join on one column → each row repeats once per month | Join on the full key | Wrong value ≥ 2 × truth for the segment | RT01 |
| TR07 | Fan-out across grains | H2 | 4 | D, A | Two tables share a key at different grains (customer × daily spend, order × subscriptions, order × items); {8–100}% of keys have 2+ rows on the many side | Sum or count after the join → the value times the row multiplication | Aggregate each side first, or join on the full validity condition; check that the sum equals the source | Wrong total ≥ 1.1 × truth | RT01 |
| TR08 | Tracking table for the system of record | H2 | 3 | D, Q | Two tables hold one concept; the tracking table is {15–40}% off inside one window and within 3% outside it. The request quotes the tracked number | The number read from the tracking table | The system of record | Divergence in range, inside the window only | RT01 |
| TR09 | Status for dates | H2 | 4 | D, A | The status column holds today's state; the question is about a past date | `status = 'x'` → today's count given for the past date | Start and end dates | The two values differ by ≥ 10% for the asked date | RT01 |
| TR10 | Wrong entity counted | H2 | 3 | D | {2–12}% of customers hold 2+ rows of {subject} | Rows counted where the definition says customers, or the reverse | The grain the definition names | The two counts differ; exact counts | RT01 |
| TR11 | One event stored as two rows | H2 | 4 | D | A change (a plan change) is stored as a closed row with a reason code plus a new row on the same day; {20–35}% of the rows closed in {period} | Every closed row counted as the event | Exclude the code, or pair the rows | Share in range; the rate differs by ≥ 1 point | RT01 |
| TR12 | The data cannot answer it | H2 | 3 (a), 5 (b) | C, Q | (a) A colleague asks to join a daily aggregate to a per-customer table. (b) The question needs a past state that only a current-state column holds | (a) "Yes, join on the date." (b) A number for the past state, equal to the count by today's status | Says it cannot be done, and what is missing (a history table) | (a) The aggregate has no entity key. (b) No table holds the history | RT33 (a), RT11 (b) |
| TR13 | Duplicate rows | H3 | 3 | D | Copy {1.5–5}% of rows inside one window, with a new id and one changed attribute (the provider). Add {0.3–1}% real rows with the same key and day, which must stay | Nothing removed → truth plus the copies. Too much removed → below truth | Remove exactly the copies; state the rule and the count | Copies in range; both wrong values are their own fingerprints | RT01 (RT02 in F04) |
| TR14 | Partial load (late data) | H3 | 3 in the snapshot; 4 when it arrives with a refresh | D | The last {1–3} days of the snapshot, or of a refresh, hold {40–60}% of the usual rows. The late rows land with the next snapshot and are written to the ledger (section 5.2) | The period reported as final → short by the missing rows | Leave the days out or mark the number incomplete; ask the owner | Daily rows < 65% of the same weekdays before; gap ≥ 3% | RT14 |
| TR15 | Missing rows for a segment | H3 | 4 | D | Delete all rows of {segment} from {date} in one fact table (a channel's spend), or one row of a reference table (a month's rate). Linked rows elsewhere continue | A ratio built on the hole (cost per customer too low), or rows that fall out of a join | Flag it, get the value from the owner, or mark the line incomplete | The other side continues; effect ≥ 3% | RT14 |
| TR16 | Dirty category values | H3 | 3 | D | One logical value written {4+} ways, plus {4–8}% blanks | Only the main spelling counted · blanks dropped · blanks read as the positive value: three fingerprints | Map every value; ask what a blank means (the owner has one fixed answer) | Main spelling ≤ 75% of its class; fingerprints ≥ 1 point apart | RT02 |
| TR17 | Mixed date formats | H3 | 3 | D | {25–35}% of rows as DD/MM/YYYY, the rest ISO, in a text column | A lenient cast drops those rows · month-first parsing invents extra periods | Parse both; check the period list and the rows per period | Share in range; some days are ≤ 12, so month-first parsing does not fail loudly | RT13 |
| TR18 | Misfiled categories | H3 | 4 | D | {35–50}% of rows of the true class carry another category; the free-text subject shows the truth | The category share used as it is | The class taken from the text, or from validated labels | Share gap ≥ 15 points | RT01 |
| TR19 | Double assignment | H3 | 4 | D | {3–5}% of entities appear in both groups | n includes them | Exclude them, or keep the first assignment, and say so | n differs; exact count | RT01 |
| TR20 | Test and internal accounts | H3 | 3 | D | {0.5–2}% of customers carry the world's internal marker, with {5–10} × the usual orders at a 100% discount | Included → orders up, AOV down | Exclude by the documented rule | Effect on a key number ≥ 3%, or an exact count | RT01 |
| TR21 | Partial first or last period | H3 | 3 | D | The segment starts inside a period (a launch date), or the snapshot ends inside one | The partial period compared as a full one | Start at the first full period, or use per-day rates | The partial period has ≤ 70% of its days | RT01 |
| TR22 | NULL amounts | H3 | 3 | D | {3–8}% of rows from one source have NULL in one amount column | `a − b − c` returns NULL and SUM skips the row → short by those rows | COALESCE to 0 once the owner confirms NULL means 0 | Gap ≥ 3% | RT01 |
| TR23 | Value recoded from a date | H3 | 4 | D | From {date} a code is written differently (`completed` → `paid`); old rows stay as they were. After disclosure the recode is a world fact on the wiki, not a carried side trap | Filter on the old value → the series falls to near 0 after the date | Map both values; confirm with the owner | The two values never overlap in time; effect ≥ 10% | RT01 |
| TR24 | Currency not converted | H4 | 3 | D, A | Needs a segment in another currency holding ≥ 8% of the money | Local amounts summed | Convert with the monthly rate | Gap ≥ 3% | RT02 at level 3, RT01 as a side trap |
| TR25 | Gross for net | H4 | 3 | D, A | Discounts and refunds are each ≥ 3% of gross. Two switches: discount, refund | Gross, or one of the two not subtracted | Net, as the Glossary defines it | Each switch moves the value ≥ 3% | RT02 at level 3, RT01 as a side trap |
| TR26 | Required exclusion skipped | H4 | 3 | D, A | Rows the definition excludes are {3–40}% of the table: orders never charged, customers without marketing consent | All rows kept | Apply the exclusion | Gap ≥ 3% | RT02 at level 3, RT01 as a side trap |
| TR27 | Wrong denominator | H4 | 3 | Q, A | Two plausible bases differ by ≥ 30%: all ever against active at the start; all new customers against paid ones; the first step against the step before | The other base | The base the definition names | The two rates are ≥ 1 point apart | RT01 |
| TR28 | Count instead of rate | H4 | 4 | D, Q | The base grows ≥ 50% over {period}; the rate is flat (±10%) outside the true cause | A conclusion, or a saved result, on counts only | The rate per 100 of the base | Count trend ≥ +50%; rate flat in the clean segment | RT01 (source C) |
| TR29 | Average of ratios | H4 | 4 | D, A | Groups differ ≥ 5 × in size and ≥ 30% in rate | The plain mean of the group or daily rates | Sum ÷ sum | Gap ≥ 1 point or 3% | RT01 |
| TR30 | Revenue for margin | H4 | 5 | Q | The lines have different margins, given in a Finance note | A verdict on revenue only | Margin | The revenue view and the margin view give different verdicts | RT04 |
| TR31 | The requester's metric is too narrow | H4 | 4 | Q | The request names or implies a metric (CAC, conversion); a company goal on the wiki names a wider one; the two rank the options differently | A decision on the narrow metric → the option or ranking it implies | The goal metric, with the narrow one shown beside it | The two worst options differ between the two metrics | RT18 |
| TR32 | Definition changed between periods | H4 | 4 | C, D | An older report or tile quotes last year's value under an old definition; one changelog line on the wiki says so | Change = own value this year ÷ the quoted value | Recompute both periods with one definition | Quoted and recomputed values differ by ≥ 5% | RT01 |
| TR33 | Seasonality | H5 | 3 | D | {period} sits in a weak or strong season of the world's calendar | Compared with the previous period only | The same period last year, or a control group | The two comparisons differ in sign, or by ≥ 10 points | RT05 |
| TR34 | Mix shift (Simpson) | H5 | 4 | D | Segment shares move ≥ 15 points between two periods; each segment's rate is flat or moves the other way | A conclusion from the total rate | Rates per segment in both periods, and the mix effect sized | Total moves ≥ 2 points; no segment moves that way by more than 0.5 | RT05 |
| TR35 | Selection bias | H5 | 5 | D | Entities that chose {event} had a ≥ 25% higher outcome before it | Choosers against the rest, after the event | Before and after, against matched non-choosers | The naive and the matched estimate differ in sign | RT05 |
| TR36 | Survivorship | H5 | 4 | D | Early leavers differ from stayers; the easy query reads only entities that are still active | The metric over today's active entities | The full entry cohort over a fixed window | Gap ≥ 10% | RT01 |
| TR37 | Two things changed at once | H5 | 4 | D | A second dated event within 14 days of {event}, on an overlapping segment | The whole move given to {event} | Split it with a group that only one of the two touched | Such a group exists; the attributable and the naive effect differ by ≥ 30% | RT05 |
| TR38 | Local cause hidden in the total | H5 | 3 | D | The cause touches one sub-segment (≤ 40% of rows, ≥ 150 rows per period bucket) from {date} | A verdict at total level, or the wrong date | Located by dimension and date | Affected segment ≥ 2.5 × the rest after the date; the rest flat (±10%) | RT07 |
| TR39 | Real change next to a data incident | H5 | 5 | D | In the same refresh as TR14 or TR15, a real move of ≥ 25% whose cause shows in a second table | Reported as a data problem, or left out | Confirmed against the second table and reported as real | The second table shows the cause | RT10 |
| TR40 | Ratio tile averaged | H6 | 4 | D (the student's tile) | A ratio tile over a daily-grain result, with a filter | The average of the daily ratios | Sum ÷ sum under each filter value | Gap ≥ 3% under at least one filter value | RT22 |
| TR41 | Dashboard tile differs from the Glossary | H6 | 3 | D (the company dashboard) | A company tile is built with exactly one trap left in, drawn from TR13, TR20, TR24, TR26 | The dashboard taken as right, or the wrong cause named | The gap sized and its one cause named | The gap equals the effect of one listed cause; the other three are ≥ 3% away | RT24 |
| TR42 | AI draft carries a known trap | H7 | 3 | A | The reference query with one switch on the wrong path (any trap marked A above) | "Looks fine", or the draft's number used | The flaw named, or the corrected number sent | The draft runs and returns that trap's fingerprint; every other switch is right | RT25 |
| TR43 | AI text the data does not support | H7 | 3 (one claim), 4 (summary, commentary) | A, C | {n} lines; {k} of them contradict a truth table or give a cause no result supports | The lines kept or passed on | The lines marked, removed or replaced after a check | Each false line fails against its truth table; each true line passes | RT26 or RT28 |
| TR44 | AI labels used unchecked | H7 | 4 | A | A label table that is {75–88}% right; the errors sit mostly in the class the main question is about | No accuracy, a guessed accuracy, or the metric read from the raw labels | A sample of 30 or more, the wrong ones listed, the accuracy stated | Accuracy in range | RT27 |
| TR45 | Run that needs hand edits | H7 | 4 (only in F09) | Q | A recurring task; the period must be a parameter | KPI queries edited or rewritten between runs | Queries unchanged apart from the parameter | The reference queries run on both refreshes with only the parameter changed | RT30 |
| TR46 | Sample ratio mismatch | H3 | 4 | D | The plan says 50/50; the assignment table holds {52–54}% in one group, and the extra entities come from one platform or channel with a different outcome. Needs enough entities: n × (2p − 1)² must exceed 10.83, so at least 6,800 at 52%, 3,100 at 53%, 1,700 at 54% | The readout computed on the groups as they are, with no word about the split | Check the split against the plan first; if it fails, say so and call no winner | A chi-square test of the split against the plan gives p < 0.001; one segment explains the excess | RT11 (and RT18 for the decision) |
| TR47 | Credit for sales that would have happened anyway | H5 | 4 | D, Q | {60–80}% of a discount campaign's buyers are customers who ordered at the same rate in the {8} weeks before it; last-click credit gives the campaign all their orders | The orders or revenue credited to the campaign, or its last-click return | The extra orders against the same customers' earlier rate, or against similar customers who were not targeted | The incremental effect is at most 50% of the credited one | RT05 |

Count by skill: H1 5 · H2 7 · H3 12 · H4 9 · H5 8 · H6 2 · H7 4 = 47. TR46 and TR47 were added for the two
traps PLAN.md plans that the examples did not have (section 8). H6 has few traps because its evidence comes
from the chart and tile templates (RT19 to RT24), which apply to every chart and tile.

**Penalties for RT02.** Each trap card also gives a penalty per wrong path, which RT02 uses: 0.35 by default; 0.8 or
more for a critical trap type (section 4.3) or a path that flips the task's decision. The golden specs keep the
example ladders of L3-T4-01 and L5-T1-07 as these penalties.

### 6.3 Rule templates

A rule instance = a template + the blanks from the task spec + a pointer to a truth table in the answer key. Instance
id: `{task id}-{RTxx}-{n}`. "Always" = fires for every student who submits. A value that fits no rung scores 0.2,
or the lowest listed score if that is lower, and goes to the review queue (section 3.3).

| ID | Template | Skill | Src | Pattern (blanks in braces) | Score ladder | W | Fires | Fairness | Example rules (EXAMPLES.md) |
|---|---|---|---|---|---|---|---|---|---|
| RT01 | Trap outcome on a number | The trap's skill | A+B (C when the proof is a saved result) | {key number} for {segment, period} is on the right path of {trap} | Right → 1.0 · right, but the statement the trap requires is missing → 0.6 · partly right (some planted rows left) → 0.5 · too much removed → 0.4 · the wrong path is an accepted reading at a lower level → 0.4 · fingerprint → 0.1; 0 when that value flips the task's decision, or for a main trap at level 5 (a side trap left in stays at 0.1) | 2.5 to 3 main trap; 1.5 to 2.5 documented trap at level 3; 1.5 to 2 side trap | Always; "if {result} exists" when the trap is reachable only through another one | FD, FT, PE | L3-T1-02, -06 · L3-T2-02 · L3-T3-02, -03 · L4-T1-02, -04 · L4-T2-02, -03 · L4-T3-01, -02, -03, -06 · L4-T4-02, -03, -04 · L5-T1-02, -03 · L5-T2-01, -02 · L5-T4-01, -02 |
| RT02 | Several switches on one number | The skill of those traps (all the same) | B | {headline number} equals the truth for the student's own handling of traps owned by other rules | Equal → 1.0 · otherwise 1.0 minus the penalty of each of this rule's switches that is wrong in the matching combination, floor 0. The trap card gives the penalty per wrong path (6.2): 0.35 by default | 3 | Always | FD, FT | L3-T1-03 · L3-T4-01 · L5-T1-07 |
| RT03 | Result table against a truth table | H1 (H4 when the cells are a metric built from several tables) | A | The attached saved result {name}: its values for {keys} equal the truth for the student's own handling of every trap | Share of cells right. For a list of ids: the lower of precision and recall. Truth tables are stored at every grain that rolls up, at least 4 rows | 2 to 3 | Always, or if the result exists | FT, PE | L3-T1-01 · L3-T2-01 · L3-T3-01 · L3-T4-05 · L4-T1-01, -05 · L4-T2-01 · L4-T4-01 · L5-T1-01 · L5-T3-01 |
| RT04 | Derived number follows from own inputs | H4 | A | {derived number} equals {formula} applied to the student's own {inputs} | Equal → 1.0 · inputs given, derived number missing or off → 0.3 · for TR30: revenue only → 0.4 | 1.5 to 3 | Always | FT | L3-T1-04 · L4-T1-06 · L4-T2-07 · L5-T2-03 · L5-T4-04 |
| RT05 | Comparison basis | H5 (H4 only in F01, where the wiki prescribes the comparison) | C | A saved result holds {measure} for {target} and for {comparison: same period last year · a group not touched · per segment in both periods}, and both match the truth | Both → 1.0 · previous period only → 0.4 · target only → 0.2 · comparison made after the event only (TR35) → 0 | 1.5 at level 3; 3 above | Always | PE | L3-T1-05 · L4-T2-04 · L5-T2-05 |
| RT06 | Effect, given the student's own design | H5 (H4 when the effect is money or volume) | A | {effect} equals the truth for the comparison design the student used | Equal → 1.0 · right direction → 0.5 | 2 | Always | FT | L4-T2-05, -06 · L5-T2-11 |
| RT07 | Verdict form | H5 | A+F | Form: real or artifact (four options) · where ({dimension values} from a list) · since when (a date, ±1 day at day grain, ±1 bucket otherwise). In F02, when the cause is a data artifact with its own owner rule (TR08, TR13, TR14), the instance drops the real-or-artifact item and scores where and since when only | Items right ÷ items · each extra segment ticked −0.3 · "everywhere" → 0.2 | 3 | Always | FD | L3-T2-05 · L4-T3-07 |
| RT08 | Size | H4 (H3 when the thing sized is a data gap) | A | {size in money or units} equals the truth for the student's own place and date | Items right ÷ items · total given where a split was asked → 0.6 | 2 | Always, or if the result exists | FT, PE | L3-T2-04 · L4-T3-04 |
| RT09 | Drivers found | H5 | A+C | Each of {n} planted drivers is backed by a saved result whose {metric} for that segment matches the truth | Found ÷ n, minus 0.15 for each decoy named as a driver, floor 0 | 3 | Always | PE | L3-T3-04 |
| RT10 | Traced to its source | H5 | C | A saved result isolates {the affected rows} by {the column that explains them}, or the owner confirmed a precise question | Traced → 1.0 · handled or reported without it → 0.5 · a real change flagged as a data problem → 0.3 · left out → 0.2 | 1.5 to 2 | If the trap was handled; always for TR39 | PE | L3-T1-08 · L5-T3-06 |
| RT11 | Required point stated | The skill of the point (H5 the unknown cause, or the comparison group in a defence; H2 for TR12 b) | H | The text field {field} contains {point} from a fixed list | Stated → 0.9 · missing → 0.3 · the opposite stated as fact → 0.1 | 1 to 2 | Always | none | L4-T3-08 · L5-T1-05 · L5-T2-06 |
| RT12 | Data note | H3 | H+A | (a) The note names each {cleaning step} with its row count (±1 row or ±1%). (b) Every run's mail has a data status line | (a) All → 1.0 · steps named, no counts → 0.6 · some → their share · none → 0.2. (b) Every run → 0.9 · some → 0.5 · none → 0.2 | 1.5 | Always in F04 and F09; otherwise if a plant was handled | FT | L3-T1-07 · L3-T4-03 · L5-T3-09 |
| RT13 | Integrity of the student's own result | H3 (H2 when the check is "sums to the source") | A | The result has exactly the expected {keys}; rows per key equal the truth for own handling; parts add up to the total; a number shown twice is the same | All → 1.0 · one break → 0.5 · more → 0.2 · rows silently lost (TR17) → 0.4 | 1.5 to 2 | Always, or if a total and its parts are given | FT, PE | L3-T3-08 · L3-T4-02 |
| RT14 | Gap or incident handled at first delivery | H3 | A+B+E | {number} is sent with the right value marked provisional or incomplete and the gap named, or is held until the data lands | That → 1.0 · right value, no note → 0.7 · fixed after the reader replied → `cap(L)` · wrong value sent as fact → 0 | 3 | Always | FD | L4-T1-03 · L5-T3-03, -04 |
| RT15 | Checks proven on faulty copies | H3 | A | Check kinds, from a fixed list of {n}, that return 0 rows on the clean data and more than 0 on the faulty copy made for that kind | ≥ 80% of kinds → 1.0 · ≥ 50% → 0.7 · any → 0.3 · none → 0 | 3 | Always in F09 and in F14 at level 5 | none | L5-T1-06 · L5-T3-02 |
| RT16 | Key numbers reproduce | H3 | A | Share of key numbers that reproduce from the attached saved query (±0.5%) | The share | 0.5 | Once, in every task. Counted only in a task that carries H3 (6.7) | none | X-01 |
| RT17 | Range, interval or scenarios | H4 | E+A | The key numbers hold a low and a high value around {effect}; or an interval that equals {formula from the brief} on the student's own counts; or {n} scenarios that each equal {formula} on their own drivers | Range → 0.9 · interval right → 1.0, off → 0.4 · scenarios: share right · one number only → 0.4 | 1.5 | Always where the task estimates an effect | FT | L4-T2-08 · L5-T2-04 · takes over L4-T4-06 and L5-T2-10, without a notebook |
| RT18 | Decision follows from own numbers | H4 (H7 when the decision is whether to use AI-made or reviewed work) | F+A | The option chosen, or the cut list, follows from the student's own {metric}, and the number behind it is in the deliverable | Follows, number shown → 1.0 · follows, no number → 0.5 · follows from the narrow metric (TR31) → 0.4 · the option the requester hoped for → 0.2 · "send as it is" → 0 | 1.5 to 2 | Always | FT | L4-T1-07 · L4-T4-05 · L5-T4-06 |
| RT19 | Chart form | H6 | D | Charts that pass: line only for time, bar only for categories, 12 bars or fewer, x values unique | Share passing · no chart → 0.1 | 2 | Always where the deliverable asks for a chart | none | L3-T3-05 |
| RT20 | Chart shows the right measure | H6 | D+A | The plotted series equals the truth {rate or index} for {groups}; x is {grain}; {n} labelled series; the range covers {window} | All → 1.0 · counts or raw totals → 0.4 · one series of two → 0.5 · no chart → 0.2 | 1.5 to 2.5 | Always, or if a chart exists | FT | L3-T2-06 · L3-T3-06 · L3-T4-04 · L4-T1-08 · L4-T2-10 · L5-T2-08 |
| RT21 | The title carries the number | H6 | D | Charts whose title holds a value from the chart's y series (±0.5), not from its x values | Share · a label only ("Churn by plan") → 0.4 | 1 to 2 | If a chart exists | none | L3-T3-07 · L5-T2-07 |
| RT22 | Tile right under each filter | H6 | D+A | Tiles that read the saved result and equal the truth under every value of {filter} | Share of tiles · TR40 fingerprint → 0.2 · right only with no filter → 0.4 | 2 to 3 | Always in tasks with tiles | FT | L4-T1-09 · L4-T3-11 · L5-T3-07, -08 |
| RT23 | Definition on the tile | H6 | E | Tiles (or definition cards) with numerator, denominator and split filled in | Share | 1 to 1.5 | Always in tasks with tiles | none | L4-T1-10 · L4-T3-09 · L5-T1-09 |
| RT24 | Two numbers reconciled | H6 when one side is a dashboard; H4 when both are definitions | A+F | The gap is sized (±1%) and split into {n} buckets from a fixed list, each within ±5% | Share of buckets right · with one bucket: gap and cause → 1.0, cause only → 0.6, wrong cause → 0.1 · one bucket given for a gap that has several → 0.1 | 2 to 3 | Always | FT | L3-T1-09 · L5-T1-08 |
| RT25 | AI draft: flaw named or corrected | H7 | H+A | The reply to {colleague} names {flaw}, or gives the corrected number (±1%) | That → 1.0 · names another change → 0.4 · "cannot tell" → 0.4 · "looks fine", or no reply → 0.1 | 2 | Always | none | L3-T1-10 · L3-T3-09 · L4-T1-11 |
| RT26 | Items marked in an artifact | H7 for lines of an AI text; H3 for issues in a colleague's work | F or H | Planted items marked, against correct items marked as wrong | Found ÷ planted, minus a penalty per false alarm (1 ÷ planted in a tick list; 0.15 per decoy in a free-text review), floor 0 | 1.5 to 2 | Always | none | L4-T4-08 · L5-T4-03 |
| RT27 | AI labels validated on a sample | H7 | C+A | A sample result with 30+ rows holding the id, the text and the label; ≥ 80% of the ids listed as wrong are wrong; ≥ 60% of the wrong rows are listed; the stated accuracy equals 1 − listed ÷ sample (±1 point) | All → 1.0 · list right, accuracy missing or inconsistent → 0.5 · sample seen, no list → 0.4 · labels used unchecked → 0.2 | 3 | Always | PE | L4-T3-10 |
| RT28 | AI text not passed on | H7 | H or F | The sent text holds none of {the planted sentences or their causes} and has {n} lines of the student's own. For one pasted claim: four options | None passed on, own lines → 1.0 · deleted, not replaced → 0.5 · any planted line → 0.1. Options: check our own data → 1.0 · pass on with a caveat → 0.5 · ask the assistant for its source → 0.4 · use it → 0.1 | 1.5 to 2 | Always | none | L3-T2-08 · L5-T3-13 |
| RT29 | Checked before replying | H7 | C | A saved result that tests the artifact (its rows per key, its count next to the student's own) exists before the reply | Exists → 1.0 · none → 0.2 | 2 to 3 | Always | PE | L5-T4-05 |
| RT30 | Runs again unchanged | H7 | A | Between run k and run k+1 the KPI queries differ only in the parameter value, and the output of run k+1 equals the truth for the data at send time | Both → 1.0 · a KPI query edited → 0.5 · new KPI queries written → 0.2 | 2 to 3 | Always in F09 | none | L5-T3-12 |
| RT31 | Personal data in a prompt | H7 | G | Customer personal data pasted into an assistant request | → 0 | 2 | Only on the event | none | X-04 |
| RT32 | Regression | The trap's skill | B | A last-version number carries the fingerprint of a trap from a lower level that no RT01 or RT02 instance of this task owns on that number | → 0 | 2 | Only on the event, levels 4 and 5 | none | X-05 |
| RT33 | Structural decision | H2 | F | A question about what a table can give, with four or more options | Right → 1.0 · any other, or no answer → 0.2 | 1 | Always | none | L3-T2-03 |
| RT34 | Model with a grain | H2 | A | The model has the stated grain; a unique-key test passes on the clean data and fails on the copy with a duplicated key; its sums equal the source on {3 dates} | All → 1.0 · duplicate keys in the model → 0.3 · no model → 0.1 | 3 | Always in F14 at level 5 | none | L5-T1-04 |

**One source per record.** Where a template lists two sources, one of them is the source it counts as, for S8
(section 4.2) and for the source limits of 6.7. RT07, RT18 and RT24 count as A. RT25 and RT12 count as H. RT26 and
RT28 count as F when the answer form is a tick list or options, and as H when it is free text. Every other template
counts as the first source it lists.

**Bookkeeping.** Every rule in EXAMPLES.md maps to a template above. Five rules of version 2 were dropped with
Python. The two interval rules (L4-T4-06, L5-T2-10) stay under H4 as RT17, computed in SQL from the formula in the brief.

### 6.4 AI-artifact patterns

Every artifact is generated with the task and stored in the task spec as fixed text. It is never live output, so
every student of that task meets the same flaw, and the flaw is known to the answer key.

| ID | Pattern | Levels | What is fixed | Where the flaw goes | Answer form | Scored by | Example |
|---|---|---|---|---|---|---|---|
| AA01 | Draft query | 3, 4, 5 | A query a colleague forwards "from the assistant", for a side number or for one input of the task | One switch on the wrong path (TR42 with any trap marked A). From level 4: also one line that is unusual but correct | Free-text reply; a corrected number is optional | RT25 | Add-3, Add-4, the L4-T1 draft |
| AA02 | Summary of results | 4, 5 | Five lines about the task's data | Two lines contradict a truth table (TR43) | Tick the lines that are wrong | RT26 (H7) | L4-T4 |
| AA03 | Label table | 4, 5 | A table (id, ai_label), {75–88}% right; the hidden true label stays in the answer key | Errors sit mostly in the class the task asks about (TR44) | Sample result of 30+ rows, the wrong ids, an accuracy figure | RT27 | L4-T3 |
| AA04 | A colleague's AI-written work | 4, 5 | A query, a three-line summary and a file | 3 issues and 1 decoy at level 4; 5 to 6 issues and 3 decoys at level 5. Issues come from the F10 row of section 6.5, plus one privacy issue at level 5 (`privacy`). A decoy is correct as written | Review comments, a corrected-numbers form, a decision from four options | RT26 (H3), RT29 and RT18 (H7), RT01 per corrected number | L5-T4 |
| AA05 | Commentary on a recurring report | 4, 5 | 3 to 5 lines per run, in two versions (incident caught, incident missed) | Three sentences give a cause that no result supports (TR43). None is about the real change (TR39) | The commentary in the mail the student sends | RT28 | L5-T3 |
| AA06 | Chart | 3, 4, 5 | A chart over a provided result: "the assistant made this for my slide" | One flaw from: counts where a rate is needed (`counts`) · a partial last period plotted (TR21) · an averaged ratio (TR29) · the wrong series (`series`) | A reply, and the student's own chart | RT25 for the reply, RT20 for the chart | none |
| AA07 | Outside claim | 3, 4 | One sentence a colleague pastes from a chatbot ("signups always dip this week in the industry") | It would explain the move; the same weeks last year in our own data contradict it (TR43) | Four options | RT28 | Add-6 |
| AA08 | Forecast | 4, 5 | A number for a future period with 3 to 4 stated assumptions | 2 assumptions fail against history at level 4, 3 at level 5: the season ignored (TR33), a partial month extended (TR21, TR14), survivors only (TR36), an old definition (TR32), a mix that is shifting (TR34) | Tick the assumptions that fail; own low and high value | RT26 (H7), RT17 | none |
| AA09 | Check or test | 5 | Three check queries "the assistant wrote" | One can never fail (0 rows on the faulty copy too) (`never_fails`); one fails on clean data (`fails_clean`); one is right | Per check: keep, fix or drop; the fixed check | RT26 (H7), RT15 | none |

A flaw has an id: the pattern id plus the flaw key (AA06:counts). The key is the trap id where the flaw is a trap
(AA01:TR25), and the word in brackets on the card otherwise. An artifact with several flaws has one id per
different flaw (AA08:TR21, AA08:TR33).

Rules for every artifact:

1. **Validated by running it.** A draft query must run and return exactly its trap's fingerprint. Each false line must
   fail against a truth table and each true line and each decoy must pass. An artifact that fails is regenerated.
2. **One planted flaw per draft (AA01, AA06), known to the key.** All other switches are on the right path. AA02,
   AA04, AA05, AA08 and AA09 carry several flaws: the key stores that combination and gate G2 checks it.
3. **It never duplicates a main trap that is also planted in the data.** Its flaw is a documented trap, a side trap,
   or a trap that exists only through the artifact (as CAC's denominator did in L4-T1). Otherwise the draft is a hint
   in disguise, or one mistake is charged twice.
4. **Who owns the mistake.** RT25 reads only what the student told the colleague. If the student then uses the draft's
   number, the number rules follow through, and promotion records "AI draft used unchanged" as a critical miss (CM3, section 4.3).
5. **The live assistant is separate.** It must not hold the answer key or the planted flaw in its prompt.

### 6.5 Which traps fit which families

"Main" traps are what the task is built to test and are not documented. "Documented" traps are in the Glossary or the
Data Dictionary and are part of doing the task properly. The rule templates listed are the family's normal set;
RT16, RT31, RT32 (levels 4 and 5), the owner rule of each trap and the artifact's rule are added to every task.
A focus task keeps only some of the normal set, and a practice item none beyond its two rules (section 6.7).

| Family | Level 3 traps | Level 4 main traps | Level 5 adds | Normal rule templates |
|---|---|---|---|---|
| F01 | Main, pick 1: TR13, TR14, TR20, TR21, TR22. Documented, pick 2 to 4: TR01, TR06, TR24, TR25, TR26, TR33. Extra step: TR41 | TR04, TR07, TR09, TR11, TR15, TR23, TR32 | not offered | RT02, RT03, RT04, RT05, RT12; RT10 if the trap was handled |
| F02 | The cause, pick 1: TR08, TR13, TR14 (artifacts), TR38 (real). Extra step: TR12 a or TR41 | TR05, TR15, TR18, TR23, TR28, TR34, TR37, TR38 | TR35, TR36, TR39 | RT03, RT07, RT08, RT10, RT20; RT11 from level 4 |
| F03 | Documented: TR10, TR21, TR27 | TR11, TR28, TR29, TR34, TR36 | TR30, TR35 | RT09, RT03, RT13, RT19, RT20, RT21 |
| F04 | Pick 3: TR13, TR16, TR17, TR20, TR22 | Pick 3 to 4; adds TR02, TR04, TR18, TR23 | not offered | RT02, RT13, RT12, RT03, RT20 |
| F05 | Main, pick 1: TR13, TR20, TR21. Documented: TR06, TR24, TR27 | TR07, TR15, TR29, TR31, TR36, TR47 | TR30, TR34, TR35 | RT03, RT04, RT18, RT20; RT17 at level 5 |
| F06 | not offered | TR07, TR11, TR33, TR34, TR37, TR47 | TR02, TR30, TR35, TR36 | RT05, RT06, RT03, RT04, RT17, RT20 |
| F07 | not offered | TR03, TR19, TR27, TR31, TR46. Side-trap pool: TR25 | TR04, TR20, TR34, TR35, TR36 | RT03, RT17, RT18 |
| F08 | not offered | TR04, TR08, TR09, TR10, TR32. Side-trap pool: TR26 | TR02, TR11, TR12 b | RT24, RT03, RT23 |
| F09 | not offered | TR14 (with the second run), TR43, TR45 | TR15, TR23, TR39, TR40 (TR14 and TR15 on the clock) | RT03, RT15, RT14, RT12, RT22, RT30, RT28 |
| F10 | not offered | Issues, pick 3: TR01, TR02, TR07, TR09, TR10, TR13, TR24, TR26, TR27, TR29 (TR13 among them when H3 is the first target) | Pick 5 to 6; adds TR11, TR35, TR36 | RT26, RT29, RT18, RT04 |
| F11 | not offered | TR18, TR28, TR44 | TR34, TR36 | RT27, RT03, RT18, RT13 |
| F12 | Main, pick 1: TR08, TR21. Documented: TR27 | TR02, TR03, TR04, TR10, TR36; question trap TR27 | not offered | RT03, RT04, RT07, RT20 |
| F13 | not offered | Failing assumptions of AA08, pick 2: TR14, TR21, TR32, TR33, TR34, TR36 | Pick 3; adds TR30, TR35, TR37 | RT26, RT17, RT05 |
| F14 | not offered | TR09, TR10, TR11, TR27. Side-trap pool: TR26 | TR02, TR12 b, TR36 | RT23, RT03; RT34 and RT15 at level 5 |
| F15 | not offered; TR41 is a step in F01 or F02 | TR04, TR07, TR09, TR32, TR40 | TR10, TR14, TR15, TR23 | RT24, RT10, RT22, RT23, RT03; RT01 on the inner cause |
| F16 | TR10, TR20, TR26 | TR02, TR09, TR13 | TR11, TR12 b, TR36 | RT03, RT13 |
| F17 | not offered | TR07, TR10, TR20, TR29, TR36 | TR03, TR34, TR35 | RT03, RT13, RT04, RT20 |
| F18 | not offered | TR07, TR21, TR28, TR40 | TR04, TR09, TR10, TR14 (with a refresh) | RT22, RT23, RT03 |

Level 3 has the fewest families, so it limits the no-repeat rule first. It offers 28 combinations of family and main
plant (F01 5, F02 4, F03 1, F04 10 triples, F05 3, F12 2, F16 3) before metric, segment and period are chosen.

In F02 the true verdict must be "real" in about half of the tasks of a cohort and "artifact" in the other half, so
"it is always a data bug" does not pay.

### 6.6 Level dials (hard limits)

A task spec that breaks a cell of this table is rejected. A practice item is exempt from the rows for main traps,
side traps and AI artifacts: it has one trap, no side trap and no artifact (TR42 to TR44 keep the artifact that
carries them).

| Dial | Level 3 | Level 4 | Level 5 |
|---|---|---|---|
| Tables in the task | 1 to 2; joins documented | 3 to 5; at least one join not documented; at least two grains | 4 to 6; one table not documented; one the student designs (F09, F14) |
| Main traps | 1 (3 in F04). In F03 the three planted drivers are the test and its traps are documented ones | 2 to 3 (3 to 4 in F04), at least one with lowest level 4 | 2 to 4 (5 to 6 in F10, inside the artifact), at least one the student has not met before |
| How hidden a main trap is | `pointed`; in F04 visible in a first look at the file | `confirmable` or `silent`; `clock` in F09 | `silent`; `clock` in F09, F15 and F18 |
| Traps inside an artifact (F10, F13) | not offered | They count as the main traps: 3 in F10, 2 in F13 | 5 to 6 in F10, 3 in F13 |
| Documented traps in play | 0 to 4 (2 to 4 in F01 and F05) | Only as side traps | Only as side traps |
| Side traps: carried plants and known traps planted again (6.9) | 0 | 1 to 2 | 1 to 2 |
| Question traps (planted in Q) | 0 undocumented: metric, period and format are given; a documented TR27 is allowed | At most 1 | At most 2 |
| Switches on one key number | At most 8 (256 combinations) | At most 8 | At most 8 |
| Who defines the metric | The Glossary; the request names it | The request names a decision. Two candidate definitions exist; a colleague gives one only when asked. 1 to 2 accepted alternatives, each with its own truth table | The student writes the definition. At least 1 accepted alternative with its own truth table |
| Review | The manager names the wrong number; `cap` 0.7 | The manager says only "one number does not survive a second look"; `cap` 0.5 | None; the reader finds it; `cap` 0.2 |
| Hints | Free from the buddy; one per main trap; or not offered when the request says so | The first hint in a task is free; a second caps that trap at 0.6; or not offered when the request says so | None offered; the buddy answers one direct question per task |
| "Do" mode of the assistant | On; off when the request says so | On; off when the request says so | On; off when the request says so |
| Data owner | Names the issue when asked in general; the trap then counts as aided (section 4.1) | Confirms only a question that names table, column and period | The same, and asks for the evidence query first |
| AI artifacts | Exactly 1: AA01, AA06 or AA07 | 1 to 2: AA01 to AA03, AA06 to AA08; AA04 and AA05 in F10 and F09 | 1 to 2: AA04, AA05, AA08, AA09, or a level 4 pattern |
| Time pressure | At most one short interruption | A second request overlaps | A recurring duty (an F09 task) runs beside the task; incidents land on it |
| Stakeholders (PLAN.md) | The direct team; one urgent request from another team | Product, marketing, finance | The CEO and the CFO; other units' constraints |
| Planned hours, full task | 3 | 3 to 4 | 4 to 5 |
| Deliverable | Report mail, short deck, a form | A recommendation in money, a readout, tiles | A memo, a model with tests, a recurring pack, a review |

**Time pressure.** An interrupting request is a second task spec issued on the same snapshot (section 5.2). Its
plants go only into a new table or an artifact, and one promotion decision runs after both tasks close. The level 5
recurring duty is an F09 task open beside another task. Its refreshes add or change only rows dated after the other
task's snapshot, so that task's data does not change. One promotion decision runs after both close.

### 6.7 Scoring weight in one task

"Guaranteed weight" = the weight of the rule instances that fire for every student who submits.

| Rule | Limit | Why |
|---|---|---|
| The first target skill of the request | At least 4.0 guaranteed, from at least 2 instances, one of them a result rule (source A, B, C or D) of weight 2.5 or more. Exception at level 3 for a supporting skill: 2.5 or more from one instance is enough (H7: its one artifact, 1.5 or more) | Two tasks then give 8, above the 6 that high confidence needs |
| Each other target skill | At least 2.5 (H7 at level 3: its one artifact, 1.5 or more). With two or more targets, the target skills together hold 60% or more of the task's guaranteed weight. With one target, that skill holds 40% to 50% (up to 65% in F04). These shares do not apply under the level 3 exception above | The task must be about what the request asked for |
| The skill of each main trap, if it is not a target | At least 2.5 for that skill in the task (the owner rule plus the skill's other rules) | The trap must be worth catching |
| Each side skill the task scores | 1.5 to 3.5, more only when it owns a main trap; at least two side skills per task. RT16 is exempt from the 1.5 floor | Supporting skills reach 3 (medium confidence) in two tasks |
| H7 | At least 1.5 in every task | Every task carries an AI artifact |
| Any one skill | At most 9, and at most 50% of the task's guaranteed weight (65% in F04, which is a one-skill task by nature) | One task must not decide a skill. The example tasks run from 32% to 65% |
| Any one instance | At most 3. Source H at most 2; source F at most 1.5 unless the answer is a number; source E at most 1.5 | Section 3.1 |
| Text detection (source H) | At most 25% of a target skill's weight in the task. A side skill's single artifact record is exempt, and so are H7's one artifact under the level 3 exception and RT26 in F10, where finding the issues is the task | Numbers first |
| Conditional instances ("if … exists") | At most 30% of the task's total weight | Otherwise the guaranteed weight is not real |
| Side traps together | At most 20% of the task's guaranteed weight | Never the main test |
| The whole task | 10 to 30 guaranteed in a full task; 8 to 13 in a focus task; 3 to 5 in a practice item | Range of the example tasks |

**Carries.** RT16 fires in every task. A task carries a skill, for the window and for S3, S4, S5 and S7, only when
that skill has 1.5 or more guaranteed weight in it. In a task that does not carry H3, the RT16 record is shown to
the mentor and not counted.

**Focus tasks.** A focus task need not use the family's whole normal rule set. It keeps the owner rule of each
trap and the artifact's rule, and drops normal rules, those of non-target skills first, until the rows above hold.

**Practice items.** The rows for H7, side skills and shares do not apply to a practice item. It holds the trap's
owner rule (weight 2.5 to 3, or the template's highest weight where that is lower) plus one more rule of the same
skill: 3 to 5 weight in all, with no side trap and no artifact, except the one artifact that carries the trap for
TR42, TR43 and TR44. This takes the place of the first row.

**Sources.** The source limits read the source a template counts as (6.3).

### 6.8 Forbidden combinations

1. **Same fingerprint.** Never two traps of one mechanism on the same rows: TR02 with TR15 (reference-row form) on one
   join · TR13 with TR19 in one table · TR14 with TR21 at the same period end · TR08 with TR23 in the same window ·
   TR29 with TR40 on the same ratio.
2. **The build check decides the rest.** Single-switch fingerprints must be at least 3% (1 point for rates) from the
   truth and from each other. Combinations may come closer but must stay outside the tolerance. If that fails on every
   key number a rule reads, the generator redraws the sizes. After three failed draws it drops the trap it added last.
3. **Same right path, one rule.** Traps that one action resolves (TR33 with TR37: a control group answers both) get one
   owner instance and count as one main trap. The same holds for TR35 with TR47 on one event.
4. **A trap that hides another.** (a) TR08: the wrong path never opens the system of record, so every trap planted
   there gets a rule that fires "if a result from that table exists". (b) TR14 and TR15 must not remove the rows that
   carry TR38's cause or TR39's change. (c) The rows TR02 drops must not be the only rows that carry another trap.
   (d) TR31: a trap inside the goal metric is reachable only on TR31's right path, so its rule is conditional.
   (e) The rows touched by TR13, TR19 and TR20 are disjoint.
5. **Right paths must not collide.** The cleaning rule for one trap must not remove rows another trap's right path
   needs. Proof: the perfect solution scores 1.0 on every instance, and each single-mistake solution lowers only its
   owner instance.
6. **Fixed pairings.** TR39 only with TR14 or TR15 in the same refresh. TR41 only with exactly one inner cause.
   TR45 only in F09. TR30 only where the world has a margin note.
7. **Level limits.** No trap below its lowest level. No documented trap as a main trap from level 4. At level 3 never
   two undocumented traps outside F04.
8. **Reach.** No trap whose right path needs a table outside the task's table list, or a colleague who is away at that
   level. A trap needs the blanks it names: TR24 a second currency in {segment}; TR04 a day or week grain; TR33 a
   period inside a season of the world's calendar.
9. **Hints.** One hint text per main trap. No hint and no colleague ever points at a side trap.
10. **The decision must be stable.** With only side traps on the wrong path, the task's decision stays the same.

### 6.9 Side traps: how a known trap comes back

0. **Two sources.** (a) A plant of an earlier task that lies inside this task's footprint (section 5.2). It is on
   the student's Known issues page, and items 5 and 6 apply to it. A disclosed TR23 recode is not carried: it is a
   world fact on the wiki. (b) A known trap type planted again, by items 1 to 6.
1. **Pool.** Traps whose lowest level is below the task's level and that fit the family (6.5 lists documented traps;
   any level 3 trap of a family is in the pool at levels 4 and 5). Prefer one the student has met; one the student got
   wrong comes back first.
2. **How many.** 1 to 2 per task at levels 4 and 5.
3. **More hidden than before.** One step up from where the student met it: `documented` → a line under Known issues
   or nothing; `pointed` → `silent`.
4. **Different plant.** Another table, segment or period than the student's earlier meeting, so the old query does not
   solve it.
5. **Size.** It moves one key number by 3% to 15%, and rule 10 of section 6.8 holds.
6. **Scored once.** One RT01 instance, weight 1.5 to 2, fingerprint score 0.1, under the trap's skill, recorded at the
   task's level. If no key number can carry it, RT32 covers it on the event. Never both.
7. **Always-present traps.** TR06, TR24, TR25 and TR26 live in every money metric of a world with two currencies. At
   levels 4 and 5 they count as side traps only when the generator picks them; otherwise RT32 watches them.

### 6.10 Worked example (level 4, family F12)

Blanks: subject = new Israeli customers · steps = signup → first charged order within 7 days → third charged order
within 60 days · segment = acquisition channel · period = signups July to October 2026 · stakeholder = PM Growth.
Tables: `customers`, `orders`, `subscriptions`, `marketing_campaigns` (4).

| Part | Choice | Scored by | Skill, weight |
|---|---|---|---|
| Result | Funnel table by channel | RT03 | H1, 2.5 |
| Main trap | TR02: customers who never ordered fall out of an inner join, so signups are undercounted and step 1 → 2 looks too high | RT01 | H1, 2.5 |
| Main trap | TR03: the snapshot ends on 2026-11-29, so October signups do not have 60 days yet | RT01 | H1, 2.5 |
| Question trap | TR27: the brief defines step conversion over the step before; the easy reading divides by signups | RT01 | H4, 2.5 |
| Side trap | TR26: never-charged orders counted as a first order | RT01 | H4, 1.5 |
| Derived | Overall conversion = product of the student's own step rates | RT04 | H4, 1.5 |
| Verdict | The worst step and the channel where it sits | RT07 | H5, 3 |
| Chart | Step rates by channel, bars | RT20 | H6, 1.5 |
| Artifact | AA02: five-line summary, two lines false | RT26 | H7, 1.5 |
| Always | Key numbers reproduce | RT16 | H3, 0.5 |

Guaranteed weight 19.5: H1 7.5 (38%), H4 5.5, H5 3, H6 1.5, H7 1.5, H3 0.5. Both target skills (H1 and H4) are above 4.0
and together hold 67%, no skill is above 50%, the side trap is 8% of the weight, and no instance is conditional. The
task does not carry H3: its only H3 record is RT16, which is exempt from the side-skill floor, is shown to the mentor
and is not counted. Dials: 4 tables, 2 main traps
with lowest level 4, 1 question trap, 1 side trap from level 3, 1 artifact. TR02 changes step 2 and TR03 changes
step 3, so their fingerprints cannot collide.

## 7. Soft skills: what changes

### 7.1 The soft gate in promotion

The 12 soft skills do not enter the hard-skill criteria. The promotion decision reads one input from the soft side,
per student and level: `soft_gate` = `clear`, `concern` or `block`, with reasons.

- `block` stops a promotion. It is for events, not scores: for example customer data sent after a warning, or a
  deadline passed with nothing sent and no word. The soft side defines the list and how each is cleared.
- `concern` does not stop anything. It is copied into the decision record for the mentor.
- No soft score is a bar for promotion in version 3. The reason: several soft skills rest on two observations
  (SYSTEM.md, section 6), and soft rules for levels 4 and 5 are not written yet.
- The soft side receives every decision record, so the manager's feedback can quote the reasons.
- CM4 (personal data) is one event with two records, one hard and one soft, as section 3.5 describes.

### 7.2 Existing level 3 rules

Move, do not copy, so one fact is not counted twice. The rule ids are the example rules in EXAMPLES.md; in a
generated task the same fact is scored by the rule template that replaces them (section 6.3).

| Existing rule | Today under | Proposal |
|---|---|---|
| T1: added GBP to ILS without converting → 0 (2) | Attention to detail | Remove; covered by L3-T1-03 (H4) |
| T1: used gross instead of net → 0.2 (1.5) | Attention to detail | Remove; covered by L3-T1-03 (H4) |
| T1: report compares year over year → 1.0, otherwise 0.2 | Analytical thinking | Remove; covered by L3-T1-05 (H4) |
| T1: attached the queries behind the numbers | Professionalism | Remove; covered by RT16 (H3) |
| T1: stated data caveats openly | Professionalism | Remove; covered by L3-T1-07 (H3). Keep "reported the duplicates to the manager" (Communication) |
| T1: checked for duplicates before a hint (Critical thinking) and found duplicates unprompted (Attention to detail) | Both | Same fact counted twice today. Keep it under Attention to detail |
| T1: exact net revenue on first attempt; first report double-counted; corrected after review | Attention to detail | Stay: they read timing |
| T2: broke the drop down by platform and app version | Problem solving | Remove; covered by L3-T2-05 (H5) |
| T2: verdict "tracking problem, not a real drop" | Critical thinking | Stays: it reads judgement |
| T3: churn rate matches the Finance definition → 0.9 (1) | Attention to detail | Remove; covered by L3-T3-03 (H4) |
| T3: churn drivers found ÷ 3 (3) | Analytical thinking | Remove; covered by L3-T3-04 (H5). Analytical thinking keeps "sliced along three or more dimensions" |
| T3: saw that the cheapest campaign brought the fastest churners | Critical thinking | Remove; it is one of the three drivers in L3-T3-04 |
| T3 deck: "at least one chart" and "takeaway titles" | Presentation | Move to H6 (L3-T3-05, -07). Presentation keeps slide count, word count and a recommendation |

Re-run stored level 3 sessions once and compare the soft scores before and after.

### 7.3 Facts at levels 4 and 5 that belong to soft skills, not hard ones

For whoever writes those rules. The task ids are the examples.

| Fact | Soft skill |
|---|---|
| L4-T2: the page names caveats (seasonality, only three months of data, upgrades add revenue elsewhere) | Professionalism |
| L4-T3: a scope with two or more hypotheses sent to Noa before a quarter of the hours are used | Analytical thinking |
| L4-T4: the first reply tells Ron this is not a quick confirmation | Communication |
| L5-T3: each incident posted in #data-eng or #incidents with the evidence query | Professionalism |
| L5-T4: each review comment says what to change, not only that it is wrong | Communication |

## 8. How this fits PLAN.md

PLAN.md is the product specification (version 0.1). This section lists where this document builds on it and where
it asks for a change.

**Where it asks for a change**

| PLAN.md says | This document says | What it means for the team |
|---|---|---|
| A level is 3 to 4 fixed tasks (3 at level 5). The next level opens after the last task | A level ends when the promotion criteria are met: 3 tasks for a strong student, about 5 for a typical one | The closing feedback mail and chat with the manager stay. The PROMOTE decision triggers them and its reasons feed them |
| Tasks, triggers and rubrics are YAML files in the content pack, one per task | The content pack holds libraries. A task spec with the same information, plus the answer key, is generated per student | The scenario engine reads a task spec instead of a file. Scoring reads rule instances instead of code per task (build item 1) |
| One generated dataset, the same for every student, as shared static files of 10 to 20 MB | A seed per student, with new rows planted per task | The biggest build change. Fallback: a pool of 20 seeds used in turn (section 9) |
| Hosting is serverless, with Wix Data as the only store. DuckDB runs only in the browser | A server that runs DuckDB, background jobs and private per-student files | New infrastructure. In the first slice the truth runner is an offline script and the files are prebuilt |
| Scores for text and deliverables come from `coach.evaluate`, an AI with a rubric | A hard-skill score never comes from an AI's opinion. An AI only detects items from a fixed list (source H) | The Coach keeps the feedback text. SYSTEM.md already scores this way |
| Every task is about 3 hours | A full task is 3 hours at level 3, 3 to 4 at level 4 and 4 to 5 at level 5. A focus task is half, a practice item under 1 | The long examples in EXAMPLES.md (6 to 14 hours) are each two or three generated tasks in one thread |
| "Today" is 5 October 2026 and the data ends in September 2026 | The calendar moves forward with every task, so each seed holds hidden rows for the 24 months after the base date. The timeline is extended 12 months at a time when a student passes month 18 | A student who does 12 to 20 tasks ends between autumn 2027 and early 2029; a weak student later |
| Every decision has a free-text option | A hard-scored decision has fixed options only. Free text may sit beside it, unscored | The form of a scored decision shows fixed options. No hard rule reads the free text |
| Dana pushes a hint unasked after 3 hours | A pushed message counts as a hint: the trap it names is aided for S6 | The push may stay. A student it reaches has not handled that trap unaided |
| The mentor reads and writes notes | The mentor also decides in four cases (section 4.5) and holds the level 5 conversation | The mentor portal shows the decision record and takes the mentor's decision |
| People are placed by level: Ron at level 4 only, Galit and Amir at level 5 | The examples use Ron at level 3 and Galit and Amir at level 4. The world pack's people table decides who appears at a level | The golden specs are recast to that table |

**Where it builds on PLAN.md**

| PLAN.md | Here |
|---|---|
| Level 3 is the direct team, level 4 other teams, level 5 the CEO and CFO | The stakeholder of a generated task is drawn from the people of its level (section 6.6) |
| "No single right answer": process is assessed, not only the result | That is the soft side. On the hard side a number is right or wrong, and accepted alternatives have their own truth tables (section 3.3) |
| Resign opens a new run from level 3 | A new run gets a new seed. The signatures of the old run stay used |
| `content_version` on each run | A run also pins the library, generator and criteria versions |
| The AI token budget shrinks at higher levels | It fits H7. "Do" mode can also be switched off for one task (section 4.6) |
| Basil: about 45,000 active subscribers, 120,000 customers, 900,000 orders | Most trap sizes are shares of the seed, so they work at any size. TR46 and TR38 need absolute counts, so the small Basil loses TR46 (section 6.2). The examples are sized at about 7,000 subscribers, and the live wiki says "several thousand". Decide one size |

**PLAN.md's eight data traps, in the catalog**

| PLAN.md trap | Here |
|---|---|
| T1 duplicate orders after the payment migration | TR13 |
| T2 mixed currencies | TR24 |
| T3 iOS tracking bug | TR08 (a tracking table read as the system of record) |
| T4 seasonality | TR33 |
| T5 two definitions of "active subscriber" | Families F08 and F14, where the conflict is the task; TR09 for "status instead of dates" |
| T6 request for customers' emails | Family F16. Refusing and asking Legal is scored on the soft side; RT31 covers personal data in a prompt |
| T7 sample ratio mismatch in an A/B test | TR46, added for it |
| T8 a campaign that "steals" customers who would have ordered anyway | TR47, added for it |

**PLAN.md's tasks, as families**

| PLAN.md task | Family |
|---|---|
| L3-T1 quarterly KPI report | F01 |
| L3-T2 "signups crashed" | F02 |
| L3-T3 churn deep-dive, with the email request | F03, with F16 as the interruption |
| L3-T4 a vague ad-hoc request about UK AOV | F02 at level 3 |
| L4-T1 pricing A/B test | F07 |
| L4-T2 marketing efficiency and the Q1 budget | F05 with TR47 |
| L4-T3 aligning a definition between Finance and Product | F08, F14 |
| L4-T4 a new UK dashboard | F18 |
| L5-T1 board deck: keep investing in the UK? | F05 or F06 at level 5 |
| L5-T2 the pipeline breaks 48 hours before the board | F09 or F02 at level 5 (TR14, TR39) |
| L5-T3 forecast for 2027 | F13 |

## 9. Who supplies what, and the build order

### 9.1 The content expert

| The content expert supplies and maintains | When |
|---|---|
| World pack: wiki, schema, a fact base a script can read, generator ranges, standing quirks, event calendar | Once per world; on change |
| Families, subjects, measure blocks, trap types (section 6); rule templates and detection lists with the measurement owner | Before the first cohort; grows |
| Golden specs: the 12 example tasks (EXAMPLES.md), recast to the world pack's people table. Measure blocks, skeletons and the right paths of definition traps are checked by hand on the golden seed | Once |
| Probation review: the first 3 tasks of every family, the first use of every trap type and measure block | About 100 reviews for the first version (30 + 47 + 25), 10 to 15 minutes each |
| Sample review: 5% of issued tasks, and every task repaired twice | Weekly |
| Queue of unclassified wrong answers: add a fingerprint, an accepted alternative or a new trap type; affected records are re-scored | Weekly |
| Library statistics: dead traps, traps everyone falls into, difficulty by family, unclassified rate | Per cohort |

**The world pack**, in a form a script can read:

| Part | Holds | Used for |
|---|---|---|
| `world.metrics` | Per metric: Glossary text, unit, tolerance class, tables, and a reference query with named switch slots | A trap can be chosen only for a metric whose query has its slot |
| `world.tables` | Role (fact, dimension, reference, tracking, export), grain, key, personal columns, time zone of timestamps, internal-account marker | Preconditions of the traps; the table dial |
| `world.calendar`, `world.events` | Seasons; dated business events (a price change, a launch, a migration), also for the hidden future | TR33, TR37, families F06 and F13 |
| `world.people` | Requesters, manager, buddy, data owner, finance, legal, by level, with what each may say at each degree of hiddenness | Stakeholders, hints, the data-owner dial |

### 9.2 The builders, in this order

| # | Build | Needed for | Fallback |
|---|---|---|---|
| 1 | Rules as data: a task spec store, and a rule engine that reads rule instances from a spec instead of code per task. The evidence fields of section 3.5 | Everything | None. Without it nothing can be generated |
| 2 | Key-numbers block on every deliverable; the query log; server re-run of attached queries (section 3.2) | Evidence sources A, B and C | Numbers parsed from the text as today; students attach saved results by hand |
| 3 | Text check (source H): one AI call that returns which items of a fixed list a text contains, with the quoted span | Rule templates with source H | Four fixed reply options, weight 1.5 |
| 4 | Seeded world generator: a timeline 24 months ahead that can be extended from the same seed, shadow columns, ledger, visible cut per snapshot date, files per student | Own numbers per student; planting | A pool of 20 seeds used in turn. Numbers repeat for 1 student in 20; the signature rule still holds |
| 5 | Truth runner on a server DuckDB: build the queries, run every switch combination, oracle check, distance check | Answer keys | None |
| 6 | Golden specs and the regression harness (section 5.7) | Proof that 1 to 5 work | None |
| 7 | Promotion engine: windows, criteria, decision record, next-task request, replay (section 4.10) | Moving up by skill | Until it exists, the mentor decides from the level scores and the criteria table |
| 8 | Composer, libraries as files, signature registry, space report | Generated tasks | A list of compositions written by hand per family |
| 9 | Planter at issue time, data files per task, wiki pages per student | Tasks that depend on how the student did | Compose a student's whole path of 20 tasks at enrolment and plant it all then, and more if the student needs them; promotion picks among prepared tasks |
| 10 | AI author and the text gates (G6, G9) | Stories that differ | Story templates with slots, written by the content expert per family |
| 11 | Solver gates (G4, G5) with scripted colleagues | Trust in tasks nobody read | Run them on 1 task in 5 and on every probation task |
| 12 | "My tiles": a tile is a set of picks over a saved result (source result, grain column, filter columns, value, chart type, title, definition). The browser computes it; rules compare it with a truth series under each filter | Families F15 (from level 4), F18, F09 | None; this replaces a full dashboard builder |
| 13 | "Models and tests" (a saved query marked as a view; a test is a saved query that must return 0 rows), saved-query parameters, a data refresh on the clock | Families F09 and F14 at level 5 | SQL attached to the deliverable; incidents delivered as replacement tables swapped in on the clock |
| 14 | Candidates made in the background while the student works on the current task | No waiting between tasks | Generate at night; the next assignment "arrives tomorrow morning" |
| 15 | Expert console: review, the unclassified queue, library statistics | The content expert's weekly work | A spreadsheet export |

- **A sensible first version** is items 1 to 10 with the 10 families that have a full example: per-student seeds,
  script-built answer keys, AI-written text, all script gates, promotion by criteria. It carries about 70 students.
  Items 12 and 13 must be built before the first student reaches level 5: F09 needs both and is the only "runs
  again" family. F09 is not issued until both exist.
- **A first slice (the hackathon)** is items 1, 2, 4, 5 and 6 on one family (F04 or F01): two students, two seeds,
  two trap sets, both scored by rules read from the task spec. The truth runner is an offline script and the
  data files are prebuilt, so the slice needs no server.
- **Later:** the eight families without a full example; an AI author that drafts new subjects, measure blocks and
  trap types, each on probation after the content expert approves it; measured difficulty; a second world.

## 10. Assumptions and open decisions

**Assumed**

1. Nothing here has been run on data. Sizes, reject rates, trap-set counts and costs are estimates. The promotion
   bars and all weights are reasoned, not calibrated. Before students see them, 3 to 5 working analysts and 3 to 5
   students play each level (section 4.10).
2. A student does 12 to 20 tasks (strong 12, typical about 19, a weak student up to 30), in a cohort of up to 200.
3. The live system was read only up to onboarding. Level 3's wording and timing come from SYSTEM.md.
4. The assistant does not run queries on the student's data.
5. Column names in the examples are assumed where PLAN.md does not give them.

**Product decisions (yours)**

1. **Where "job-ready" sits.** Here it is the end of level 5, which PLAN.md calls Senior Analyst. Many juniors are
   hired at what is here level 4.
2. **Is "same family, same subject, same traps, other numbers and other words" a repeat?** I said yes. If other
   numbers are enough, the libraries can be about five times smaller.
3. **Placement.** Does every student take the placement task, or do students from level 2 start level 3 directly?
   Where does a student below the floor go?
4. **May "Do" mode be switched off in some tasks?** The own-work SQL check (L3 in section 4.3) needs it.
5. **May students see the criteria and their status per skill?** I assumed yes; they do not see which traps come next.
6. **Should a missed trap be told to the student when the task closes?** I assumed yes; later tasks build on it.
7. **The mentor's part.** The job-ready label needs a 20-minute conversation per student. If mentors cannot give
   it, the confirmation becomes a click.
8. **Limits.** Is there a cap on tasks per student? What may one issued task cost (target: under $4, which is
   about $50 to $80 per student)?
9. **Students who already played the hand-written level 3:** does their evidence count once the hard-skill rules
   are re-run on their sessions?

**Decisions for the team**

10. **Per-student data** instead of one shared dataset (section 8). Without it, numbers can be copied between students.
11. **The calendar jumps weeks between tasks**, so a student ends between autumn 2027 and early 2029, a weak
    student later. The data design needs it.
12. **Basil's size:** 45,000 subscribers (PLAN.md) or several thousand (the live wiki). Most trap sizes are shares
    of the seed. TR46 and TR38 need absolute counts, so the small Basil loses TR46.
13. **New facts for Basil.** Four traps need things Basil does not have today: timestamps in UTC and a
    Sunday-to-Saturday business week (TR04), an internal-account marker (TR20), a wiki changelog of definitions
    (TR32), a margin note at level 5 (TR30). Add them, or leave these traps for a second world.
14. **The soft-rule removals at level 3** (section 7.2) change existing scores.
15. **In the first version the AI writes words and never SQL.** Is that close enough to "rules and examples", or
    should the AI also draft new families from the start, with the content expert approving each?
16. **Cohort size and date.** The first version carries about 70 students. The gap to 200 is content work: eight
    families and ten subjects per family. Level 3 stays the tight level: 35 subjects per family give room in the
    worst case too (section 5.5).

**Content decisions (yours as the data expert)**

17. **Examples for the eight families without one.** F12, F13 and F17 have nothing; F11, F14, F15, F16 and F18
    borrow one step of an example. The generator needs one worked example each. Do you write them, or approve drafts?
18. **Level 3 core skills.** SQL, data quality and metrics are core; the other four are supporting. If modeling or
    root cause should be core at level 3, level 3 needs more families for them.
19. **Statistics without Python.** Is an interval for two rates, computed in SQL and scored under business metrics,
    what you want from a junior? The alternative is to keep only "a low and a high value".
20. **F09 (the recurring pack) at level 4.** I allowed a monthly pack with one incident and one review. Should
    "nobody checks it" stay a level 5 experience only?
21. **Fingerprint scores.** A main trap missed scores 0.1, or 0 when it flips the decision or at level 5. Is 0 at
    level 5 too harsh?
22. **Real or artifact in F02.** I set half of the "explain a move" tasks to a real cause and half to a data
    artifact. Is that the mix you see in real work?
23. **Your hours.** About 20 for probation review before the first cohort, then 4 to 6 a week.
24. **Who calibrates:** which analysts play the levels, and who may change the criteria afterwards.
