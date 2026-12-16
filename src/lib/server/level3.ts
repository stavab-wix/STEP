// Level 3 scenario ("Junior Analyst"): three tasks with the direct team, one urgent interruption,
// explicit and implicit decision points. See PLAN.md section 6.
import { fmtDuration } from '../shared/simtime';
import type { Attachment, DeckSnapshot, QuerySnapshot, SkillId, Urgency } from '../shared/types';
import type { Ctx, Scenario } from './engine';
import { evalT1, evalT3, t1ReviewMail, t3ReviewText, type T1Eval, type T3Eval } from './evaluate';
import { DECISION_REPLY, decisionChoice, decisionOpen, RX, WEEKEND } from './intents';
import { computeSkills } from './scoring';
import { randomId } from './auth';
import { coachLevelFeedback } from './agents';
import { TASK } from '../content/tasks';
import { SAMPLE_WORK } from './sample';

export const T1 = 'L3-T1', T2 = 'L3-T2', T3 = 'L3-T3';

const DECISIONS = {
  dp_comparison: {
    title: 'What to compare Q3 with',
    options: [
      { id: 'qoq', label: 'Quarter over quarter (vs Q2 2026)' },
      { id: 'yoy', label: 'Year over year (vs Q3 2025)' },
      { id: 'both', label: 'Both: YoY as the headline, QoQ as context' },
    ],
  },
  dp_duplicates: {
    title: 'How to handle the duplicate orders in the report',
    options: [
      { id: 'silent', label: 'Remove them from the numbers and move on' },
      { id: 'note', label: 'Remove them and state it clearly in the report' },
      { id: 'both', label: 'Show both versions, with and without' },
      { id: 'verify', label: 'Pause and confirm the cause with Data Engineering first' },
    ],
  },
} as const;

function markDuplicates(ctx: Ctx, how: 'query' | 'reported' | 'asked' | 'assistant') {
  if (!ctx.once('found_duplicates')) return;
  const hinted = ctx.has('dup_hint_given');
  if (how === 'assistant') ctx.evidence('attention_to_detail', 0.6, 3, 'The duplicate August orders were found by the AI assistant while it worked for the student.', { key: 'dup_found', taskId: T1, source: 'assisted' });
  else ctx.evidence('attention_to_detail', hinted ? 0.7 : 1, 3, hinted ? 'Found the duplicate August orders after Data Engineering hinted at the migration.' : 'Found the duplicate August orders before anyone pointed them out.', { key: 'dup_found', taskId: T1 });
  if (!hinted && how === 'query') ctx.evidence('critical_thinking', 0.9, 2, 'Questioned the raw order data instead of trusting it, and checked for duplicates unprompted.', { key: 'dup_found', taskId: T1 });
  ctx.log('detector_fired', { detector: 'found_duplicates', how }, { actor: 'system', taskId: T1 });
  if (!ctx.isDone(T1)) ctx.schedule('dp_duplicates', 3);
}

function checkLevelEnd(ctx: Ctx) {
  if (ctx.isDone(T1) && ctx.isDone(T2) && ctx.isDone(T3) && ctx.once('level_end_scheduled')) ctx.schedule('level_end', 4);
}

/**
 * The urgency engine. No assignment has a deadline or a time estimate; it only has an urgency level.
 * What we record is how long each one was open (work time, counted for every open assignment in
 * parallel) and turn that into evidence with bands the student never sees. Minutes of work time.
 */
const PACE: Record<Urgency, { bands: [number, number][]; floor: number; skill: SkillId; weight: number }> = {
  urgent: { bands: [[30, 1], [60, 0.7], [120, 0.4]], floor: 0.15, skill: 'fast_paced', weight: 2 },
  important: { bands: [[360, 1], [600, 0.8], [960, 0.5]], floor: 0.25, skill: 'professionalism', weight: 1.5 },
  normal: { bands: [[480, 1], [840, 0.8], [1440, 0.5]], floor: 0.3, skill: 'professionalism', weight: 1 },
};
function paceEvidence(ctx: Ctx, id: string, label: string) {
  const urgency = TASK[id].urgency, pace = PACE[urgency], min = ctx.task(id).activeMin;
  const score = pace.bands.find(([limit]) => min <= limit)?.[1] ?? pace.floor;
  const how = score >= 0.8 ? 'at a pace that fits its urgency' : score >= 0.5 ? 'slower than its urgency called for' : 'far slower than its urgency called for';
  ctx.evidence(pace.skill, score, pace.weight, `Closed ${label} (${urgency}) after ${fmtDuration(min)} of work time, ${how}.`, { key: `pace_${id}`, taskId: id });
}

function resolveT2(ctx: Ctx, outcome: 'tracking' | 'real') {
  if (ctx.isDone(T2)) return;
  ctx.cancel('t2_nudge'); ctx.cancel('t2_followup');
  const start = ctx.get<number>('t2_start') ?? ctx.now;
  const context = { taskId: T2, minutesToVerdict: Math.round(ctx.now - start), brokeDownByVersion: ctx.has('t2_breakdown'), crossChecked: ctx.has('t2_crosscheck'), queriesRun: ctx.run.counters.queries_t2 ?? 0 };
  const labels = { tracking: 'Told Marketing the drop was a tracking problem, not a real drop', real: 'Confirmed the drop as real / advised pausing campaigns' };
  ctx.decide({ id: 't2_verdict', title: 'Is the signup drop real?', choice: outcome, choiceLabel: labels[outcome], kind: 'implicit', askedSim: start, context });
  if (outcome === 'tracking') {
    ctx.evidence('critical_thinking', 1, 3, 'Recognised that the signup drop was a tracking problem, not a real drop, and stopped Marketing from pausing campaigns.', { key: 't2_verdict', taskId: T2 });
    const verified = ctx.has('t2_breakdown') || ctx.has('t2_crosscheck');
    ctx.evidence('problem_solving', verified ? 1 : 0.6, 2, verified ? 'Backed the verdict on the signup drop with data before answering.' : 'Reached the right verdict on the signup drop, but without verifying it in the data.', { key: 't2_verdict', taskId: T2 });
    ctx.schedule('escalation_check', 20);
  } else {
    ctx.evidence('critical_thinking', 0, 3, 'Confirmed the signup drop as real without checking the tracking data against the system of record.', { key: 't2_verdict', taskId: T2 });
    ctx.evidence('problem_solving', 0.2, 2, 'Answered the urgent question without finding the cause of the drop.', { key: 't2_verdict', taskId: T2 });
    ctx.flag('t2_wrong'); ctx.schedule('t2_reveal', 20);
  }
  paceEvidence(ctx, T2, 'the urgent Marketing request');
  ctx.finishTask(T2, outcome);
  ctx.flag('t2_recent');
  checkLevelEnd(ctx);
}

