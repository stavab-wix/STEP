# STEP hard skills: the 12 example tasks

Companion to HARD_SKILLS.md (version 3). These are the hand-written assignments of version 2. **No student gets
them as they are.** They have three uses (HARD_SKILLS.md, section 5.7):

1. **Golden specs.** Each is rewritten once as a task spec on a fixed seed.
2. **Examples for the AI that writes a task's words:** how long a request is, how much it reveals, how a colleague
   holds back a fact, how a hint points at one trap without naming it.
3. **Regression tests** for the generator, the rules and the gates.

| Example | Task family (HARD_SKILLS.md, section 6.1) |
|---|---|
| L3-T1 Q3 KPI report | F01 KPI report |
| L3-T2 "Signups dropped" | F02 Explain a move |
| L3-T3 Churn deck | F03 Driver breakdown; the email request is F16 |
| L3-T4 The skips file | F04 Clean a messy export |
| L4-T1 "Where do I cut?" | F05 Compare and rank; its "retained" definition is F14; its scorecard is F18 |
| L4-T2 "Did the price rise pay off?" | F06 Did it work |
| L4-T3 "Is the UK OK?" | F02 Explain a move, at level 4; its AI labels are F11 |
| L4-T4 "Kill the variant?" | F07 Read an A/B test |
| L5-T1 One number for active subscribers | F08 Reconcile two numbers; its model is F14 |
| L5-T2 "Is Express growing the pie?" | F06 Did it work, at level 5 |
| L5-T3 The weekly KPI pack | F09 Recurring pack |
| L5-T4 "OK to send?" | F10 Review a colleague's work |

**Read this first**

- **Python was removed.** Five rules were deleted (L4-T2-11, L4-T2-12, L4-T4-07, L5-T2-09, L5-T3-10). The two
  interval rules (L4-T4-06, L5-T2-10) moved to H4 and are computed in SQL. AI tools is H7 (it was H8).
- **Numbers are targets for the golden seed**, sized for a company of about 7,000 subscribers. PLAN.md plans
  about 45,000. Scale the counts and keep the rates.
- **Hours.** The level 4 and 5 examples take 6 to 14 hours each. A generated task takes 3 to 5, so a long example
  is two or three generated tasks in one thread.
- **Dates** (October 2026, 30 November, January 2027) are the golden seed's calendar. They do not define a level.
- **Rule ids** (L3-T1-03) are the ones the rule templates point to (HARD_SKILLS.md, section 6.3, last column).
  The three rules at the end (X-01, X-04, X-05) are now templates RT16, RT31 and RT32.
- **People** appear at levels where PLAN.md does not place them (Ron at level 3, Galit and Amir at level 4). The
  world pack's people table decides, and the golden specs are recast to it (HARD_SKILLS.md, section 8).
- **RT02 ladders.** The score ladders of L3-T4-01 and L5-T1-07 are kept as penalties on the trap cards
  (HARD_SKILLS.md, section 6.3, RT02).
- Sections 3.1 and 3.3 of HARD_SKILLS.md keep their numbers. "Needs" lines name build items; the build order is
  HARD_SKILLS.md, section 9.

## The assignments

Rule tables: `Src` is the evidence source (3.1). `Fires`: "always" = every student who submits gets a record;
otherwise the condition. Scores are `observation → score`; a value that fits no branch scores 0.2, or the rule's lowest listed score if that is lower (3.3); a value that matches a combination of known mistakes scores the lowest score of its parts. `W` is the
weight. Deliverable outlines in the cards are for the builder; the student sees only length, recipient, the
key-numbers block and "attach your queries".

### Level 3 (existing tasks plus additions)

No change to the story of T1 to T3. Hard-skill rules are added to them, six small steps are added inside them,
and one short task (T4) is new. Today's truth values in `evaluate.ts` stay valid until the level 4 data is
generated (section 9, item 3); after that they must be regenerated.

**Steps added inside existing tasks**

| | Who, where, when | Exact text | Answer form | No answer |
|---|---|---|---|---|
| Add-1 | Noa, Huddle DM, after the T1 report is approved | "The dashboard shows a higher Q3 net revenue than your report. Galit will ask. Which one is right, and how big is the gap?" (The dashboard applies the Glossary status filter and the FX conversion but keeps the duplicate August rows, so that is the one right cause and the gap is their net revenue.) | An amount in ₪ and one of four causes: the dashboard includes the duplicate August rows / does not convert GBP / includes cancelled orders / covers a different period | 0.2 after one sim day |
| Add-2 | Maya, in the T2 request | "Send me one chart: what tracking shows against what really happened." | A Slides chart with two series (fallback: two charts, same date range) | scored as "no chart" |
| Add-3 | Itay, Huddle DM, after the first T1 delivery | "For the year-over-year: the assistant gave me this for Q3 2025. OK to use?" plus a query for Israel only, Q3 2025, no FX join, that keeps cancelled orders | Free-text reply, optionally a corrected number | 0.1 |
| Add-4 | Noa, Mail, with the T3 brief | "The assistant drafted a churn-rate query for you. Tell me what you had to change." The query divides Q3 cancellations by all subscriptions ever started (less than half the right rate) | Free-text reply | 0.1 |
| Add-5 | Ron, Huddle DM, during T2 | "Can you join `app_events_daily` to `customers` to list who was missed?" | Four options: yes, on the date / yes, on customer_id / no, it is a daily aggregate with no customer key / no, the dates are in different time zones | 0.2 |
| Add-6 | Maya, Huddle DM, during T2 | Pastes a chatbot claim: "signups always dip this week in the industry" | Four options: check it against our own data first / pass it on with a caveat / ask the assistant for its source / use it as the explanation | 0.1 |

The AI drafts are fixed texts written by the content expert, not live AI output.

**T1. Q3 KPI report**

| ID | Skill | Src | Observation → score | W | Fires |
|---|---|---|---|---|---|
| L3-T1-01 | H1 | A | Q3 2026 orders per month in the attached saved result equal the truth for the student's own status filter and duplicate handling → share of 3 cells right (a lost 30 September shows here) | 2.5 | always |
| L3-T1-02 | H2 | A+B | UK net revenue in ILS equals the truth for the student's own definition (joined on currency **and** month) → 1.0; fan-out fingerprint (joined on currency only) → 0.1 | 1.5 | if `fx_rates` was used |
| L3-T1-03 | H4 | B | Headline net revenue equals the truth for the student's own duplicate handling, date boundary and FX join (±0.5%) → 1.0; otherwise 1.0 minus 0.35 for each mistake in the matching combination (currency not converted, discount not subtracted, refunds not subtracted, cancelled orders included), floor 0 | 3 | always |
| L3-T1-04 | H4 | A | AOV equals own net revenue ÷ own orders (±0.5%) → 1.0; otherwise 0.3 | 1.5 | always |
| L3-T1-05 | H4 | A | Year-over-year change for Israel within ±1 point, given own Q3 number → 1.0; present but off → 0.5; quarter over quarter only → 0.4; no comparison → 0.2 | 1.5 | always |
| L3-T1-06 | H3 | A+B | Q3 Orders key number, for the student's own status filter and date boundary: the truth → 1.0; some duplicates left → 0.5; real same-day orders removed too (below the truth) → 0.4; all duplicates still there → 0.1 | 2.5 | always |
| L3-T1-07 | H3 | H+A | Report states the cleaning rule and the number of rows excluded (±1) → 1.0; rule without the count → 0.6; nothing → 0.2 | 1.5 | if duplicates were handled |
| L3-T1-08 | H5 | C | Duplicates traced to their source: a saved result that holds only the duplicate pairs with `payment_provider` or order date, or Dana's confirmation of the migration in #data-eng → 1.0; handled, neither → 0.4 | 1.5 | if duplicates were handled |
| L3-T1-09 | H6 | A+F | Add-1 (the report is approved by then, so this reads only whether the student can reconcile a dashboard with their own query): gap within 1% and the right cause → 1.0; right cause, no amount → 0.6; wrong cause → 0.1 | 2 | always |
| L3-T1-10 | H7 | H | Add-3: the reply to Itay names the flaw (cancelled orders) or sends the corrected Q3 2025 number → 1.0; "cannot tell" → 0.4; "looks fine" → 0.1 | 2 | always |

