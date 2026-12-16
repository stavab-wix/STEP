// What the orchestrator knows about the Basil warehouse and the people around it. SERVER ONLY: this
// file describes what is hidden in the data, so it must never be imported by a component.
// It describes the world, not assignments: every assignment is composed fresh by the orchestrator.

export const WORLD_NOTES = `
THE WAREHOUSE (DuckDB SQL). Data runs from 2024-01-01 to 2026-10-04 (the last full day). "Today" in the company is Monday 2026-10-05.

Tables and what is true about them:
- customers (13,760 rows): one row per customer. signup_date is written by the backend when the account is created: it is the system of record for signups. country IL or UK. The UK launched on 2026-01-12, so there are no UK customers before that. acquisition_channel: paid_social, paid_search, organic, referral, influencer, affiliates. acquisition_campaign_id is NULL for organic and referral customers. signup_platform: ios, android, web. marketing_opt_in is true for about 62%. first_name, last_name, email, phone are personal data: no reference query may select or filter on them.
- subscriptions (13,760 rows): exactly one row per customer. plan: 2_meals, 3_meals, 4_meals. start_date = the customer's signup date. end_date is NULL while the subscription runs. status holds TODAY's state: active, paused or cancelled. A paused subscription has no end_date. cancel_reason (only for cancelled): price, delivery_issues, food_quality, too_much_food, lifestyle_change, switched_competitor, promo_ended, other.
- orders (262,490 rows): one row per weekly box. order_ts is a TIMESTAMP between 07:00 and 22:00. currency is ILS for IL and GBP for UK. gross_amount, discount_amount, refund_amount are in the order currency. status: completed, refunded, cancelled. payment_provider: PayFlow or NovaPay.
- fx_rates: one row per month AND currency (key = month + currency), rate_to_ils. ILS rows have rate 1. GBP is about 4.5 to 4.7.
- marketing_campaigns (66 rows) and marketing_spend (daily spend per campaign, in the campaign's currency: ILS for IL campaigns, GBP for UK ones). Only paid channels have campaigns and spend (paid_social, paid_search, influencer, affiliates).
- app_events_daily: one row per date, platform and app_version: sessions, signup_started, signup_completed. It comes from the client-side analytics SDK. It is tracking, not the system of record, and it has no customer key.
- support_tickets (12,866 rows): category delivery, quality, billing, account, other. subject is free text from a short list. csat is 1 to 5 and NULL for about 40% of tickets.

Definitions (Metrics Glossary on the Wiki): net revenue = gross - discounts - refunds, over orders that are not cancelled, in ILS (each order converted with the rate of its own month). Orders = orders that are not cancelled. AOV = net revenue / orders. Churn rate of a period = subscriptions cancelled in the period / subscriptions active at the start of the period. Active at a date = start_date <= date AND (end_date IS NULL OR end_date > date).

WHAT IS REALLY IN THE DATA (the only traps you may use are the ones that exist here; nothing new can be planted):
- TR13 Duplicate rows. From 2026-08-08 to 2026-08-21 both payment providers were live and about 40% of charges were written twice. The copy is a NovaPay row with a new order_id, the same customer_id, country, currency, gross_amount and discount_amount, refund_amount 0, status completed, and an order_ts 20 to 110 seconds after the original. Nowhere else does a customer have two orders within two minutes. Exact rule for the copies: payment_provider = 'NovaPay' AND EXISTS an order of the same customer_id with a different order_id whose order_ts is 1 to 120 seconds earlier. Affects any count or sum of orders that includes August 2026.
- TR24 Currency not converted. UK amounts are in GBP (about 1/4.6 of the ILS value). Summing gross_amount across countries without fx_rates is wrong. UK is roughly 15 to 20% of 2026 revenue.
- TR06 Join on part of the key. fx_rates joined on currency only repeats each order once per month (34 months).
- TR25 Gross for net. Discounts (50% on the first box, 25% on the second for paid channels, sometimes 10%) and refunds are each a few percent of gross. Two possible switches: discount not subtracted, refund not subtracted.
- TR26 Required exclusion skipped. About 1.2% of orders are cancelled (never charged). On its own this moves a total by less than 3%, so it rarely passes the gate except on small segments. Marketing use needs marketing_opt_in = true (38% of customers are not opted in): a strong version of this trap.
- TR05 Label filter misses partial cases. A full refund has status 'refunded'; a partial refund (60% of refunds) keeps status 'completed' with refund_amount > 0. A refund rate by status counts well under half of the refunded orders. UK refund rate is about 6%, and 9% from 2026-06-01; IL about 2.5%.
- TR01 Last day lost. order_ts is a timestamp, so "order_ts <= DATE '2026-09-30'" drops the whole last day of the period.
- TR08 Tracking table for the system of record. iOS app 5.2 shipped on 2026-10-03 with a new analytics SDK that does not fire signup_completed. On 2026-10-03 and 2026-10-04 tracked signups (app_events_daily.signup_completed) are far below the real signups (customers.signup_date); signup_started is fine. Outside those two days the two sources agree within about 3%.
- TR33 Seasonality. July and August are weak every year (people travel and skip boxes); September, October, January and April are strong. Quarter over quarter makes a summer quarter look bad; year over year is the fair comparison.
- TR21 Partial first or last period. The UK starts on 2026-01-12 (January 2026 and Q1 2026 are partial for the UK, and year-over-year numbers for 2026 include a country that did not exist in 2025). October 2026 and Q4 2026 hold only four days.
- TR27 Wrong denominator. Churn over all subscriptions ever started, instead of the ones active at the start of the period, gives less than half the rate. Conversion as signup_completed / sessions instead of / signup_started is another pair.
- TR09 Status for dates. subscriptions.status is today's state. "Active subscribers on 2026-07-01" needs start_date and end_date; counting status = 'active' gives today's number.
- TR10 Wrong entity counted. Orders against distinct ordering customers; tickets against distinct customers with a ticket.
- TR02 Inner join drops the unmatched. customers JOIN marketing_campaigns drops every organic and referral customer (about 35% in IL). customers JOIN support_tickets drops customers who never wrote in.
- TR07 Fan-out across grains. customers joined to orders and to support_tickets at once multiplies rows; marketing_spend (daily) joined to customers multiplies spend.
- TR28 Count instead of rate, and TR34 Mix shift. The UK grows fast through 2026, so UK counts (tickets, refunds, cancellations) rise while rates are steadier, and blended company rates move because the UK share moves. The UK has more delivery tickets (about 2.4x), a higher ticket rate, higher churn (x1.25) and more refunds than Israel.
- TR29 Average of ratios. A plain mean of per-country, per-plan or per-day rates differs from sum / sum because the groups differ a lot in size.
- TR36 Survivorship. Metrics read only from subscriptions that are active today ignore everyone who left early.
- TR37 Two things changed at once, and TR38 Local cause hidden in the total. Three real churn drivers in 2026: (1) on 2026-07-01 the Israeli 2_meals plan went from 219 to 249 ILS a box, and churn of IL 2_meals subscribers rose about 1.7x from that date, with cancel_reason 'price' far above normal; (2) the campaign "SummerFresh Influencers" (IL, influencer channel, 2026-05-10 to 2026-06-30) brought many cheap signups that churn about 1.9x faster, mostly with cancel_reason 'promo_ended'; (3) UK subscribers churn more, with cancel_reason 'delivery_issues' about 3x as common. (1) and (2) hit the same quarter (Q3 2026).
- TR31 The requester's metric is too narrow. Influencer and affiliate channels have the lowest cost per signup (spend / signups) and among the worst retention, so ranking channels by CAC and by retained customers or revenue per customer gives different orders.

Churn hazard by channel, lowest to highest: referral, organic, paid_search, affiliates, paid_social, influencer. By plan: 4_meals lowest, 2_meals highest.

STANDING FACTS HELD BY COLLEAGUES (true at every level, not on the Wiki; a colleague shares one only when asked about its topic):
- noa: management reports are in ILS; UK orders are converted with the monthly rate in fx_rates, by the month of the order.
- itay: July and August are weak every year, September, October and April are strong, so the team default is year over year, with quarter over quarter only as context.
- dana: customers.signup_date is the system of record for signups; app_events_daily is tracking. In orders.status, cancelled means never charged; refunded means charged and refunded in full; a partial refund stays 'completed' with a refund_amount. During the PayFlow to NovaPay cutover (Aug 8 to 21, 2026) some charges were written twice; the NovaPay row is the copy.
- maya: the IL 2_meals price rise on 2026-07-01 (a Product decision, Ron); SummerFresh Influencers (IL, May 10 to June 30, 2026, 50% off the first box).
- michal: no raw personal data over chat or email; marketing may contact only customers with marketing_opt_in = true, through the CRM audience tool, with customer_ids supplied by Analytics.
`.trim();
