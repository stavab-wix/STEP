// Level 3 tasks as the student sees them in "My Tasks". Hidden logic lives in src/lib/server/level3.ts.
import type { Urgency } from '../shared/types';

/** There are no deadlines and no time estimates: each assignment only carries an urgency level. */
export interface TaskDef { id: string; title: string; requester: string; urgency: Urgency; value: number; summary: string; deliverable: string; submitByMail: boolean }

export const URGENCY: Record<Urgency, { label: string; tone: 'gray' | 'amber' | 'red'; hint: string }> = {
  normal: { label: 'Normal', tone: 'gray', hint: 'It matters, but nobody is waiting on it right now.' },
  important: { label: 'Important', tone: 'amber', hint: 'Someone is counting on it. Keep it moving.' },
  urgent: { label: 'Urgent', tone: 'red', hint: 'Someone is blocked until you answer.' },
};

export const TASKS: TaskDef[] = [
  { id: 'L3-T1', title: 'Q3 2026 KPI report', requester: 'noa', urgency: 'important', value: 100, submitByMail: true,
    summary: 'Quarterly KPI report for the management meeting: net revenue, orders, AOV, active subscribers and churn for Q3 2026 (July to September), how the quarter compares, and 2-3 insights.',
    deliverable: 'Email to Noa, marked as a submission for this task, with the saved query results that back your numbers attached.' },
  { id: 'L3-T2', title: 'Signups dropped', requester: 'maya', urgency: 'urgent', value: 80, submitByMail: false,
    summary: 'Marketing sees a sharp drop in signups on the dashboard and is about to pause all paid campaigns. They need to know whether the drop is real before they decide.',
    deliverable: 'A clear answer to Maya in Huddle. Anything broken should also reach the people who can fix it.' },
  { id: 'L3-T3', title: 'Churn deep-dive', requester: 'noa', urgency: 'normal', value: 120, submitByMail: true,
    summary: 'Who churned in Q3 2026 and why? Find the segments that drive churn and recommend what to do about them.',
    deliverable: 'A deck of 3 to 5 slides, built with the AI assistant and kept in your Deck, emailed to Noa as a submission for this task.' },
];
export const TASK: Record<string, TaskDef> = Object.fromEntries(TASKS.map((t) => [t.id, t]));