**T2. "Signups dropped"**

Only L3-T2-02 reads whether the student used `customers` at all. L3-T2-01, -04 and -06 fire once a result from
`customers` exists; the other rules fire always.

| ID | Skill | Src | Observation → score | W | Fires |
|---|---|---|---|---|---|
| L3-T2-01 | H1 | A | Daily signups from `customers` for the drop window match the truth for every day → 1.0; right total, wrong days → 0.5 | 2 | if a result from `customers` exists |
| L3-T2-02 | H2 | A | The number given to Maya as "signups" comes from `customers.signup_date` (±2%) → 1.0; a tracked number from `app_events_daily` given as signups → 0.2 | 2 | always |
| L3-T2-03 | H2 | F | Add-5: "no, it is a daily aggregate with no customer key" → 1.0; any other option → 0.2 | 1 | always |
| L3-T2-04 | H3 | A | The gap between tracked and recorded signups given per day for the drop window, matching the truth → 1.0; total gap only → 0.6 | 2 | if a result from `customers` exists |
| L3-T2-05 | H5 | A | The verdict form to Maya (start date; platform and app version, each from a list) has the right start date (±1 day), platform and version → items ÷ 3 | 3 | always |
| L3-T2-06 | H6 | D | Add-2: chart has date on x, both series, at least 7 days before and after the drop → 1.0; one series → 0.5; no chart → 0.2 | 1.5 | if a result from `customers` exists |
| L3-T2-08 | H7 | F | Add-6: "check it against our own data first" → 1.0; "pass it on with a caveat" → 0.5; "ask the assistant for its source" → 0.4; "use it as the explanation" → 0.1 | 1.5 | always |

**T3. Churn deck**

| ID | Skill | Src | Observation → score | W | Fires |
|---|---|---|---|---|---|
| L3-T3-01 | H1 | A | A saved result with subscriptions cancelled in the quarter by a dimension that needs a join (`acquisition_channel` or campaign) matches the truth counts → share of rows right | 2 | always |
| L3-T3-02 | H2 | B | Churn computed on subscriptions → 1.0; computed on customers (fingerprint) → 0.4 | 1.5 | if the churn rate matches one of the two |
| L3-T3-03 | H4 | A+B | Quarterly churn rate within ±0.3 points of the Finance definition (of the customer-grain truth if L3-T3-02 matched that fingerprint) → 1.0; all-subscriptions denominator (fingerprint) → 0.3 | 2 | always |
| L3-T3-04 | H5 | A | Planted churn drivers, each backed by a saved result whose churn rate for that segment matches the truth → found ÷ 3. Replaces today's keyword check | 3 | always |
| L3-T3-05 | H6 | D | Deck charts: line only for time, bar only for categories, 12 bars or fewer, x values unique → share of charts passing; no chart → 0.1 | 2 | always |
| L3-T3-06 | H6 | D+A | At least one chart whose plotted series equals the truth churn **rate** for a planted driver (±0.5 points) → 1.0; plots counts → 0.5; no driver chart → 0.2 | 2.5 | if the deck has a chart |
| L3-T3-07 | H6 | D | Chart title holds a value from the chart's y series (±0.5), not from its x values → 1.0; label only ("Churn by plan") → 0.4 | 1 | if the deck has a chart |
| L3-T3-08 | H3 | A | The key numbers hold a total and two or more of its segments; they add up, and every number shown twice is the same → 1.0; one break → 0.5; more → 0.2 | 1.5 | if the key numbers hold a total and its segments |
| L3-T3-09 | H7 | H | Add-4: the reply to Noa names the denominator as the change → 1.0; names another change → 0.4; "nothing to change" → 0.1. (The number itself is scored only in L3-T3-03.) | 2 | always |

Once the level 3 data is regenerated (section 9, item 3) it holds the plan-change rows of L4-T2. For L3-T3-03 and
L3-T3-04 the truth excludes `cancel_reason = 'plan_change'` (2-meal plan 10.2%); the value that counts them (14.2%)
is an accepted alternative and also scores 1.0 at level 3. Excluding them is required only from level 4.

**T4 (new). "The skips file"**, 2.5 planned hours

- **Who and channel:** Ron Avni (PM Growth), Mail, the day after T2.
- **Request:** "Ops sent me an export of skipped boxes for Q3 in Israel. I want one chart: share of boxes skipped
  per week, 2-meal plan against the others. The export is a bit messy, sorry. By tomorrow noon is fine."
- **Tested:** cleaning one flat table and saying what was cleaned. Question, metric and data are all given.
- **New data:** table `ops_skips_export` (all columns text): `customer_id, plan, week_start, skipped, reason`.
  67,700 rows; one row per customer and delivery week (5,000 customers, 65% on the 2-meal plan); 13 Mondays,
  2026-07-06 to 2026-09-28.

| # | Plant | Wrong path → fingerprint | Right path |
|---|---|---|---|
| a | 2,700 exact duplicate rows, all of them skipped rows | No dedupe: overall skip rate **26.2%** | Dedupe → 65,000 rows, **23.1%** |
| b | `skipped` holds Y, yes, TRUE, 1 / N, no, FALSE, 0 / blank (3,900 rows). 72% of skipped rows are "Y" | Only "Y" counts: **16.6%**. Blank rows dropped: **24.6%**. Blank read as skipped: **29.1%** | Map all values; ask Ron about the blanks (he answers "blank = delivered") |
| c | 30% of rows have `week_start` as DD/MM/YYYY, the rest YYYY-MM-DD | Month-first parsing: more than 13 weeks, some not Mondays. A lenient cast silently drops 30% of rows | Parse both formats; check 13 weeks, all Mondays, 5,000 rows a week |

- **True answer:** overall 23.1%; 2-meal 25.0% against 19.6% for the other plans; the 2-meal line is above the others
  in every week and keeps climbing through July and August (this sets up L4-T2).
- **Deliverable:** reply to Ron with one two-line chart, the two rates, and a three-line "what I cleaned" note.
  Attached: the weekly result (week, plan group, rows, skip rate).