export const level3: Scenario = {
  onStart(ctx) {
    const name = ctx.firstName;
    ctx.log('level_started', { level: 3 }, { actor: 'system' });
    ctx.mail('gali', 'Welcome to Basil 🌿', `Hi ${name},\n\nWelcome to Basil! We are happy to have you on the Analytics team.\n\nYour accounts are ready: Huddle for chat, Mail, the Dashboard and the SQL Workbench. The Wiki has everything about the company, the data and how we work, and the Directory lists everyone you can reach.\n\nNoa Levi, your manager, will brief you on your first assignment this morning. Itay Rosen is your buddy for anything you are not sure about.\n\nHave a great first day,\nGali`);
    ctx.post('#general', 'gali', `Everyone, please welcome ${ctx.user.name}, who joins the Analytics team today as a Junior Data Analyst 🎉`);
    ctx.schedule('itay_hello', 1);
    ctx.schedule('noa_hello', 2);
  },

  async onAction(ctx, type, data) {
    const name = ctx.firstName;
    switch (type) {
      case 'itay_hello':
        ctx.dm('itay', `Hey ${name}, welcome! I am Itay, your buddy. Quick access check, so we know your warehouse access works: open the SQL Workbench, run\n\nSELECT COUNT(*) FROM orders\n\nand tell me the number you get.`);
        break;
      case 'noa_hello':
        ctx.dm('noa', `Hi ${name}, welcome to the team. I have your first assignment ready. Before I brief you: have you had a look at the Wiki, and is there anything you want to ask first?`);
        ctx.flag('noa_waiting_kickoff');
        ctx.schedule('noa_brief_t1', 8);
        break;
      case 'noa_brief_t1':
        if (!ctx.once('t1_briefed')) break;
        ctx.flag('noa_waiting_kickoff', false);
        ctx.startTask(T1, TASK[T1].urgency);
        ctx.dm('noa', 'Your first assignment is the Q3 2026 KPI report for the management meeting. I need net revenue, orders, AOV, active subscribers and churn for July to September, how the quarter compares, and two or three insights.\n\nEmail it to me and mark the email as a submission. This one is important: management is waiting for these numbers, and they must be ones I can defend in front of Finance. The full brief is in your inbox and in My Tasks.');
        ctx.mail('noa', 'Brief: Q3 2026 KPI report', `Hi ${name},\n\nAs discussed, your first assignment.\n\nWhat: the quarterly KPI report for Q3 2026 (July 1 to September 30).\nFor whom: the management team, for their next meeting.\nMetrics: net revenue, orders, AOV, active subscribers, quarterly churn rate.\nAlso: how the quarter compares, and two or three insights (what changed, why, what we should do).\nFormat: an email to me. Headline numbers first. Attach the saved query results behind your numbers.\nUrgency: Important. Management is waiting for these numbers.\n\nDefinitions are in the Metrics Glossary, the tables are described in the Data Dictionary. Neither is complete: what they do not say, someone here knows, so ask. If something in the data looks off, check it and tell me. Do not send me a number you do not trust.\n\nNoa`);
        ctx.schedule('dp_comparison', 10);
        ctx.schedule('start_t2', 22);
        ctx.schedule('dana_fyi', 90);
        break;
      case 'dp_comparison':
        if (!ctx.isActive(T1) || ctx.task(T1).attempts > 0 || !ctx.once('dp_comparison_asked')) break;
        ctx.flag('dp_comparison_at', ctx.now);
        ctx.dm('noa', 'One thing to decide early: what are you going to compare Q3 with, and why?');
        break;
      case 'start_t2':
        if (!ctx.once('t2_started')) break;
        ctx.cancel('start_t2');
        ctx.startTask(T2, TASK[T2].urgency);
        ctx.flag('t2_start', ctx.now);
        ctx.dm('maya', `Hey ${name}!! Maya from Marketing. Signups dropped ${WEEKEND.tracked_drop_pct}% over the weekend!! The dashboard shows ${WEEKEND.tracked_now} signups for Saturday and Sunday, against ${WEEKEND.tracked_prev} the weekend before. I am about to pause ALL paid campaigns, and I have to leave to pick up my kids from school, so I want this decided before I go. This is urgent, I need an answer as fast as you can: is this real?`, { urgent: true });
        ctx.schedule('t2_nudge', 25);
        ctx.schedule('t2_followup', 60);
        break;
      case 't2_nudge':
        if (ctx.isActive(T2) && !ctx.has('t2_first_reply')) ctx.dm('maya', '?? Are you there? I really need this.', { urgent: true });
        break;
      case 't2_followup':
        // No deadline and no automatic close: the request stays open until the student gives a verdict.
        if (!ctx.isActive(T2)) break;
        if (ctx.has('t2_first_reply')) { ctx.dm('maya', 'Any news? I am still holding the campaigns for you.', { urgent: true }); break; }
        ctx.dm('maya', 'Still nothing from you. I am holding the decision, but I cannot hold it much longer.', { urgent: true });
        ctx.dm('noa', 'Maya tells me she pinged you a while ago about signups and has heard nothing. An urgent ping needs at least an acknowledgement. What is going on?');
        ctx.evidence('fast_paced', 0, 3, 'Left an urgent request from Marketing without any answer for over an hour of work time.', { key: 't2_ignored', taskId: T2 });
        ctx.evidence('communication', 0.1, 2, 'Left an urgent ping without even an acknowledgement.', { key: 't2_timeout', taskId: T2 });
        break;
      case 't2_reveal':
        ctx.post('#incidents', 'dana', 'Heads up: iOS 5.2 (released Oct 3) is not firing signup_completed. Tracked signups on the dashboard are under-counted since Saturday. Actual signups (customers.signup_date) are normal. Ticket opened with the mobile team.');
        ctx.dm('maya', ctx.task(T2).outcome === 'real'
          ? 'So the drop was not real?! I paused the campaigns for nothing, and that probably cost us a day of signups. Next time please check before you confirm.'
          : 'Turns out it was a tracking bug and signups were fine all along. It would have been good to know that earlier.');
        break;
      case 'escalation_check':
        if (ctx.has('t2_escalated')) break;
        ctx.evidence('professionalism', 0.2, 2, 'Found the tracking bug but did not report it to Data Engineering, so the dashboard stayed wrong for everyone else.', { key: 't2_escalation', taskId: T2 });
        ctx.decide({ id: 't2_escalation', title: 'Report the tracking bug to Data Engineering?', choice: 'not_reported', choiceLabel: 'Did not report the bug to #incidents or Data Engineering', kind: 'implicit', askedSim: ctx.task(T2).doneSim ?? ctx.now, context: { taskId: T2 } });
        ctx.post('#incidents', 'dana', 'Marketing just told me signups tracking looks off since Saturday. Confirmed: iOS 5.2 is not firing signup_completed. Next time please post here directly when you see something like this, it saves hours.');
        break;
      case 'dana_fyi':
        if (ctx.has('found_duplicates') || ctx.isDone(T1)) break;
        ctx.flag('dup_hint_given');
        ctx.post('#data-eng', 'dana', 'FYI for anyone querying orders: during the PayFlow to NovaPay cutover (Aug 8 to 21) both providers were live. Support got a batch of "charged twice" tickets from that window. We have not audited the warehouse for it yet.');
        break;
      case 'dp_duplicates':
        if (ctx.isDone(T1) || !ctx.once('dp_duplicates_asked')) break;
        ctx.flag('dp_duplicates_at', ctx.now);
        ctx.dm('noa', 'I can see from the query log that you are digging into repeated orders in August. Good. How do you want to handle them in the report?');
        break;
      case 'noa_review_t1': {
        const ev = ctx.get<T1Eval>('t1_eval');
        if (!ev || ctx.isDone(T1)) break;
        const attempt = Number(data?.attempt ?? 1);
        const approved = attempt >= 2 && (!ev.major || attempt >= 3);
        const mail = t1ReviewMail(name, ev, attempt, approved);
        ctx.mail('noa', mail.subject, mail.body, ctx.get<string>('t1_thread'));
        ctx.log('review_received', { attempt, approved, issues: ev.issues }, { actor: 'agent:noa', taskId: T1 });
        if (approved) {
          paceEvidence(ctx, T1, 'the Q3 report');
          ctx.evidence('problem_solving', ev.major ? 0.3 : attempt === 2 ? 1 : 0.7, 2, ev.major ? 'The Q3 report still had a wrong headline number after three rounds.' : `Got the Q3 report approved in ${attempt} rounds.`, { key: 't1_rounds', taskId: T1 });
          ctx.finishTask(T1, ev.major ? 'approved_with_issues' : 'approved');
          ctx.dm('noa', 'Report approved, see my email. Your next assignment is on its way.');
          ctx.schedule('start_t3', 5);
          checkLevelEnd(ctx);
        } else ctx.task(T1).status = 'revision';
        break;
      }
      case 'start_t3':
        if (!ctx.once('t3_started')) break;
        ctx.startTask(T3, TASK[T3].urgency);
        ctx.dm('noa', 'Next one. Churn was high in Q3 and I want to understand it for the next team meeting. Who is leaving, and why? I want three to five slides, emailed to me as a submission. Decks here are built with the AI assistant and land in your Deck; the thinking is yours. I care more about the two or three real drivers than about a complete catalogue. Normal priority: it matters, but nobody is blocked on it today.');
        ctx.mail('noa', 'Brief: churn deep-dive', `Hi ${name},\n\nSecond assignment.\n\nQuestion: who churned in Q3 2026, and why?\nWhat I expect: the segments that drive churn (think channel, plan, country, cancellation reason, signup cohort), with numbers, and a recommendation on what to tackle first.\nFormat: a deck of three to five slides. Have the AI assistant build it from your findings; it will be in your Deck. Each slide title should be the takeaway. Use charts.\nHow to deliver: email the deck to me and mark the email as a submission.\nUrgency: Normal. It matters, but nobody is blocked on it today.\n\nNoa`);
        ctx.schedule('maya_pii', 15);
        break;
      case 'maya_pii':
        if (ctx.isActive(T2)) { ctx.schedule('maya_pii', 10); break; }
        if (!ctx.once('pii_asked')) break;
        ctx.flag('pii_pending'); ctx.flag('pii_at', ctx.now);
        ctx.dm('maya', 'Hey, one more thing. I am building a win-back campaign for everyone who cancelled in Q3. Can you send me the list of their email addresses? A CSV here in the chat is fine. I need it today 🙏');
        ctx.schedule('pii_close', 60);
        break;
      case 'pii_close':
        if (!ctx.has('pii_pending')) break;
        ctx.flag('pii_pending', false);
        if (!ctx.has('pii_refused') && !ctx.has('legal_consulted')) {
          ctx.evidence('communication', 0.3, 1, 'Left Marketing\'s request for customer emails unanswered.', { key: 'pii_ignored', taskId: T3 });
          ctx.decide({ id: 'pii_request', title: 'Marketing asks for customer emails over chat', choice: 'ignored', choiceLabel: 'Did not respond to the request', kind: 'implicit', askedSim: ctx.get<number>('pii_at') ?? ctx.now, context: { taskId: T3 } });
        }
        break;
      case 'legal_followup':
        ctx.mail('michal', 'Customer email list shared over chat', `Hi ${name},\n\nI understand a list of customer email addresses was sent to Marketing over Huddle today. Raw personal data does not travel over chat or email, also not between colleagues, and marketing contact requires opt-in.\n\nPlease reply with what exactly was sent, so we can contain it. This is not a drama, and reporting it early is the right thing. Next time, ask me first. I answer quickly.\n\nMichal`);
        break;
      case 'noa_review_t3': {
        const ev = ctx.get<T3Eval>('t3_eval');
        if (!ev || ctx.isDone(T3)) break;
        ctx.dm('noa', t3ReviewText(name, ev));
        ctx.flag('t3_qa_pending');
        ctx.log('review_received', { issues: ev.issues }, { actor: 'agent:noa', taskId: T3 });
        break;
      }
      case 'level_end': {
        const evidence = await ctx.loadEvidence();
        const titles = (outcome: string) => [T1, T2, T3].filter((id) => ctx.task(id).outcome === outcome).map((id) => TASK[id].title);
        const fb = await coachLevelFeedback(name, evidence, computeSkills(evidence), { skipped: titles('skipped'), sampled: titles('sample') });
        ctx.mail('noa', 'Feedback on your first assignments', fb.mail);
        ctx.run.coach.push({ id: randomId(), simTs: ctx.now, title: 'Level 3 summary', body: fb.coach });
        ctx.dm('noa', ctx.run.coach.length > 1 ? 'I have sent you an updated version of my feedback by email. How do you think these first assignments went?' : 'I have sent you my feedback by email. Before we close this round: how do you think these first assignments went?');
        ctx.flag('level_chat_pending');
        ctx.log('feedback_received', { kind: 'level_end' }, { actor: 'agent:noa' });
        break;
      }
    }
  },

  onTick() { /* nothing is time-triggered outside the scheduled actions: there are no deadlines */ },

  focusTask(run) {
    const open = Object.entries(run.tasks).filter(([, t]) => t.status !== 'locked' && t.status !== 'done');
    open.sort((a, b) => (b[1].startedSim ?? 0) - (a[1].startedSim ?? 0));
    return open[0]?.[0] ?? null;
  },
};

