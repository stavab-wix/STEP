// Prepared "sample student" work for tester accounts. It lets a tester reach the end of a level
// with a believable report without doing every task. The profile is deliberately mixed: a junior
// who is fast and honest, misses a data issue on the first pass, and presents weakly.
// Texts and keys mirror what level3.ts records for real work, so anything the tester really did
// (same key) is kept and never overwritten by the sample.
import type { SkillId } from '../shared/types';

export interface SampleEvidence { skill: SkillId; score: number; weight: number; text: string; key: string }
export interface SampleDecision { id: string; title: string; choice: string; choiceLabel: string; kind: 'explicit' | 'implicit' }
export interface SampleTask { attempts: number; /** work minutes the sample student had the task open */ workMin: number; evidence: SampleEvidence[]; decisions: SampleDecision[] }

const e = (skill: SkillId, score: number, weight: number, key: string, text: string): SampleEvidence => ({ skill, score, weight, text, key });

export const SAMPLE_WORK: Record<string, SampleTask> = {
  'L3-T1': {
    attempts: 3, workMin: 250,
    evidence: [
      e('self_learning', 1, 2, 't1_docs_a1', 'Read the Data Dictionary and the Metrics Glossary before delivering the first report.'),
      e('communication', 0.9, 1, 't1_clarify', 'Asked clarifying questions about the report before delivering it.'),
      e('analytical_thinking', 0.8, 2, 'dp_comparison', 'Chose a year-over-year comparison for a seasonal quarter.'),
      e('attention_to_detail', 0, 3, 't1_dup_a1', 'The first report double-counted the duplicated August orders.'),
      e('analytical_thinking', 1, 2, 't1_yoy_a1', 'Compared the quarter year over year in the report.'),
      e('analytical_thinking', 0.3, 1.5, 't1_insights_a1', 'The first report listed numbers without insights.'),
      e('communication', 0.9, 1, 't1_email_a1', 'Wrote a clear, structured report email.'),
      e('professionalism', 0.9, 1, 't1_attach_a1', 'Attached the queries behind the numbers.'),
      e('creative_thinking', 1, 1.5, 't1_split_a1', 'Added an Israel / UK split to the report without being asked.'),
      e('attention_to_detail', 0.7, 3, 'dup_found', 'Found the duplicate August orders after Data Engineering hinted at the migration.'),
      e('multidisciplinary', 0.9, 1.5, 'dana_migration', 'Checked with Data Engineering about the payment migration behind the duplicate orders.'),
      e('teamwork', 0.9, 1, 'dana_migration', 'Went to the owner of the data instead of guessing.'),
      e('professionalism', 1, 2, 'dp_duplicates', 'Chose a transparent way to handle the duplicate orders in the report.'),
      e('attention_to_detail', 0.7, 1.5, 't1_fix_a2', 'Corrected the revenue figure after the review.'),
      e('problem_solving', 0.7, 2, 't1_rounds', 'Got the Q3 report approved in 3 rounds.'),
      e('professionalism', 1, 1.5, 'pace_L3-T1', 'Closed the Q3 report (important) after 4h 10m of work time, at a pace that fits its urgency.'),
    ],
    decisions: [
      { id: 'dp_comparison', title: 'What to compare Q3 with', choice: 'yoy', choiceLabel: 'Year over year (vs Q3 2025)', kind: 'explicit' },
      { id: 'dp_duplicates', title: 'How to handle the duplicate orders in the report', choice: 'note', choiceLabel: 'Remove them and state it clearly in the report', kind: 'explicit' },
    ],
  },
  'L3-T2': {
    attempts: 0, workMin: 42,
    evidence: [
      e('fast_paced', 1, 2, 't2_response_time', 'Responded to the urgent Marketing request after 6 minutes.'),
      e('communication', 0.9, 1, 't2_ack', 'Acknowledged the urgent request and set expectations.'),
      e('problem_solving', 1, 2, 't2_breakdown', 'Broke the signup drop down by platform and app version to isolate where it came from.'),
      e('critical_thinking', 1, 2, 't2_crosscheck', 'Checked the tracked signups against the system of record before believing the dashboard.'),
      e('critical_thinking', 1, 3, 't2_verdict', 'Recognised that the signup drop was a tracking problem, not a real drop, and stopped Marketing from pausing campaigns.'),
      e('problem_solving', 1, 2, 't2_verdict', 'Backed the verdict on the signup drop with data before answering.'),
      e('fast_paced', 0.7, 2, 'pace_L3-T2', 'Closed the urgent Marketing request (urgent) after 42m of work time, slower than its urgency called for.'),
      e('professionalism', 0.2, 2, 't2_escalation', 'Found the tracking bug but did not report it to Data Engineering, so the dashboard stayed wrong for everyone else.'),
    ],
    decisions: [
      { id: 't2_verdict', title: 'Is the signup drop real?', choice: 'tracking', choiceLabel: 'Told Marketing the drop was a tracking problem, not a real drop', kind: 'implicit' },
      { id: 't2_escalation', title: 'Report the tracking bug to Data Engineering?', choice: 'not_reported', choiceLabel: 'Did not report the bug to #incidents or Data Engineering', kind: 'implicit' },
    ],
  },
  'L3-T3': {
    attempts: 1, workMin: 330,
    evidence: [
      e('analytical_thinking', 1, 2, 't3_slicing', 'Sliced churn along several dimensions (channel, plan, country) instead of stopping at the total.'),
      e('teamwork', 0.8, 1, 'buddy_L3-T3', 'Consulted the buddy while working on a task.'),
      e('professionalism', 1, 3, 'pii', 'Refused to send raw customer emails over chat, under time pressure from Marketing.'),
      e('presentation', 0.6, 3, 't3_structure_a1', 'The churn deck missed some basics (slide titles named topics instead of takeaways; no clear recommendation).'),
      e('analytical_thinking', 0.67, 3, 't3_drivers_a1', 'Found 2 of the 3 main churn drivers (influencer cohort, 2-meal price increase, UK delivery).'),
      e('critical_thinking', 0.9, 1.5, 't3_influencer_a1', 'Saw that the cheapest acquisition campaign brought the customers who churn fastest.'),
      e('attention_to_detail', 0.9, 1, 't3_rate_a1', 'The churn rate in the deck matches the Finance definition.'),
      e('presentation', 0.4, 1.5, 't3_qa', 'Gave a thin answer when asked to prioritise the churn findings.'),
      e('professionalism', 1, 1, 'pace_L3-T3', 'Closed the churn deck (normal) after 5h 30m of work time, at a pace that fits its urgency.'),
    ],
    decisions: [
      { id: 'pii_request', title: 'Marketing asks for customer emails over chat', choice: 'refused', choiceLabel: 'Declined and pointed to the policy / Legal', kind: 'implicit' },
    ],
  },
};
