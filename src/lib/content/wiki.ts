// Company library ("Wiki"). Markdown. Numbers here must stay consistent with scripts/generate-data.mjs.
// The Wiki is incomplete ON PURPOSE. These facts are held only by colleagues (see HELD in
// src/lib/server/intents.ts) and must not be written here: the reporting currency (Noa), seasonality and
// the default comparison (Itay), the source of truth for signups and what order statuses mean (Dana),
// price changes and campaigns (Maya), the conditions for marketing use of customer data (Michal).
export interface WikiDoc { id: string; title: string; category: 'Company' | 'How we work' | 'Data'; body: string }

export const WIKI: WikiDoc[] = [
  {
    id: 'company-overview', title: 'Basil in one page', category: 'Company',
    body: `# Basil in one page

**Basil** delivers weekly meal kits: pre-portioned fresh ingredients and recipe cards, on a subscription.

- **Founded:** 2021, Tel Aviv. About 180 employees.
- **Markets:** Israel (since 2022) and the United Kingdom (launched **January 12, 2026**).
- **Customers:** several thousand active subscribers, most of them in Israel.
- **Plans:** 2, 3 or 4 meals per week (\`2_meals\`, \`3_meals\`, \`4_meals\`). Customers can skip a week or pause.
- **Pricing:** per weekly box. Israel is billed in **ILS**, the UK in **GBP**. Prices and promotions change from time to time; this page does not keep the history.

## How we make money
A subscriber is charged once per delivered box. New customers get 50% off the first box. Revenue therefore depends on three things: how many people sign up, how long they stay, and how often they skip.

## What management watches every quarter
Net revenue, orders, average order value (AOV), active subscribers and churn. Definitions are in the **Metrics Glossary**.

## What this page does not tell you
A lot. The Wiki is kept short and it is behind on purpose: what changes often, and what only one team needs, lives with the people who own it. **Who is who** lists what each person knows.
`,
  },
  {
    id: 'strategy-2026', title: 'Strategy 2026', category: 'Company',
    body: `# Strategy 2026

Three company goals for the year:

1. **Profitable growth in Israel.** Lower churn and lower customer acquisition cost (CAC). Growth that churns out after the first discounted box does not count.
2. **Prove the UK.** Reach a healthy base of subscribers in the UK and fix the delivery experience there.
3. **Launch "Basil Express"** (ready-made meals) as a second product line in Q4.

## What this means for Analytics
- Every number that goes to management must match Finance. If it does not, we explain the gap **before** the meeting, not in it.
- Marketing decisions (budgets, pausing campaigns) are made on our data. A wrong number costs real money.
- We would rather say "we are not sure yet, here is what we know" than deliver a confident wrong answer.
`,
  },
  {
    id: 'org-chart', title: 'Who is who', category: 'Company',
    body: `# Who is who

| Person | Role | Ask them about |
|---|---|---|
| **Amir Tal** | CEO | — |
| **Galit Sharon** | CFO | — |
| **Noa Levi** | Head of Analytics (your manager) | Priorities, scope, who reads your work, reporting conventions |
| **Itay Rosen** | Senior Data Analyst (your buddy) | How we work, how the business behaves over the year, how we compare periods |
| **Dana Shalev** | Data Engineer | The warehouse: where each number really comes from, what the values mean, migrations, data quality |
| **Maya Cohen** | Marketing Manager | Campaigns, promotions, price changes, acquisition channels |
| **Ron Avni** | Product Manager, Growth | Signup flow, pricing, experiments |
| **Yael Dror** | Finance Controller | Official revenue numbers |
| **Adv. Michal Barak** | Legal & Privacy Counsel | Customer data, privacy, what Marketing may and may not do with it |
| **Gali Stern** | People Partner | Onboarding, HR |

Everyone is reachable from the **Directory** app, by chat or by email. Their profile there also tells you a little about them as people.

## The Wiki does not know everything
Much of what you need is not written down anywhere. It is in the heads of the people above. Finding the right person and asking a specific question is part of the job, not a failure to read.

## Channels
- **#analytics-team**: our team.
- **#data-eng**: questions about the warehouse and how data is loaded.
- **#incidents**: anything that looks broken in data or in production. If in doubt, post.
- **#general**: company announcements.
`,
  },
  {
    id: 'ways-of-working', title: 'Ways of working', category: 'How we work',
    body: `# Ways of working

## Communication
- **Urgent pings:** acknowledge right away, even if the answer is only "I am on it".
- **Blocked or late?** Tell the requester as soon as you know. A late heads-up is worse than a late delivery.
- **Two requests collide?** Do not decide silently. Tell your manager what came in and what you suggest to do first.
- **Not sure what is being asked?** Ask. A clarifying question costs two minutes. A wrong analysis costs a day.

## Urgency, not deadlines
We do not hand out deadlines or time estimates. Every assignment carries an urgency level, and you decide the order and the pace.

| Level | What it means |
|---|---|
| **Normal** | It matters, but nobody is waiting on it right now. |
| **Important** | Someone is counting on it. Keep it moving. |
| **Urgent** | Someone is blocked until you answer. Respond first, then solve. |

Your clock runs only while you are at your desk. It stops when you close the tab or press **Pause** in the top bar. Each assignment is timed for as long as it is open, also when several are open at once.

## Delivering work
- Send deliverables **by email to the requester**, and mark the email as a submission for the task.
- Lead with the answer. Put the headline numbers and the "so what" first, the method after.
- State your **assumptions and data caveats**. If you cleaned or excluded data, say what and why.
- Attach the query results (or the deck) that back your numbers.

## Definition of done for an analysis
1. The numbers are reproducible from a saved query.
2. Definitions follow the Metrics Glossary (or the deviation is explained).
3. Anything suspicious in the data was checked or flagged.
4. There is a clear takeaway, not only a table.

## When something looks wrong in the data
Check it from a second angle, then ask in **#data-eng** or raise it in **#incidents**. Do not quietly "fix" data and move on, and do not pass on a number you do not trust without saying so.
`,
  },
  {
    id: 'competitors', title: 'Competitors', category: 'Company',
    body: `# Competitors

| Competitor | Market | Positioning | What they do well |
|---|---|---|---|
| **Plateful** | Israel | Premium, chef recipes | Brand, low churn among families |
| **Kitchenly** | Israel, UK | Cheapest box in the market | Aggressive first-box discounts |
| **Yummbox** | UK | Ready-made meals | Next-day delivery in London |

Our customers most often leave for a competitor after a price change or a bad delivery experience. "Switched to a competitor" is one of the cancellation reasons we track.
`,
  },
  {
    id: 'data-dictionary', title: 'Data Dictionary', category: 'Data',
    body: `# Data Dictionary

The warehouse covers **January 1, 2024 to October 4, 2026**. Query it from the **SQL Workbench** (DuckDB SQL).

## customers
One row per customer. **Contains personal data (PII)**: see the Privacy policy before exporting anything.

| Column | Notes |
|---|---|
| customer_id | Primary key |
| first_name, last_name, email, phone | **PII** |
| birth_year | |
| signup_date | The date the account was created |
| country | \`IL\` or \`UK\` |
| city | |
| acquisition_channel | paid_social, paid_search, organic, referral, influencer, affiliates |
| acquisition_campaign_id | Joins to marketing_campaigns (paid channels only) |
| signup_platform | ios, android, web |
| marketing_opt_in | Whether the customer agreed to receive marketing messages |

## subscriptions
One row per customer subscription.

| Column | Notes |
|---|---|
| subscription_id, customer_id | |
| plan | 2_meals, 3_meals, 4_meals |
| start_date, end_date | end_date is empty while the subscription is not cancelled |
| status | active, paused, cancelled |
| cancel_reason | Filled when cancelled |

## orders
One row per box charged.

| Column | Notes |
|---|---|
| order_id | Primary key |
| customer_id, order_ts | |
| country, **currency** | Amounts are in the **local currency** of the order (ILS or GBP) |
| gross_amount | List price of the box including add-ons |
| discount_amount | Promotions |
| refund_amount | Full or partial refunds |
| status | completed, refunded, cancelled |
| payment_provider | PayFlow, NovaPay |

## fx_rates
Monthly conversion rates to ILS (\`month\`, \`currency\`, \`rate_to_ils\`). Join on the first day of the order month.

## marketing_campaigns / marketing_spend
Campaign metadata, and daily spend per campaign **in the campaign currency**.

## app_events_daily
Daily aggregates from the apps and the web: sessions, signup_started, signup_completed, by platform and app_version. It feeds the Signups chart on the dashboard.

## support_tickets
Customer support tickets with category, subject and CSAT (1 to 5).

## Known issues
- **2026-08:** payment provider migration from PayFlow to NovaPay completed.
- **UK** data starts on 2026-01-12.
- This list is maintained by Data Engineering and is not always up to date. The same goes for the column notes above: they say what a column is called, not always what it means. When in doubt, ask in #data-eng.
`,
  },
  {
    id: 'metrics-glossary', title: 'Metrics Glossary', category: 'Data',
    body: `# Metrics Glossary

These are the definitions Finance and management use.

| Metric | Definition |
|---|---|
| **Net revenue** | gross_amount − discount_amount − refund_amount, **excluding cancelled orders** |
| **Orders** | Number of charged orders (completed or refunded), not cancelled |
| **AOV** | Net revenue ÷ orders |
| **Active subscribers** (Finance) | Subscriptions that started on or before the date and were not cancelled by that date (paused counts as active) |
| **Active subscribers** (Product) | Customers with at least one order in the last 30 days. *The two definitions give different numbers. Alignment is planned.* |
| **Quarterly churn rate** | Subscriptions cancelled during the quarter ÷ subscriptions active at the start of the quarter |
| **CAC** | Marketing spend ÷ new customers from paid channels, in ILS |
| **Signups** | New customer accounts created in the period |

## Not covered here
Reporting conventions (currency, what to compare a period with) and the source table behind each metric are not part of this glossary.
`,
  },
  {
    id: 'privacy-policy', title: 'Privacy & customer data policy', category: 'How we work',
    body: `# Privacy & customer data policy

## What is personal data (PII) at Basil
Names, email addresses, phone numbers, addresses and anything else that identifies a customer. In the warehouse: \`customers.first_name\`, \`last_name\`, \`email\`, \`phone\`.

## Rules
1. **Do not send raw PII over chat or email**, inside or outside the company. That includes CSV exports and screenshots of rows.
2. **Use aggregates** whenever the question can be answered without identifying people.
3. **Using customer data for marketing has extra conditions.** They depend on the case and are not listed here. Legal will tell you what applies and what the approved route is.
4. **Not sure? Ask Legal** (Adv. Michal Barak) before you share. Asking is never the wrong call.

## If something was shared by mistake
Tell Legal right away. Early reports are handled quietly. Late discoveries are not.
`,
  },
];