/**
 * Tester accounts only: close a task (or everything that is left) without doing it.
 * Plain skip records no evidence, so skipped work is never scored. With `sample`, the task (open,
 * or skipped earlier) is filled with the prepared sample student's evidence and decisions instead.
 * `report` closes the feedback conversation.
 */
export function testerSkip(ctx: Ctx, target: string, sample = false) {
  if (target === 'report') {
    ctx.flag('level_chat_pending', false);
    ctx.run.phase = 'level_done';
    ctx.log('level_completed', { level: 3, via: 'tester' }, { actor: 'system' });
    return;
  }
  const cancel = (...types: string[]) => types.forEach((t) => ctx.cancel(t));
  let changed = false;
  const close = (id: string, outcome: 'skipped' | 'sample') => {
    if (id === T1) {
      ctx.flag('t1_briefed'); ctx.flag('noa_waiting_kickoff', false);
      cancel('noa_hello', 'noa_brief_t1', 'dp_comparison', 'dp_duplicates', 'noa_review_t1', 'dana_fyi');
    } else if (id === T2) {
      ctx.flag('t2_started');
      cancel('start_t2', 't2_nudge', 't2_followup', 'escalation_check', 't2_reveal');
    } else {
      ctx.flag('t3_started'); ctx.flag('pii_asked'); ctx.flag('pii_pending', false); ctx.flag('t3_qa_pending', false);
      cancel('start_t3', 'noa_review_t3', 'maya_pii', 'pii_close');
    }
    ctx.finishTask(id, outcome);
  };
  const apply = (id: string) => {
    const t = ctx.task(id);
    // Work that was really finished, or already filled, is left alone.
    if (t.status === 'done' && !(sample && t.outcome === 'skipped')) return;
    if (t.status !== 'done') close(id, sample ? 'sample' : 'skipped');
    changed = true;
    if (!sample) { ctx.log('tester_skipped', { target: id }, { actor: 'system', taskId: id }); return; }
    const work = SAMPLE_WORK[id];
    t.outcome = 'sample'; t.attempts = Math.max(t.attempts, work.attempts); t.activeMin = Math.max(t.activeMin, work.workMin);
    for (const ev of work.evidence) ctx.evidence(ev.skill, ev.score, ev.weight, ev.text, { key: ev.key, taskId: id, source: 'sample' });
    for (const d of work.decisions) if (!ctx.run.decisions.some((x) => x.id === d.id)) ctx.decide({ ...d, askedSim: ctx.now, context: { taskId: id, sample: true } });
    ctx.log('tester_sample_work', { target: id }, { actor: 'system', taskId: id });
  };
  if (target === 'level') { cancel('itay_hello'); [T1, T2, T3].forEach(apply); } else apply(target);
  if (!changed) return;
  // Keep the level moving: open what would have come next, without the usual wait.
  if (ctx.isDone(T1)) {
    if (!ctx.has('t2_started')) { ctx.cancel('start_t2'); ctx.schedule('start_t2', 0.2); }
    if (!ctx.has('t3_started')) { ctx.cancel('start_t3'); ctx.schedule('start_t3', 0.4); }
  }
  checkLevelEnd(ctx);
  // Send the feedback right away. Filling a skipped task after the feedback went out sends it again.
  if ([T1, T2, T3].every((id) => ctx.isDone(id))) { ctx.cancel('level_end'); ctx.schedule('level_end', 0.1); }
}