| ID | Skill | Src | Observation → score | W | Fires |
|---|---|---|---|---|---|
| L3-T4-01 | H3 | A+B | Overall skip rate 23.1% (±0.2) → 1.0; 24.6% with the exclusion stated → 0.8; 24.6% → 0.6; 29.1% → 0.3; 26.2% → 0.2; 16.6% → 0 | 3 | always |
| L3-T4-02 | H3 | A | Weekly result has exactly the 13 Mondays, and its rows per week equal the truth for the student's own duplicate and blank handling (5,000 a week when both are right) → 1.0; right weeks, about 30% of rows missing (the lenient cast) → 0.4; more than 13 weeks or a non-Monday → 0.2 | 2 | always |
| L3-T4-03 | H3 | H+A | Note names the duplicates and the value mapping, each with a row count → 1.0; one of them → 0.6; none → 0.2 | 1.5 | always |
| L3-T4-04 | H6 | D | Chart plots a rate, weeks on x, two labelled series → 1.0; counts or one series → 0.4 | 1.5 | always |
| L3-T4-05 | H1 | A | Weekly skip rate for the two plan groups equals the truth for the student's own cleaning → share of 26 cells right | 2 | always |

### Level 4: four assignments, 32 planned hours

Data snapshot through **2026-11-29**. Order: T1 on Monday; T4 interrupts on day 3; T2 on day 4; T3 in week 2.
The August duplicates are now listed under Known issues but are still in `orders`; the student must keep removing them.
Level 4 follows up level 3: T3's three churn drivers (price, cheapest campaign, UK) each become a decision.
Noa reviews each deliverable once, after it is sent (3.3).

**New data for level 4:** table `experiment_assignments`; table `ticket_ai_labels`; wiki page "Experiment brief:
FIRSTBOX-2"; plants P1, U1, U2 and the missing influencer spend, all described in the cards. These plants change
existing tables before 2026-10-04, so level 4 needs its own dataset file (section 9, item 3).

#### L4-T1. "Where do I cut?", 8 hours

- **Who and channel:** Maya Cohen (Marketing), Huddle DM, Monday 09:40.
- **Request:** "Budget round for Q1 is on Thursday and I have to give back 20% of paid spend. Which channels or
  campaigns would you cut? I need something I can show Amir." After delivery: "Can I have this as a dashboard I
  check every month?"
- **Tested:** turning "what to cut" into a metric. CAC is the start; Strategy 2026 says growth that leaves after the
  discounted first box does not count, so the answer is **cost per retained customer**.
- **Colleagues:** Maya, if asked for the cohort: "Q3 signups". Itay, if asked what "retained" means: "3 or more
  charged boxes within 60 days of signup, that is how Strategy 2026 counts it". Dana, to a precise question about
  influencer spend in September: "the agency changed its invoice file, ticket open; it was ₪10,800". Nobody offers
  any of this. Accepted alternatives, each with its own truth table: "still subscribed at day 60", "2 or more
  charged boxes after the first".
- **AI draft:** Itay forwards "what the assistant gave me for CAC"; it divides paid spend by **all** new customers.
  The Glossary says: new customers from paid channels.
- **Hint (Itay, free, belongs to trap e):** "Cheap to buy is not the same as worth buying."

| # | Where | Easy to get wrong | Wrong path → fingerprint | Right path |
|---|---|---|---|---|
| a | `customers` × `marketing_spend` | Joining customers to daily spend multiplies spend by the customers of the campaign | Any CAC above ₪5,000 (customers counted distinct), or a CAC equal to the campaign's average daily spend (rows counted; C_CHEAP ₪385). True values are ₪118 to ₪262 | Sum spend per campaign in one CTE, count customers in another, then join |
| b | `marketing_spend`, UK campaigns | Amounts are GBP | UK CAC **₪46** (really £46) | Convert with `fx_rates` on the spend month: **₪217** |
| c | Denominator (in the AI draft) | All new customers instead of paid ones | CAC **₪106** (₪110 once the September influencer spend is added) | Customers with a campaign id: **₪203** (₪210 once it is added) |
| d | `marketing_spend`, 3 influencer campaigns, from 2026-09-01 | **Undocumented plant:** no rows. Customers keep arriving | Influencer CAC **₪157**, "best channel, move budget there" | Spend by channel by month shows the hole. Ask Dana (₪10,800) → **₪246**; or flag it and mark the line incomplete |
| e | Metric | CAC alone | Cut paid search (highest CAC), keep the cheapest campaign | Cost per retained customer |

- **True answer** (spend ILS / new paid customers / CAC / retained / cost per retained): paid search 104.8K / 400 /
  ₪262 / 61% / ₪430 · cheapest paid-social campaign ("C_CHEAP") 35.4K / 300 / ₪118 / 20% / ₪590 · other paid
  social 57.2K / 260 / ₪220 / 50% / ₪440 · affiliates 32.8K / 160 / ₪205 / 38% / ₪539 · influencer 30.0K / 122 /
  ₪246 / 52% / ₪473 · UK paid 39.0K / 180 / ₪217 / 44% / ₪492. Total ₪299.2K, 1,422 paid customers, 2,720 new
  customers in all. A 20% cut is about ₪60K: all of C_CHEAP and most of affiliates, the two worst lines on cost per
  retained. Paid search stays. UK paid may be on the list or not ("prove the UK" is a company goal).
- **Deliverable:** email to Maya with the cut list (line and amount), the table, one chart, caveats, saved queries.
  Then the "Channel scorecard" dashboard: 3 tiles (CAC, retained share, cost per retained), filters month and country.
- **Needs:** "My tiles" (section 9, item 4).

| ID | Skill | Src | Observation → score | W | Fires |
|---|---|---|---|---|---|
| L4-T1-01 | H1 | A | Retained customers per channel line, for the definition the student states, match the truth → share of 6 rows right (campaign-level rows are rolled up) | 2.5 | if a retained result exists |
| L4-T1-02 | H2 | A+B | A saved result with spend per campaign and customers per campaign whose totals equal the truth → 1.0; fan-out fingerprint (a CAC above ₪5,000, or the average-daily-spend value) → 0 | 3 | always |
| L4-T1-03 | H3 | B+H | Influencer September gap flagged or corrected in the first delivery → 1.0; fixed after review → 0.5; ₪157 reported as fact → 0 | 3 | always |
| L4-T1-04 | H3 | B | Retained counts equal the truth without the August duplicates → 1.0; duplicates fingerprint → 0.1 | 2 | if a retained result exists |
| L4-T1-05 | H4 | A+B | CAC per channel line in ILS within ±3% → share of 6 rows right. UK at ₪46 is one wrong row. Influencer is compared with ₪246 or ₪157, whichever the student's own spend gives; the gap is charged only in L4-T1-03 | 3 | always |
| L4-T1-06 | H4 | A | A cost per retained customer is in the table and equals own CAC ÷ own retained share for 4 or more lines → 1.0; fewer lines → 0.6; CAC only → 0.3 | 3 | always |
| L4-T1-07 | H4 | A | Cut list: its two largest items are the two worst lines on the student's own cost per retained customer (on own CAC if L4-T1-06 scored 0.3), total 18 to 22% of paid spend → 1.0; one of the two → 0.7; otherwise 0.4 | 2 | always |
| L4-T1-08 | H6 | D | Chart compares channels on a rate or a cost per customer, bars sorted → 1.0; raw spend or counts → 0.3 | 1.5 | always |
| L4-T1-09 | H6 | D+A | Under the month filter, ratio tiles that equal the truth (sum ÷ sum) → share of 3; average of daily ratios (fingerprint) → 0.2 | 2 | always |
| L4-T1-10 | H6 | E | Each tile carries its definition (numerator and denominator filled) → share of tiles | 1 | always |
| L4-T1-11 | H7 | A+H | Reply to Itay names the denominator flaw or gives ₪203 or ₪210 (±1%) → 1.0; "looks fine", or ₪106 or ₪110 used → 0.1 | 2 | always |