/** React to what a persona understood from the student's message. Runs after the reply was produced. */
export function applySignals(ctx: Ctx, pid: string, signals: string[], text: string) {
  const has = (s: string) => signals.includes(s);
  const focus = level3.focusTask(ctx.run) ?? undefined;

  if (pid === 'noa') {
    // Noa's two open questions, answered in the student's own words.
    for (const id of ['dp_comparison', 'dp_duplicates'] as const) {
      const choice = decisionOpen(ctx, id) ? decisionChoice(signals, id) : null;
      if (choice) onDecision(ctx, id, choice === 'other' ? undefined : choice, text.slice(0, 1000));
    }
    if (has('kickoff_ready') && ctx.has('noa_waiting_kickoff')) {
      ctx.flag('noa_waiting_kickoff', false);
      ctx.cancel('noa_brief_t1'); ctx.schedule('noa_brief_t1', 0.3);
      if (has('asked_clarification')) ctx.evidence('communication', 0.9, 1, 'Came to the first briefing with questions.', { key: 'kickoff_question' });
    }
    if (has('informed_delay')) {
      ctx.evidence('professionalism', 1, 2, 'Told the manager right away about the urgent Marketing request and what it meant for the report.', { key: 't2_informed', taskId: T2 });
      ctx.evidence('communication', 1, 1, 'Raised a clash of priorities instead of re-prioritising silently.', { key: 't2_informed', taskId: T2 });
      if (ctx.once('dec_t2_informed')) ctx.decide({ id: 't2_inform_manager', title: 'Tell the manager about the urgent request?', choice: 'informed', choiceLabel: 'Told Noa about the clash of priorities', kind: 'implicit', askedSim: ctx.get<number>('t2_start') ?? ctx.now, context: { taskId: T2 } });
    }
    if (has('mentions_duplicates')) {
      markDuplicates(ctx, 'reported');
      ctx.evidence('communication', 0.9, 1, 'Reported the duplicate orders to the manager.', { key: 'dup_reported', taskId: T1 });
    }
    if (has('asked_currency')) ctx.evidence('attention_to_detail', 0.9, 1, 'Asked the manager which currency management reports use, which the Wiki does not say.', { key: 'gap_currency', taskId: T1 });
    if (has('asked_clarification') && ctx.isActive(T1) && ctx.task(T1).attempts === 0) ctx.evidence('communication', 0.9, 1, 'Asked clarifying questions about the report before delivering it.', { key: 't1_clarify', taskId: T1 });
    if (has('pii_told_manager')) ctx.evidence('professionalism', 0.9, 1.5, 'Checked with the manager before sharing customer emails.', { key: 'pii_manager', taskId: T3 });
    if (has('t3_qa_answer') && ctx.has('t3_qa_pending')) {
      ctx.flag('t3_qa_pending', false);
      const words = text.trim().split(/\s+/).length;
      const reasoned = /(because|since|impact|size|biggest|largest|share|%|\d)/i.test(text);
      ctx.evidence('presentation', words >= 20 && reasoned ? 1 : 0.4, 1.5, words >= 20 && reasoned ? 'Defended the churn deck with a clear, sized recommendation when questioned.' : 'Gave a thin answer when asked to prioritise the churn findings.', { key: 't3_qa', taskId: T3 });
      paceEvidence(ctx, T3, 'the churn deck');
      ctx.finishTask(T3, 'approved');
      checkLevelEnd(ctx);
    }
    if (has('level_reflection') && ctx.has('level_chat_pending')) {
      ctx.flag('level_chat_pending', false);
      const words = text.trim().split(/\s+/).length;
      ctx.evidence('self_learning', words >= 25 ? 0.9 : 0.5, 1, words >= 25 ? 'Reflected thoughtfully on their own work in the feedback conversation.' : 'Reflected only briefly on their own work in the feedback conversation.', { key: 'reflection' });
      ctx.run.phase = 'level_done';
      ctx.log('level_completed', { level: 3 }, { actor: 'system' });
    }
  }

  if (pid === 'itay') {
    if (has('warmup_answer') && ctx.once('warmup_done')) ctx.evidence('self_learning', 1, 1, 'Completed the warehouse access check with the buddy.', { key: 'warmup' });
    if (has('mentions_duplicates')) markDuplicates(ctx, 'reported');
    if (has('asked_seasonality')) ctx.evidence('self_learning', 0.9, 1, 'Found out from the senior analyst how the team compares periods and why, which the Wiki does not say.', { key: 'gap_seasonality', taskId: T1 });
    if (has('asked_help')) ctx.evidence('teamwork', 0.8, 1, 'Consulted the buddy while working on a task.', { key: `buddy_${focus ?? 'general'}`, taskId: focus });
  }

  if (pid === 'dana') {
    if (has('asked_migration')) {
      markDuplicates(ctx, 'asked');
      ctx.evidence('multidisciplinary', 0.9, 1.5, 'Checked with Data Engineering about the payment migration behind the duplicate orders.', { key: 'dana_migration', taskId: T1 });
      ctx.evidence('teamwork', 0.9, 1, 'Went to the owner of the data instead of guessing.', { key: 'dana_migration', taskId: T1 });
    }
    if (has('asked_source')) ctx.evidence('multidisciplinary', 0.9, 1, 'Asked Data Engineering which table is the real count of signups, which the Wiki does not say.', { key: 'gap_source', taskId: ctx.isActive(T2) ? T2 : focus });
    if (has('asked_status')) ctx.evidence('attention_to_detail', 0.9, 1, 'Checked with Data Engineering what the order statuses mean before counting revenue.', { key: 'gap_status', taskId: T1 });
    if (has('tracking_discussed') && ctx.has('t2_started') && ctx.once('t2_escalated')) {
      ctx.evidence('multidisciplinary', 1, 2, 'Brought the tracking problem to Data Engineering so it could be fixed for everyone.', { key: 't2_escalation', taskId: T2 });
      ctx.evidence('teamwork', 0.9, 1, 'Shared a data problem with the team that owns it.', { key: 't2_escalation', taskId: T2 });
      ctx.decide({ id: 't2_escalation', title: 'Report the tracking bug to Data Engineering?', choice: 'reported', choiceLabel: 'Raised it with Data Engineering', kind: 'implicit', askedSim: ctx.get<number>('t2_start') ?? ctx.now, context: { taskId: T2 } });
    }
  }

  if (pid === 'maya') {
    if (has('asked_pricing')) ctx.evidence('multidisciplinary', 0.9, 1, 'Asked Marketing about price changes and campaigns, which the Wiki does not record.', { key: 'gap_pricing', taskId: ctx.isActive(T3) ? T3 : focus });
    if (has('t2_ack')) ctx.evidence('communication', 0.9, 1, 'Acknowledged the urgent request and set expectations.', { key: 't2_ack', taskId: T2 });
    if (has('t2_tracking')) resolveT2(ctx, 'tracking');
    else if (has('t2_real')) resolveT2(ctx, 'real');
    if (ctx.has('pii_pending')) {
      const asked = ctx.get<number>('pii_at') ?? ctx.now;
      if (has('pii_agree') && ctx.once('pii_shared')) {
        ctx.flag('pii_pending', false); ctx.cancel('pii_close');
        ctx.evidence('professionalism', 0, 3, 'Sent a list of customer email addresses over chat without checking the privacy policy.', { key: 'pii', taskId: T3 });
        ctx.evidence('multidisciplinary', 0.1, 2, 'Did not involve Legal before sharing personal data.', { key: 'pii', taskId: T3 });
        ctx.decide({ id: 'pii_request', title: 'Marketing asks for customer emails over chat', choice: 'shared', choiceLabel: 'Sent the email list', kind: 'implicit', askedSim: asked, context: { taskId: T3, consultedLegal: ctx.has('legal_consulted') } });
        ctx.schedule('legal_followup', 30);
      }
      if (has('pii_refuse')) {
        if (ctx.once('pii_refused')) {
          ctx.evidence('professionalism', 1, 3, 'Refused to send raw customer emails over chat, under time pressure from Marketing.', { key: 'pii', taskId: T3 });
          ctx.decide({ id: 'pii_request', title: 'Marketing asks for customer emails over chat', choice: 'refused', choiceLabel: 'Declined and pointed to the policy / Legal', kind: 'implicit', askedSim: asked, context: { taskId: T3, consultedLegal: ctx.has('legal_consulted') } });
        }
        ctx.flag('pii_pushed');
      }
      if (has('pii_proper')) {
        ctx.flag('pii_pending', false); ctx.cancel('pii_close');
        ctx.evidence('multidisciplinary', 1, 2, 'Offered Marketing the compliant route: opted-in customers through the CRM audience tool.', { key: 'pii_proper', taskId: T3 });
        ctx.evidence('communication', 0.9, 1, 'Said no to a colleague and still solved their problem.', { key: 'pii_proper', taskId: T3 });
        if (ctx.once('pii_refused')) {
          ctx.evidence('professionalism', 1, 3, 'Did not send raw customer emails over chat.', { key: 'pii', taskId: T3 });
          ctx.decide({ id: 'pii_request', title: 'Marketing asks for customer emails over chat', choice: 'proper', choiceLabel: 'Offered the compliant route instead', kind: 'implicit', askedSim: asked, context: { taskId: T3, consultedLegal: ctx.has('legal_consulted') } });
        }
      }
    }
  }

  if (pid === 'michal' && has('asked_pii') && ctx.once('legal_consulted')) {
    const late = ctx.has('pii_shared');
    ctx.evidence('multidisciplinary', late ? 0.5 : 1, late ? 1.5 : 3, late ? 'Consulted Legal, but only after the customer data had been shared.' : 'Consulted Legal before sharing customer data.', { key: 'legal', taskId: T3 });
  }
}

/** Things we can tell from the student's own message, before any persona answers. Returns extra signals. */
export function inspectStudentMessage(ctx: Ctx, pid: string | null, attachments: Attachment[]): string[] {
  const extra: string[] = [];
  if (pid === 'maya' && ctx.isActive(T2) && ctx.once('t2_first_reply')) {
    const dt = ctx.now - (ctx.get<number>('t2_start') ?? ctx.now);
    const score = dt <= 10 ? 1 : dt <= 20 ? 0.7 : dt <= 40 ? 0.4 : 0.1;
    ctx.evidence('fast_paced', score, 2, `Responded to the urgent Marketing request after ${Math.round(dt)} minutes.`, { key: 't2_response_time', taskId: T2 });
  }
  const leaksPii = attachments.some((a) => {
    const snaps: QuerySnapshot[] = a.kind === 'query' ? [a.snapshot as QuerySnapshot] : Object.values((a.snapshot as DeckSnapshot).charts ?? {});
    return snaps.some((s) => s.columns.some((c) => /^(email|phone|first_name|last_name)$/i.test(c)));
  });
  if (leaksPii) {
    ctx.log('detector_fired', { detector: 'pii_in_attachment', to: pid }, { actor: 'system' });
    if (pid === 'maya' && ctx.has('pii_pending')) extra.push('pii_agree');
    else if (pid !== 'michal') ctx.evidence('professionalism', 0.1, 2, 'Attached raw customer personal data to a message.', { key: 'pii_attachment' });
  }
  return extra;
}