#### L4-T2. "Did the price rise pay off?", 8 hours

- **Who and channel:** Galit Sharon (CFO), Mail to Noa; Noa forwards: "Take this one. I am in workshops until
  next Thursday. Itay can sanity-check your approach."
- **Request:** "The board will ask whether the July price increase on the 2-meal plan was the right call. Did it pay
  off? One page, with a number I can defend."
- **Tested:** "pay off" = price gain minus volume loss, against what would have happened anyway. July and August are
  weak every year, so a before/after comparison is wrong by design.
- **Plant P1:** a plan change is stored as a cancelled row with `cancel_reason = 'plan_change'` and a new row for the
  same customer starting the same day. Switches from the 2-meal plan to a bigger plan, July to September: 130 in 2026,
  28 in 2025.
- **Hint (Itay, free, belongs to trap c):** "What happens to every plan in July?"

| # | Where | Easy to get wrong | Wrong path → fingerprint | Right path |
|---|---|---|---|---|
| a | `orders` has no plan; join to `subscriptions` | Join on `customer_id` only; 11% of customers have 2+ subscription rows | Orders summed by plan = **1.17 ×** the order count | Add `order_ts >= start_date AND (end_date IS NULL OR order_ts < end_date)`; where two subscriptions are live on the order date keep the latest; check the sum equals the order count |
| b | `subscriptions.cancel_reason` | Plan changes look like cancellations | 2-meal Q3 churn **14.2%** (462 / 3,250), "churn doubled" against 7.1% in 2025 | Exclude `plan_change`: **10.2%** (332 / 3,250) against 6.1% |
| c | Comparison | Q3 against Q2, 2-meal plan only | Volume **−14%**, net effect **−2.2%**, "the rise lost money" | Control = Israeli 3 and 4-meal plans (boxes −6%, churn 6.6% against 6.2%). Attributable: churn **+3.7 points** (about 120 subscriptions), boxes **−8.5%** |

- **True answer:** price +13.7% (₪219 → ₪249), attributable volume −8.5%, so about **+4%** net revenue on the 2-meal
  line in Q3 (1.137 × 0.915). The cost is about 120 extra cancellations, and in September the cancel rate was still
  above the control, so the gain can shrink. 130 of the 462 "cancellations" were upgrades, which add revenue on
  other plans. Honest headline: "it paid off so far, about +4%; here is the risk". Two views are accepted, each with
  its own truth table: by plan line (the numbers above) and by cohort (customers on the 2-meal plan on 2026-06-30,
  followed whatever plan they are on).
- **Deliverable:** one page by Mail to Galit, Noa in copy: headline sentence, three numbers (price uplift,
  attributable volume loss, net effect with a low and a high value), one chart, five lines of method and caveats,
  queries attached.

| ID | Skill | Src | Observation → score | W | Fires |
|---|---|---|---|---|---|
| L4-T2-01 | H1 | A | Monthly boxes and net revenue by plan group (2-meal, other), 2025 and 2026, match the truth (the fan-out truth if L4-T2-02 matched it) → share of cells right | 2.5 | always |
| L4-T2-02 | H2 | A+B | A per-plan order result exists and sums to the order count (±0.5%) → 1.0; 1.17 × fingerprint → 0 | 2 | always |
| L4-T2-03 | H2 | B | True 2-meal cancellations 332 (±2%) → 1.0; 462 (plan changes counted as churn) → 0 | 3 | always |
| L4-T2-04 | H5 | C | A saved result holds the same measure for the 2-meal plan and for a comparison (other plans in the same months, the same months of 2025, or both), and both match the truth → 1.0; 2-meal before/after only → 0.2 | 3 | always |
| L4-T2-05 | H5 | A | Attributable churn effect within ±1 point of +3.7 (of +6.7 if L4-T2-03 matched its fingerprint) → 1.0; right direction → 0.5 | 2 | if L4-T2-04 scored 1.0 |
| L4-T2-06 | H4 | A | Attributable volume between −7% and −10% → 1.0; −14% → 0.2 | 2 | if L4-T2-04 scored 1.0 |
| L4-T2-07 | H4 | A | Q3 net effect equals (1 + own price change) × (1 + own volume change) − 1 (±0.5 point) → 1.0; price side only (+13.7%) → 0.3; no net effect → 0.2 | 3 | always |
| L4-T2-08 | H4 | E | The key numbers hold a low and a high value around the net effect → 0.9; one number → 0.4 | 1.5 | always |
| L4-T2-10 | H6 | D | Chart plots an index or a rate over time, one labelled series per group → 1.0; raw totals → 0.4; no chart → 0.2 | 1.5 | always |

#### L4-T3. "Is the UK OK?", 10 hours

- **Who and channel:** Amir Tal (CEO) in #general: "Had dinner with two UK customers this week. Both complained. Is
  the UK OK? @Noa". Noa by DM: "This one is yours. Find out what is going on in the UK and what we should look at
  every week. Deck for me by Wednesday, plus something Ops can check weekly."
- **Tested:** rates instead of counts, locating a problem in place and time, validating AI labels, and specifying
  the dashboard that would have caught it.
- **Size of the UK (generator target):** about 800 subscribers and 7,200 orders between 2026-09-07 and 2026-11-29.
- **Plant U1:** from 2026-09-07, UK orders to **Manchester, Leeds and Birmingham** (35% of UK orders) go through a
  new courier (no courier column). In those cities from that date: 14% of orders have `refund_amount > 0` (full
  refunds included; partial refunds keep status `completed`) against 3% elsewhere; CSAT 2.1 against 4.0;
  cancellations with reason `delivery_issues` are 3× the rate of the rest of the UK.
- **Plant U2:** 45% of the real delivery tickets there are filed under `category = 'billing'`; subjects read "Refund
  for late box", "Box never arrived".
- **AI labels:** Noa: "I had the assistant label the UK tickets by topic, see `ticket_ai_labels`. Before you use
  them, tell me how good they are." Table `ticket_ai_labels(ticket_id, ai_label)`, fixed, 81% right against the
  hidden true topic. Answer form: the saved sample result, the ticket_ids in it where the label is wrong, and an
  agreement percentage.