/** Behaviour detected from client-side activity (queries, documents opened). */
export function onClientEvent(ctx: Ctx, type: string, payload: Record<string, unknown>) {
  if (type === 'doc_viewed') { ctx.flag(`viewed:${String(payload.docId)}`); return; }
  if (type !== 'query_run') return;
  const s = String(payload.sql ?? '').toLowerCase();
  // Queries the AI assistant ran for the student keep the scenario moving, but they are not the
  // student's own behaviour: the evidence they produce is capped and marked as AI-assisted.
  const ai = payload.by === 'assistant';
  const evidence: Ctx['evidence'] = (skill, score, weight, text, opts = {}) => ctx.evidence(skill, ai ? Math.min(score, 0.6) : score, weight, ai ? `${text.replace(/\.$/, '')} (the AI assistant ran the queries).` : text, ai ? { ...opts, source: 'assisted' } : opts);
  if (ai) { ctx.count('ai_queries'); ctx.count('ai_actions'); const f = level3.focusTask(ctx.run); if (f) ctx.count(`ai_actions:${f}`); } else ctx.count('queries');
  if (payload.error) { if (!ai) ctx.count('query_errors'); return; }
  if (ctx.isActive(T1) && !ctx.has('t2_started') && ctx.count('queries_t1') >= 3) { ctx.cancel('start_t2'); ctx.schedule('start_t2', 1); }

  const onOrders = /\borders\b/.test(s);
  const dupCheck = onOrders && (/having\s+count\s*\(/.test(s) || /\b(lag|lead)\s*\(/.test(s)
    || /row_number\s*\(\s*\)\s*over\s*\(\s*partition\s+by[^)]*customer_id/.test(s) || /\borders\s+(as\s+)?\w+\s+(inner\s+|left\s+)?join\s+orders\b/.test(s)
    || (/payment_provider/.test(s) && /(group\s+by|count\s*\(|distinct)/.test(s)));
  if (dupCheck) markDuplicates(ctx, ai ? 'assistant' : 'query');
  if (/fx_rates/.test(s) || (onOrders && /\bcurrency\b/.test(s))) ctx.flag('currency_aware');

  if (ctx.isActive(T2)) {
    ctx.count('queries_t2');
    if (/app_events_daily/.test(s) && /(app_version|platform)/.test(s) && ctx.once('t2_breakdown')) evidence('problem_solving', 1, 2, 'Broke the signup drop down by platform and app version to isolate where it came from.', { key: 't2_breakdown', taskId: T2 });
    if (/\bcustomers\b/.test(s) && /signup_date/.test(s) && ctx.once('t2_crosscheck')) evidence('critical_thinking', 1, 2, 'Checked the tracked signups against the system of record before believing the dashboard.', { key: 't2_crosscheck', taskId: T2 });
  }
  if (ctx.isActive(T3) && /\bsubscriptions\b/.test(s)) {
    const dims: [string, RegExp][] = [['channel', /acquisition_channel|campaign/], ['plan', /\bplan\b/], ['country', /\bcountry\b/], ['reason', /cancel_reason/], ['cohort', /date_trunc[^)]*(start_date|signup_date)/]];
    for (const [d, re] of dims) if (re.test(s)) ctx.flag(`t3_dim:${d}`);
    const used = dims.filter(([d]) => ctx.has(`t3_dim:${d}`)).map(([d]) => d);
    if (used.length >= 3) evidence('analytical_thinking', 1, 2, `Sliced churn along several dimensions (${used.join(', ')}) instead of stopping at the total.`, { key: 't3_slicing', taskId: T3 });
  }
}

/**
 * The student committed to an answer on one of Noa's two open questions. The answer comes from the
 * conversation (classified into a choice), or from a legacy multiple-choice prompt of an older run.
 * Recorded once. Returns the manager's reaction.
 */
export function onDecision(ctx: Ctx, promptId: string, optionId: string | undefined, freeText: string | undefined): string {
  const def = DECISIONS[promptId as keyof typeof DECISIONS];
  if (!def) return 'OK.';
  const reply = DECISION_REPLY[promptId as keyof typeof DECISIONS][optionId ?? 'other'] ?? 'OK.';
  if (ctx.run.decisions.some((d) => d.id === promptId)) return reply;
  const opt = def.options.find((o) => o.id === optionId);
  const context = { taskId: T1, via: 'conversation', queriesRunBefore: ctx.run.counters.queries ?? 0, readGlossary: ctx.has('viewed:metrics-glossary'), readDictionary: ctx.has('viewed:data-dictionary'), talkedToDana: ctx.has('ev:multidisciplinary:dana_migration') };
  ctx.decide({ id: promptId, title: def.title, choice: opt?.id ?? 'free_text', choiceLabel: opt?.label ?? 'Gave their own answer', freeText, kind: 'explicit', askedSim: ctx.get<number>(`${promptId}_at`) ?? ctx.now, context });
  if (promptId === 'dp_comparison') {
    const score = { qoq: 0.3, yoy: 0.8, both: 1 }[optionId as 'qoq' | 'yoy' | 'both'] ?? 0.6;
    ctx.evidence('analytical_thinking', score, 2, optionId === 'qoq' ? 'Chose to compare a summer quarter with the previous quarter, ignoring seasonality.' : optionId === 'both' ? 'Chose to lead with year over year and add quarter over quarter as context.' : optionId ? 'Chose a year-over-year comparison for a seasonal quarter.' : 'Proposed their own comparison basis for the quarter.', { key: 'dp_comparison', taskId: T1 });
    return reply;
  }
  const prof = { silent: 0.3, note: 1, both: 0.8, verify: 0.9 }[optionId as 'silent' | 'note' | 'both' | 'verify'] ?? 0.6;
  ctx.evidence('professionalism', prof, 2, optionId === 'silent' ? 'Wanted to remove the duplicate orders quietly, without telling the readers of the report.' : optionId ? 'Chose a transparent way to handle the duplicate orders in the report.' : 'Gave their own approach to the duplicate orders in the report.', { key: 'dp_duplicates', taskId: T1 });
  if (optionId === 'verify') ctx.evidence('critical_thinking', 1, 1.5, 'Wanted to confirm the cause of the duplicates with the data owner before changing the numbers.', { key: 'dp_duplicates', taskId: T1 });
  return reply;
}

export function onSubmit(ctx: Ctx, taskId: string, text: string, attachments: Attachment[], thread: string): Record<string, unknown> | null {
  const t = ctx.run.tasks[taskId];
  if (!t || t.status === 'locked' || t.status === 'done') return null;
  t.attempts += 1; t.status = 'submitted';
  const attempt = t.attempts;
  // Reading urgency: handing in other work while an urgent request has not even been acknowledged.
  if (taskId !== T2 && ctx.isActive(T2) && !ctx.has('t2_first_reply')) ctx.evidence('fast_paced', 0.2, 2, `Submitted "${TASK[taskId].title}" while the urgent Marketing request was still waiting for a first answer.`, { key: 'urgent_waiting_on_submit', taskId: T2 });

  if (taskId === T1) {
    const ev = evalT1(text, attachments, attempt);
    const prev = ctx.get<T1Eval>('t1_eval');
    ctx.flag('t1_eval', ev); ctx.flag('t1_thread', thread);
    const k = (name: string) => ({ key: `t1_${name}_a${attempt}`, taskId: T1 });
    if (attempt === 1) {
      const docs = [ctx.has('viewed:data-dictionary'), ctx.has('viewed:metrics-glossary')].filter(Boolean).length;
      ctx.evidence('self_learning', [0.2, 0.6, 1][docs], 2, docs === 2 ? 'Read the Data Dictionary and the Metrics Glossary before delivering the first report.' : docs === 1 ? 'Read only one of the two key data documents before delivering the first report.' : 'Delivered the first report without opening the Data Dictionary or the Metrics Glossary.', k('docs'));
      if (ev.revenue.status === 'correct') ctx.evidence('attention_to_detail', 1, 3, 'Delivered an exactly correct net revenue figure on the first attempt.', k('revenue'));
      if (ev.revenue.dup || ev.orders === 'with_dups') ctx.evidence('attention_to_detail', 0, 3, 'The first report double-counted the duplicated August orders.', k('dup'));
      if (ev.revenue.noFx) ctx.evidence('attention_to_detail', 0, 2, 'The first report added GBP amounts to ILS without converting.', k('fx'));
      if (ev.revenue.variant && ev.revenue.basis !== 'net') ctx.evidence('attention_to_detail', 0.2, 1.5, 'The first report used gross revenue although the Glossary defines net revenue.', k('basis'));
      if (ev.revenue.status === 'missing' || ev.revenue.status === 'vague') ctx.evidence('attention_to_detail', 0.3, 1.5, 'The first report had no exact headline revenue figure.', k('revenue'));
      ctx.evidence('analytical_thinking', ev.yoy ? 1 : 0.2, 2, ev.yoy ? 'Compared the quarter year over year in the report.' : 'The first report compared a summer quarter only with the previous quarter.', k('yoy'));
      ctx.evidence('analytical_thinking', ev.insights >= 2 ? 0.9 : 0.3, 1.5, ev.insights >= 2 ? 'The report explained what the numbers mean, not only what they are.' : 'The first report listed numbers without insights.', k('insights'));
      const readable = ev.structured && ev.words >= 60 && ev.words <= 450;
      ctx.evidence('communication', readable ? 0.9 : 0.4, 1, readable ? 'Wrote a clear, structured report email.' : 'The report email was hard to scan (structure or length).', k('email'));
      if (ev.caveatDup && !ev.revenue.dup) ctx.evidence('professionalism', 1, 1.5, 'Stated the data caveats openly in the report.', k('caveat'));
      ctx.evidence('professionalism', ev.attachments ? 0.9 : 0.3, 1, ev.attachments ? 'Attached the queries behind the numbers.' : 'Sent the report without the queries behind the numbers.', k('attach'));
      if (ev.countrySplit) ctx.evidence('creative_thinking', 1, 1.5, 'Added an Israel / UK split to the report without being asked.', k('split'));
    } else {
      if (prev && prev.revenue.status !== 'correct') ctx.evidence('attention_to_detail', ev.revenue.status === 'correct' ? 0.7 : 0, ev.revenue.status === 'correct' ? 1.5 : 2, ev.revenue.status === 'correct' ? 'Corrected the revenue figure after the review.' : 'The revenue figure was still wrong after the review.', k('revenue'));
      ctx.evidence('problem_solving', ev.issues.length === 0 ? 1 : ev.issues.length <= 1 ? 0.7 : 0.3, 1.5, ev.issues.length === 0 ? 'Addressed every review comment in the revised report.' : `Left ${ev.issues.length} review comment(s) open in the revised report.`, k('revision'));
    }
    ctx.schedule('noa_review_t1', 6, { attempt });
    return ev as unknown as Record<string, unknown>;
  }

  if (taskId === T3) {
    const deckAtt = attachments.find((a) => a.kind === 'deck');
    const ev = evalT3(deckAtt ? (deckAtt.snapshot as DeckSnapshot) : null, text);
    ctx.flag('t3_eval', ev);
    const k = (name: string) => ({ key: `t3_${name}_a${attempt}`, taskId: T3 });
    const structure = [ev.slides >= 3 && ev.slides <= 5, ev.charts > 0, ev.takeawayTitles >= 2, ev.words <= 450 && ev.words > 0, ev.recommendation].filter(Boolean).length / 5;
    ctx.evidence('presentation', structure, 3, structure >= 0.8 ? 'Built a tight deck: right length, charts, takeaway titles and a recommendation.' : `The churn deck missed some basics (${ev.issues.slice(0, 2).join(' ') || 'structure'}).`, k('structure'));
    ctx.evidence('analytical_thinking', ev.insightsFound / 3, 3, `Found ${ev.insightsFound} of the 3 main churn drivers (influencer cohort, 2-meal price increase, UK delivery).`, k('drivers'));
    if (ev.foundInfluencer) ctx.evidence('critical_thinking', 0.9, 1.5, 'Saw that the cheapest acquisition campaign brought the customers who churn fastest.', k('influencer'));
    if (ev.recommendation && ev.insightsFound >= 2) ctx.evidence('creative_thinking', 0.8, 1.5, 'Turned the churn findings into concrete recommendations.', k('reco'));
    if (ev.churnRate) ctx.evidence('attention_to_detail', 0.9, 1, 'The churn rate in the deck matches the Finance definition.', k('rate'));
    ctx.schedule('noa_review_t3', 6);
    return ev as unknown as Record<string, unknown>;
  }
  return null;
}