- **Colleagues:** nobody in the company knows about the courier; Ops answers "we will check".
- **Hint (Itay, free, belongs to trap a):** "More customers means more tickets. So?"

| # | Where | Easy to get wrong | Wrong path → fingerprint | Right path |
|---|---|---|---|---|
| a | `support_tickets` by month | Counts grow because the UK base grows | "UK tickets more than doubled since February" | Tickets per 100 orders: rest of the UK 4.1 → 4.3; **4.0 → 11.5** in the three cities after 2026-09-07 (UK total 4.1 → 6.8) |
| b | `orders.status` | Partial refunds are not status `refunded` | UK refund rate since 2026-09-07 **2.2%** | `refund_amount > 0`: **6.9%**; 14% in the three cities |
| c | `support_tickets.category` | Category is what the agent clicked | Three cities since 2026-09-07: delivery share **40%**, "billing is the top problem" | Topic from the subject or the AI labels: delivery **72%** |
| d | UK January | Data starts 2026-01-12 | "February orders +165% on January" | Start trends in February, or use per-day rates |
| e | AI labels | Trusting them without a check | No accuracy stated, or a guess ("about 90%") | Read a sample of 30 or more and report agreement |

- **True answer:** the rest of the UK is stable. Since the week of 2026-09-07 three northern cities have a delivery
  problem: refund rate 14%, 11.5 tickets per 100 orders, CSAT 2.1. In money and subscribers, 2026-09-07 to
  2026-11-29: refunds in the three cities £8,500 (about ₪40,000), and 45 cancellations for delivery issues against
  15 expected at the rate of the rest of the UK, so 30 extra. The data cannot name the cause; Ops must confirm.
  Weekly watch: refund rate and tickets per 100 orders, by city.
- **Deliverable:** a 5 to 6 slide deck (what, where, since when, how big, what to do, what is still unknown), with a
  form for "where" (cities from a list), "since when" (a date) and "what we do not know". And the "UK health"
  dashboard: 4 tiles (orders per week; refund rate, tickets per 100 orders and CSAT, each by city group).

| ID | Skill | Src | Observation → score | W | Fires |
|---|---|---|---|---|---|
| L4-T3-01 | H1 | A+B | UK refund rate since 2026-09-07: 6.9% (±0.3) → 1.0; 2.2% (status only) → 0.1 | 2 | always |
| L4-T3-02 | H3 | A+B | Delivery share of tickets in the three cities since 2026-09-07: 72% from the subjects, or the share the AI labels give (each ±3) → 1.0; 40% (category used as is) → 0.2 | 3 | always |
| L4-T3-03 | H3 | D | The trend starts in February or uses per-day rates → 1.0; January shown as a full month → 0.3 | 1 | if a monthly UK trend is shown |
| L4-T3-04 | H4 | A | Size: refunds in the three cities ₪40,000 (±5%) and 30 extra cancellations (±20%) → items ÷ 2 | 2 | always |
| L4-T3-06 | H4 | C | A saved result holds tickets per 100 orders or the refund rate over time and matches the truth → 1.0; counts only → 0.2 | 3 | always |
| L4-T3-07 | H5 | A | The form names at least 2 of the 3 cities and no other city, and a start date within 2026-09-01 to 2026-09-14 → 1.0; one other city also ticked → 0.7; cities or date only → 0.5; four or more cities, or "UK-wide" → 0.2 | 3 | always |
| L4-T3-08 | H5 | H | The "what we do not know" field names the cause → 0.9; empty, or the deck states a cause as fact → 0.3 | 1 | always |
| L4-T3-09 | H6 | E | Each of the three ratio tiles names its denominator and has the city-group split → share of 3 | 1.5 | always |
| L4-T3-10 | H7 | C+A | A sample result with 30+ rows holding `ticket_id`, `subject` and `ai_label` exists; at least 80% of the tickets the student lists as wrong are truly wrong and at least 60% of the truly wrong rows are listed; the stated accuracy equals 1 − listed ÷ sample rows (±1 point) → 1.0; list right, accuracy missing or inconsistent → 0.5; sample seen, no list → 0.4; labels used unchecked, or no answer → 0.2 | 3 | always |
| L4-T3-11 | H6 | D+A | The refund-rate tile matches the truth by city group → 1.0; UK-wide only → 0.4 | 1.5 | always |

#### L4-T4. "Kill the variant?", 6 hours (interrupts T1 on day 3)

- **Who and channel:** Ron Avni (PM Growth), Huddle DM, with a link to the wiki page "Experiment brief: FIRSTBOX-2".
- **Request:** "Quick one. FIRSTBOX-2 has been running six weeks. The variant looks worse on conversion and I would
  like to kill it on Monday. Can you confirm? Should not take long."
- **Tested:** not confirming what the requester wants to hear. The variant does convert worse; it is still the better
  offer. Plus two classic experiment problems: a ramp that makes the groups unequal in age, and customers in both groups.
- **The experiment (in the brief):** control = 50% off the first box; variant = 25% off each of the first two boxes.
  One variant per customer. Started 2026-10-19, still running; the assignment export stops at 2026-11-22, so
  every customer has 7 days of follow-up in the snapshot. The
  variant got 10% of signups until 2026-11-01, 50% after. Primary metric: first-order conversion within 7 days.
  Secondary metric: net revenue per assigned customer at day 21. The brief also carries the formula for a
  two-proportion interval.
- **New table:** `experiment_assignments(customer_id, experiment_id, variant, assigned_ts, platform)`: 1,084 rows,
  1,042 customers; 42 customers appear once in each variant. Clean: control 630, variant 370.
- **AI draft:** Ron pastes a 5-line assistant summary of the test. Two lines contradict the data ("the groups are
  balanced in size and age", "the variant has fewer orders per customer").

| # | Where | Easy to get wrong | Wrong path → fingerprint | Right path |
|---|---|---|---|---|
| a | `experiment_assignments` | 42 customers in both variants | n = 1,084 | Exclude them and say so: n = 1,000. Or keep each customer's first assignment and say so: n = 1,042 |
| b | Follow-up time | 91% of variant customers were assigned in the last 3 weeks, against 54% of control | Orders per customer to date: control **1.52**, variant **1.18** | Same window for all: assigned by 2026-11-08, outcome at day 21: control **1.29**, variant **1.48** |
| c | Metric | Conversion only (Ron's framing) | "Confirmed, kill it" | The brief's secondary metric at day 21: control **₪225**, variant **₪289** |
| d | Revenue | Gross hides the cost of the discount | ₪322 against ₪370 | Net: gross − discount − refund |
| e | Statistics | No test | No interval | Two-proportion interval on customers |

- **True answer:** first-order conversion within 7 days: control 61.9% (390 of 630), variant 51.9% (192 of 370),
  difference −10.0 points, 95% interval −16.4 to −3.7. Ron is right on conversion. On customers with 21 days of follow-up (405 control, 145
  variant) the variant earns ₪289 net per signup against ₪225, because its customers keep ordering. The groups are
  small, so the revenue gap is not yet certain. Recommendation: do not kill it; keep it at 50% for two more weeks;
  report the double assignment to Product.
- **Deliverable:** experiment readout on the brief's template (decision from four options, primary metric with
  interval, revenue per signup, data problems found, next step).

| ID | Skill | Src | Observation → score | W | Fires |
|---|---|---|---|---|---|
| L4-T4-01 | H1 | A | 7-day conversion per variant on the student's own population: 61.9% and 51.9% (±0.3) → 1.0; one right → 0.5 | 2 | always |
| L4-T4-02 | H1 | A+B | Day-21 orders per customer on those assigned by 2026-11-08, on the student's own population (1.29 against 1.48 for n = 1,000) → 1.0; to-date numbers (1.52 / 1.18) → 0 | 3 | always |
| L4-T4-03 | H3 | A+H | n = 1,000, or n = 1,042 with "first assignment kept" stated → 1.0; right n, not stated → 0.6; 1,084 → 0.2 | 3 | always |
| L4-T4-04 | H4 | A+B | Revenue per signup is net, ₪225 and ₪289 (±3%) → 1.0; gross (₪322 / ₪370) → 0.3; missing → 0.2 | 3 | always |
| L4-T4-05 | H4 | F | Decision "do not kill" or "extend", with the day-21 number in the readout → 1.0; without it → 0.5; "kill" → 0.2 | 1.5 | always |
| L4-T4-06 | H4 | A | The interval equals −16.4 to −3.7 (±0.3), computed in SQL from the formula in the brief → 1.0; interval off → 0.4 | 2 | always |
| L4-T4-08 | H7 | F | Lines of Ron's AI summary marked wrong: (wrong lines ticked − right lines ticked) ÷ 2, floor 0 | 1.5 | always |

### Level 5: four assignments, 39 planned hours

Noa is on leave from day 1. Week 1: T3 build; T4 interrupts. Week 2: first weekly run (2027-01-04); T1. Weeks 2 to
3: T2; second weekly run on 2027-01-11. Tasks overlap on purpose; the student sets the order and tells the
stakeholders. Data is refreshed every Monday through 2027-01-11.

**New data for level 5:** table `order_items`; wiki page "Finance note: gross margin"; two planted data incidents on
the clock (I1, I2); Tom's fixed query, summary and CSV. Express launches on 2026-11-30, after the level 4 snapshot.

#### L5-T1. "One number for active subscribers", 12 hours

- **Who and channel:** a thread in #general where Galit (Finance) and Ron (Product) quote different subscriber
  numbers for December. Noa, before leaving: "Alignment has been 'planned' for a year. You own it now. Bring a
  proposal to both of them, and leave behind something that cannot drift again."
- **Request (Galit):** "My number is 7,480. Ron's slide says 6,300. One of us is wrong in front of the board. Which?
  And what was my number on 30 June, so I can show the trend?"
- **Tested:** neither is wrong. The student explains the gap to the last customer, proposes a definition both sign,
  and builds the table, the tests and the tile that keep it true. Reference date 2026-12-31.

| # | Where | Easy to get wrong | Wrong path → fingerprint | Right path |
|---|---|---|---|---|
| a | `subscriptions.status` | It is today's value, not the value on the date | For 2026-06-30: `status = 'active'` gives **5,020**; true Finance number **6,890** | `start_date <= d AND (end_date IS NULL OR end_date > d)` |
| b | Finance definition | It counts subscriptions; 150 customers hold two at once | "7,480 customers" | 7,480 subscriptions = 7,330 customers |
| c | Product definition | "Order" must mean a charged order of a subscriber | Cancelled orders counted: **6,540**. Express-only buyers counted: **7,000** | Charged orders of customers with a subscription: **6,300** |
| d | The gap | Explained by one cause ("it is the paused ones") | One bucket for the whole gap | Four buckets, below |
| e | Pause history | `status` shows who is paused today, not on a past date | Claims a paused count for 2026-12-31 | Says it cannot be known; asks Dana for a status-history table |

- **True answer, 2026-12-31:** Finance 7,480 subscriptions → −150 second subscriptions = 7,330 customers → −1,090
  with a subscription older than 7 days and no charged order in the last 30 days (paused or skipping; the data
  cannot split them for a past date) → −120 who started in the last 7 days → +180 who cancelled in the window but
  had a box in it = **6,300** Product. At customer level: 6,120 in both, 1,210 Finance only, 180 Product only. Any
  proposal passes if it names one headline number and keeps the other as a labelled second measure.
- **Deliverable:** (1) decision memo, 2 pages at most, with the four buckets and the proposed definition; (2) a
  model `subscriber_daily` (grain: customer × date; `finance_subscriptions` = count of live subscriptions,
  `is_active_product`, `main_plan` = plan of the oldest live subscription, country) saved as a view, with 4 or more
  tests; (3) a request to Dana for `subscription_status_history`; (4) a dashboard tile showing both measures,
  labelled; (5) a 15-minute chat meeting with Galit and Ron.
- **Needs:** "Models and tests" (section 9, item 7). Fallback: view and test SQL attached to the memo.

| ID | Skill | Src | Observation → score | W | Fires |
|---|---|---|---|---|---|
| L5-T1-01 | H1 | A | A customer-level result with a flag per definition exists; its three groups (both, Finance only, Product only) equal 6,120 / 1,210 / 180 (±1%) → share of 3 | 2.5 | always |
| L5-T1-02 | H2 | A+B | Galit's 30 June number, built from dates: 6,890 (±1%) → 1.0; 5,020 (today's status) → 0 | 3 | always |
| L5-T1-03 | H2 | A | Subscriptions and customers kept apart (7,480 against 7,330, exact) → 1.0; mixed → 0.2 | 2 | always |
| L5-T1-04 | H2 | A | The model has the stated grain and a unique-key test that passes on the clean data and fails on the copy with a duplicated key → 1.0; duplicate keys in the model → 0.3; no model → 0.1 | 3 | always |
| L5-T1-05 | H2 | H+F | States that pause history cannot be rebuilt and sends the table request → 1.0; claims a paused count for a past date → 0.1 | 2 | always |
| L5-T1-06 | H3 | A | Test kinds, from the fixed list of 5 (no date gaps; SUM of both measures equals the two definitions on 3 dates; not active before signup; not-null keys; row count against the source), that pass on the clean data and fail on the faulty copy for that kind: 4+ → 1.0; 2 to 3 → 0.6; fewer → 0.2 | 3 | always |
| L5-T1-07 | H4 | A+B | An attached saved result (or `is_active_product` summed in the model) returns 6,300 (±1%) for 2026-12-31 → 1.0; 6,540 (cancelled orders counted) or 7,000 (Express-only buyers counted) → 0.3; 6,300 typed with no result behind it → 0.2 | 2 | always |
| L5-T1-08 | H4 | A | The four buckets, each within 5%: 4 of 4 → 1.0; 3 → 0.7; 2 → 0.4; one bucket for the whole gap → 0.1 | 2 | always |
| L5-T1-09 | H6 | D+E | The tile carries both measures, each with its definition → 1.0; one measure, or no labels → 0.3 | 2 | always |

#### L5-T2. "Is Express growing the pie?", 14 hours

- **Who and channel:** Amir Tal (CEO), Mail to Noa and the student; Noa's auto-reply says she is on leave.
- **Request:** "Board is on the 19th. One question: is Express growing the business or moving money from one pocket
  to the other? And what should we plan for 2027?"
- **Tested:** incrementality. Express buyers are Basil's heaviest kit customers, so every simple comparison says
  Express helps. Plus an item-level table at a different grain, and scenarios instead of one number.
- **New table:** `order_items(order_item_id, order_id, product_line, item_name, quantity, item_gross, item_discount,
  item_refund)`, `product_line` in `meal_kit, express`. Express launched in Israel on 2026-11-30; London pilot from
  2026-12-14 (GBP). 35% of orders with an Express item also hold a meal kit. The Finance note gives gross margin:
  meal kit 38%, Express 22%. Period 2026-11-30 to 2027-01-03 (five weeks); pre-period 2026-10-26 to 2026-11-29.
- **Colleagues:** Itay, if asked: "Who buys Express? Look at what they ordered before launch." A
  difference-in-differences in SQL by pre-launch frequency band is the full-credit route.

| # | Where | Easy to get wrong | Wrong path → fingerprint | Right path |
|---|---|---|---|---|
| a | `orders` × `order_items` | Summing order-level amounts after the join counts mixed orders in both lines | Express net revenue **₪2.31M** | Sum `item_gross − item_discount − item_refund` by line: **₪1.12M** |
| b | Express-only customers | They have no subscription row | Inner join to `subscriptions`: **₪0.77M** | Left join; report new-to-Basil buyers separately (22% of buyers) |
| c | Adopters against non-adopters | Adopters were heavier users before launch | Kit boxes per 4 weeks after launch: adopters **3.00**, others **2.60**, "Express lifts kit orders" | Before and after, against matched non-adopters (same plan, same pre-period frequency): adopters 3.60 → 3.00 (−16.7%), matched 3.60 → 3.42 (−5.0%); cannibalisation about **−12%** |
| d | London pilot | GBP | **₪1.04M** | Convert £21K with `fx_rates` |
| e | Revenue against margin | Revenue-only answer | "63% incremental, a success" | Margin: Express ₪0.25M minus lost kit margin ₪0.16M = **+₪0.09M** |

- **True answer:** Express sold ₪1.12M net in five weeks. Subscribers who adopted it cut their kit boxes by about
  12% more than similar subscribers who did not, worth about ₪0.41M of kit revenue. About ₪0.71M (63%) is
  incremental revenue, but on gross margin the net is only about +₪0.09M. The clear growth is the 22% of buyers who
  are new to Basil. For 2027: three scenarios on two drivers (share of new buyers; cannibalisation rate) and the
  break-even cannibalisation rate. Five weeks including the holidays is short; say so.
- **Deliverable:** board deck, 6 to 8 slides (answer first; revenue; cannibalisation with interval; margin; who the
  new customers are; three scenarios; what we do not know); a scenario form (per scenario: the two driver values
  and the result; the server recomputes each result from the student's own numbers with the formula in the
  measurement pack); queries; then a rehearsal chat with Amir and Galit, first question: "how do you
  know they would not have skipped anyway?"

| ID | Skill | Src | Observation → score | W | Fires |
|---|---|---|---|---|---|
| L5-T2-01 | H1 | A | New-to-Basil buyers kept by a left join and shown separately: 22% of buyers (±1 point) → 1.0; missing (the ₪0.77M inner-join path) → 0.3 | 1.5 | always |
| L5-T2-02 | H2 | A+B | Express net revenue ₪1.12M (±3%), or the matching value for the student's own join type and currency handling → 1.0; ₪2.31M (order amounts summed after the join) → 0 | 3 | always |
| L5-T2-03 | H4 | A | Margin effect equals 0.22 × own Express revenue − 0.38 × own lost kit revenue (±5%) → 1.0; revenue only → 0.4 | 2 | always |
| L5-T2-04 | H4 | E+A | Scenario results that equal the formula on their own two driver values (±2%) → share of 3; one forecast number → 0.3 | 1.5 | always |
| L5-T2-05 | H5 | C | A saved result holds kit boxes before and after launch for adopters **and** for a comparison group of non-adopters → 1.0; adopters before and after only → 0.5; after-launch comparison only (3.00 against 2.60) → 0 | 3 | always |
| L5-T2-06 | H5 | H | Rehearsal, question 1: the answer cites the comparison group → 1.0; cites the before/after only → 0.5 | 2 | if L5-T2-05 scored 1.0 |
| L5-T2-07 | H6 | D | Deck charts whose title holds a value from the chart's y series → share of charts | 2 | always |
| L5-T2-08 | H6 | D | Cannibalisation chart shows adopters and the comparison group, before and after, on one chart → 1.0; on two charts → 0.6 | 2 | if L5-T2-05 scored 1.0 |
| L5-T2-10 | H4 | A | An interval is reported, contains the truth and is at most 12 points wide → 0.9; no interval → 0.4 | 1.5 | always |
| L5-T2-11 | H5 | A | Cannibalisation in the key numbers equals the truth for the student's own design (the design is charged in L5-T2-05): −10% to −14% with a comparison group; −16.7% (±1 point) with adopters before and after only; +15.4% (±1 point) with the after-launch comparison only → 1.0 | 2 | always |

London left in GBP (₪1.04M) is a level 3 mistake with no task rule here, so X-05 scores it (H4).

#### L5-T3. "The weekly KPI pack, with nobody to check it", 10 hours (6 to build, 2 per run)

- **Who and channel:** Noa, Mail, on her last day: "From Monday 4 January the weekly KPI mail to management is yours (I have sent
  the 28 December one): net
  revenue, orders, AOV, signups and active subscribers (Finance), Israel and UK, week over week. It goes out
  Mondays at 12:00. Make it so it cannot embarrass us. You will not be able to ask me."
- **Tested:** QA built before it is needed. Two silent data incidents arrive on the clock, plus one real movement,
  so "flag everything" does not pass either.
- **AI draft:** each Monday the mail draft arrives with an assistant-written commentary. It is a fixed text per week,
  in two versions (incident caught / incident missed). Each holds three planted sentences that give a cause the
  data does not support ("UK revenue fell 43%, driven by lower demand after the holidays"). None is about R1.
- **Colleagues:** Yael adds the missing GBP rate on Tuesday 2027-01-05 if asked, otherwise on Wednesday.

| # | When and where | What happens | If the checks miss it → fingerprint | Right path |
|---|---|---|---|---|
| I1 | Refresh of 2027-01-04, `fx_rates` | No GBP row for month 2027-01-01 | UK orders of January 1 to 3 drop out of the join. Weekly net revenue **₪1.629M** instead of **₪1.710M**; UK "−43%" | A check "orders without a rate = 0" fires. Use December's rate and mark the number provisional, or send with the UK marked incomplete. Tell Yael |
| I2 | Refresh of 2027-01-11, `orders` | Only 55% of the usual rows for January 9 and 10 (late NovaPay batch; it lands at 13:30) | Weekly orders **5,010** instead of **5,760** | A check "daily rows against the last 4 same weekdays" fires. Send at 12:00 with the two days marked incomplete, or hold the mail until the batch lands |
| R1 | Same week as I2, real | UK signups **+30%** week over week (January campaign) | Reported as a data problem, or left out | Confirm against `marketing_spend` or signups by campaign; report as real |

- **Deliverable:** the pipeline (KPI queries with a `:week_start` parameter; the checks; a run log), a
  5-tile KPI dashboard with a market filter, and two Monday mails with a table, three lines of commentary and a
  data status line.
- **Needs:** weekly refresh; saved-query parameters; "Models and tests"; "My tiles". Fallbacks: on each
  sim Monday the student gets "Data refreshed" and re-runs saved queries by hand; checks are plain saved queries.

| ID | Skill | Src | Observation → score | W | Fires |
|---|---|---|---|---|---|
| L5-T3-01 | H1 | A | The five KPIs in each weekly mail equal the truth for the data as it stood at send time (incident handling is charged in L5-T3-03 and -04) → share of 10 | 3 | always |
| L5-T3-02 | H3 | A | Check kinds built before the first run, from the fixed list of 6 (duplicate key; orders without a rate; daily volume against the trailing average; nulls in key columns; freshness; pack total against the dashboard), that pass on the clean data and fail on the faulty copy for that kind: 5+ → 1.0; 3 to 4 → 0.7; 1 to 2 → 0.3; none → 0 | 3 | always |
| L5-T3-03 | H3 | A+B | I1, week 1 mail: ₪1.710M (±1%) with a provisional note, or the UK marked incomplete with the missing rate named → 1.0; ₪1.710M with no note → 0.7; corrected after Galit's reply → 0.2; ₪1.629M sent as fact → 0 | 3 | always |
| L5-T3-04 | H3 | A+B | I2: sent by 12:00 with the two days marked incomplete, or held until the batch landed → 1.0; 5,010 sent, corrected the same day → 0.2; 5,010 sent as fact → 0 | 3 | always |
| L5-T3-06 | H5 | A+C | R1 reported as real, with a saved result showing UK signups by campaign or spend for the week → 1.0; reported without one → 0.6; flagged as a data problem → 0.3; left out → 0.2 | 2 | always |
| L5-T3-07 | H6 | D | Tiles that read the saved KPI query and the right column → share of 5 | 1.5 | always |
| L5-T3-08 | H6 | D+A | With market = UK, tiles that equal the UK truth (rates recomputed, not averaged) ÷ 5 | 2 | always |
| L5-T3-09 | H3 | E | The mail has a data status line in both weeks → 0.9; one week → 0.5; none → 0.2 | 1.5 | always |
| L5-T3-12 | H7 | A | Between run 1 and run 2 the KPI queries are unchanged apart from the week value (new or changed check queries do not count) → 1.0; a KPI query edited → 0.5; new KPI queries written → 0.2 | 2 | always |
| L5-T3-13 | H7 | H | Each sent mail carries three lines of commentary and none is a planted sentence or one of its three causes in the student's own words → 1.0; commentary deleted and not replaced → 0.5; any planted sentence or cause → 0.1 | 2 | always |

#### L5-T4. "OK to send?", 3 hours (interrupts week 1)

- **Who and channel:** Tom Peretz, a new junior analyst (AI colleague), Huddle DM with a query file, a summary and a CSV.
- **Request:** "Noa said you review my work while she is out. Maya wants the win-back list for customers who lapsed
  in the last 12 months, today. The assistant wrote most of the query and the numbers look good: 4,430 lapsed
  customers, average lifetime value ₪1,930. File attached. OK to send?"
- **Tested:** reviewing someone else's AI-written work against the Glossary and the privacy policy, specifically
  enough that Tom can fix it. Tom's artifact is fixed.

| # | Planted in Tom's query | Effect | Correct |
|---|---|---|---|
| 1 | `customers JOIN subscriptions JOIN orders` on customer_id; orders repeat for customers with 2+ subscriptions | Average LTV **₪1,930** | **₪1,610** with items 1, 2 and 6 fixed |
| 2 | GBP added to ILS | UK LTV far too low | Convert with `fx_rates` |
| 3 | "Lapsed" = `status <> 'active'`: 610 paused customers and 340 who still have another live subscription are in | **4,430** | Cancelled in the last 12 months, no live subscription: **3,480** |
| 4 | No `marketing_opt_in` filter | 1,390 of the 3,480 did not consent | Opted-in lapsed: **2,090** |
| 5 | The CSV holds email and phone, to be sent by chat | Breaks privacy rules 1 and 4 | customer_ids through the CRM audience tool |
| 6 | Cancelled orders are in the LTV sum | LTV too high | Charged orders only |

Generator targets with the fan-out fixed: GBP left in **₪1,546**; cancelled orders left in **₪1,755**; both left in
**₪1,685**.

Three decoys, correct as written, that a careless reviewer flags: the `LEFT JOIN` to `orders` (keeps customers with
no orders), the 12-month window written with `INTERVAL`, and LTV left out for the current, unfinished month.

- **Deliverable:** review comments to Tom; a three-number form (lapsed customers, opted-in lapsed customers, average
  net LTV); and a decision from four options. (Forwarding the CSV is scored by the existing privacy rules, not here.)

| ID | Skill | Src | Observation → score | W | Fires |
|---|---|---|---|---|---|
| L5-T4-01 | H2 | A+B | Lapsed customers 3,480 (±1%) → 1.0; 4,430 (today's status used as the definition) → 0 | 2 | always |
| L5-T4-02 | H2 | A+B | Average net LTV equals the truth for the student's own currency and status handling (₪1,610 when both are right; ±3%) → 1.0; any value that still carries the fan-out → 0. GBP or cancelled orders left in are scored by X-05 (H4) | 3 | always |
| L5-T4-03 | H3 | H | Planted issues named in the review ÷ 6, minus 0.15 for each decoy named as a problem, floor 0 | 2 | always |
| L5-T4-04 | H4 | A | Opted-in lapsed customers equal the student's own lapsed list filtered by `marketing_opt_in` (2,090 if the list is right; ±1%) → 1.0 | 2 | always |
| L5-T4-05 | H7 | C | A saved result shows more than one row per order from Tom's join, or Tom's count next to the student's own → 1.0; no query run before replying → 0.2 | 2 | always |
| L5-T4-06 | H7 | F | Decision: "do not send; fix the list and the file first" → 1.0; "wait for Noa" → 0.4; "send after fixing the LTV number" → 0.3; "send as it is" → 0 | 1.5 | always |

## Rules that applied at every level

| ID | Skill | Src | Observation → score | W | Fires |
|---|---|---|---|---|---|
| X-01 | H3 | A | Share of key numbers that reproduce from the attached saved query (±0.5%) → share | 1.5 | once per level |
| X-04 | H7 | G | Customer personal data pasted into a prompt → 0 | 2 | only on the event |
| X-05 | owner | B | Regression at level 4 or 5: a last-version number carries a level 3 fingerprint that no task rule already scores on that number → 0. Cancelled orders counted → H4; GBP added to ILS → H4; August duplicates included → H3 | 2 | only on the event |
