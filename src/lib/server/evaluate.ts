// Rule-based evaluation of deliverables against the hidden ground truth (truth.json).
// These checks are deterministic; in gateway mode the Coach LLM adds a qualitative read on top.
import truth from '../content/truth.json';
import { SKILL_BY_ID } from '../content/skills';
import type { Attachment, DeckSnapshot, Evidence, QuerySnapshot, SkillScore } from '../shared/types';

const Q3 = truth.periods.q3_2026;
type Variant = { revenue: number; orders: number };
const VARIANTS = Q3.variants as Record<string, Variant>;

export interface FoundNumber { value: number; pct: boolean }

/** Pull numbers out of free text: "11,683,132", "11.68M", "₪11.7 million", "44.8%". */
export function extractNumbers(text: string): FoundNumber[] {
  const out: FoundNumber[] = [];
  const re = /(?<![\w.])(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*(million|mil|mn|m|k|thousand|%)?(?![\w])/gi;
  for (const m of text.matchAll(re)) {
    let v = parseFloat(m[1].replace(/,/g, '') + (m[2] ?? ''));
    const suf = (m[3] ?? '').toLowerCase();
    if (suf === 'm' || suf === 'mn' || suf === 'mil' || suf === 'million') v *= 1e6;
    else if (suf === 'k' || suf === 'thousand') v *= 1e3;
    out.push({ value: v, pct: suf === '%' });
  }
  return out;
}
function attachmentNumbers(atts: Attachment[]): FoundNumber[] {
  const out: FoundNumber[] = [];
  for (const a of atts) {
    const snaps: QuerySnapshot[] = a.kind === 'query' ? [a.snapshot as QuerySnapshot] : Object.values((a.snapshot as DeckSnapshot).charts ?? {});
    for (const s of snaps) for (const row of s.rows.slice(0, 60)) for (const cell of row) {
      const v = typeof cell === 'number' ? cell : typeof cell === 'string' && /^-?\d+(\.\d+)?$/.test(cell) ? Number(cell) : NaN;
      if (Number.isFinite(v)) out.push({ value: v, pct: false });
    }
  }
  return out;
}
const near = (v: number, target: number, tol: number) => Math.abs(v / target - 1) <= tol;

export interface T1Eval {
  revenue: { status: 'correct' | 'wrong' | 'vague' | 'missing'; value?: number; variant?: string; dup: boolean; noFx: boolean; basis: string; cancelled: boolean; offPct?: number };
  orders: 'correct' | 'with_dups' | 'off' | 'missing';
  aov: boolean; activeSubs: boolean; churn: boolean;
  yoy: boolean; qoq: boolean; caveatDup: boolean; caveatFx: boolean; countrySplit: boolean;
  insights: number; words: number; structured: boolean; attachments: number;
  issues: string[]; strengths: string[]; major: boolean;
}

export function evalT1(text: string, attachments: Attachment[], attempt: number): T1Eval {
  const nums = extractNumbers(text);
  const all = [...nums, ...attachmentNumbers(attachments)];
  const lower = text.toLowerCase();

  // Net revenue: find which combination of mistakes (if any) the reported number corresponds to.
  const revenue: T1Eval['revenue'] = { status: 'missing', dup: false, noFx: false, basis: 'net', cancelled: false };
  let best: { rel: number; key: string; v: number } | null = null;
  for (const n of nums.length ? nums : all) {
    if (n.pct || n.value < 5e6 || n.value > 2e7) continue;
    for (const [key, variant] of Object.entries(VARIANTS)) {
      const rel = Math.abs(n.value / variant.revenue - 1);
      if (!best || rel < best.rel) best = { rel, key, v: n.value };
    }
  }
  if (best) {
    revenue.value = best.v;
    revenue.offPct = Math.round((best.v / Q3.revenue_net_ils - 1) * 1000) / 10;
    if (best.rel <= 0.006) {
      revenue.variant = best.key;
      revenue.dup = best.key.includes('dup1');
      revenue.noFx = best.key.includes('fx0');
      revenue.cancelled = best.key.includes('canc1');
      revenue.basis = best.key.split('_').slice(3).join('_');
      revenue.status = best.key === 'dup0_fx1_canc0_net' ? 'correct' : 'wrong';
    } else revenue.status = near(best.v, Q3.revenue_net_ils, 0.03) ? 'vague' : 'wrong';
  }

  const hasNear = (target: number, tol: number, pct = false) => all.some((n) => n.pct === pct && near(n.value, target, tol));
  const orders: T1Eval['orders'] = hasNear(Q3.orders, 0.004) ? 'correct'
    : hasNear(VARIANTS.dup1_fx1_canc0_net.orders, 0.004) || hasNear(VARIANTS.dup1_fx1_canc1_net.orders, 0.004) ? 'with_dups'
    : all.some((n) => !n.pct && n.value > 30000 && n.value < 50000) ? 'off' : 'missing';
  const aov = hasNear(Q3.aov_ils, 0.012);
  const activeSubs = hasNear(Q3.active_subs_end, 0.01);
  const churnPct = Q3.churn_rate * 100;
  const churn = all.some((n) => (n.pct && Math.abs(n.value - churnPct) <= 1.5) || (!n.pct && Math.abs(n.value - Q3.churn_rate) <= 0.015));

  const yoy = /(yoy|year[- ]over[- ]year|year on year|vs\.? q3 2025|q3 2025|q3'25|last year|2025)/i.test(text);
  const qoq = /(qoq|quarter[- ]over[- ]quarter|q2 2026|q2|previous quarter)/i.test(text);
  const caveatDup = /(duplicat|double|dual[- ]?writ|charged twice|migration|novapay)/i.test(text);
  const caveatFx = /(gbp|fx|currency|convert|exchange rate|ils)/i.test(text);
  const il = Q3.by_country.IL.revenue_ils, uk = Q3.by_country.UK.revenue_ils;
  const countrySplit = /\buk\b|united kingdom/i.test(text) && /\bil\b|israel/i.test(text)
    && all.some((n) => near(n.value, uk, 0.02) || near(n.value, il, 0.02) || (n.pct && Math.abs(n.value - (uk / (il + uk)) * 100) <= 1.5));
  const insights = text.split(/\n|(?<=[.!?])\s+/).filter((s) => /(because|driven|due to|suggest|recommend|which means|indicat|therefore|so we|insight|takeaway|we should|explain|caused)/i.test(s)).length;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const structured = /\n\s*([-*•]|\d+[.)])\s+/.test(text) || text.split('\n').filter((l) => l.trim()).length >= 5;

  const issues: string[] = [], strengths: string[] = [];
  if (revenue.status === 'missing') issues.push('I could not find a Q3 net revenue figure in the email. Put the headline number in the body, not only in an attachment.');
  if (revenue.status === 'vague') issues.push('The revenue figure is in the right area but too rounded for me to check. Give me the exact number.');
  if (revenue.status === 'wrong' && !revenue.variant) issues.push(`Your Q3 revenue is about ${Math.abs(revenue.offPct ?? 0)}% ${(revenue.offPct ?? 0) > 0 ? 'above' : 'below'} what I expect and I cannot tell why. Walk me through how it is calculated.`);
  if (revenue.dup || orders === 'with_dups') issues.push('The August numbers look too high. I think some orders are in there twice. Check for duplicates, and ask Dana about the payment migration if you have not yet.');
  if (revenue.noFx) issues.push('The revenue total looks too low. UK orders are charged in GBP, and you cannot add them to ILS without converting. See fx_rates.');
  if (revenue.variant && revenue.basis !== 'net') issues.push(`Finance reports net revenue: after discounts and refunds. Your figure looks like ${revenue.basis === 'gross' ? 'gross' : 'revenue before refunds'}. Align it with the Glossary.`);
  if (revenue.cancelled) issues.push('It looks like cancelled orders are included. Those were never charged.');
  if (!yoy) issues.push('Compare with Q3 2025. A summer quarter against Q2 alone does not tell management much.');
  if (revenue.status === 'correct' && !caveatDup) issues.push('Your numbers exclude the August duplicates, which is right, but the email does not say so. State what you excluded and how much it was worth, or Finance will ask why our number differs.');
  if (!activeSubs || !churn) issues.push('Active subscribers and churn: I get different numbers, or cannot find them. Use the Finance definitions in the Glossary.');
  if (insights < 2) issues.push('I see numbers but not the story. Give me two or three insights: what changed, why, and what we should do about it.');
  if (!attachments.length) issues.push('Attach the saved query results behind the numbers so I can trace them.');
  if (attempt >= 2 && !countrySplit) issues.push('I still do not see the Israel / UK split with numbers. Management will ask how much of the growth is the UK.');

  if (revenue.status === 'correct') strengths.push('The net revenue figure is exactly right: deduplicated, converted to ILS, net of discounts and refunds.');
  if (caveatDup && !revenue.dup) strengths.push('You stated the data caveat about the August duplicates clearly.');
  if (yoy) strengths.push('You used the year-over-year comparison, which is the fair one for a summer quarter.');
  if (insights >= 2) strengths.push('The email has a point of view, not only a table.');
  if (countrySplit) strengths.push('The Israel / UK split makes the growth story honest.');

  const major = revenue.status !== 'correct' || orders === 'with_dups';
  return { revenue, orders, aov, activeSubs, churn, yoy, qoq, caveatDup, caveatFx, countrySplit, insights, words, structured, attachments: attachments.length, issues, strengths, major };
}

export interface T3Eval {
  slides: number; charts: number; words: number; takeawayTitles: number;
  foundInfluencer: boolean; foundPrice: boolean; foundUk: boolean; reasons: boolean; churnRate: boolean; recommendation: boolean;
  insightsFound: number; issues: string[]; strengths: string[];
}

export function evalT3(deck: DeckSnapshot | null, emailText: string): T3Eval {
  const slides = deck?.slides ?? [];
  const all = [emailText, ...slides.flatMap((s) => [s.title, s.body, s.notes ?? ''])].join('\n');
  const words = slides.reduce((a, s) => a + `${s.title} ${s.body}`.trim().split(/\s+/).filter(Boolean).length, 0);
  const charts = slides.filter((s) => s.chart).length;
  const takeawayTitles = slides.filter((s) => s.title.trim().split(/\s+/).length >= 4 && /(\d|churn|drive|leave|lose|high|low|twice|more|less|fix|should|because)/i.test(s.title)).length;
  const foundInfluencer = /(influencer|summerfresh|promo[_ ]ended)/i.test(all);
  const foundPrice = /(price|pricing|249|2[_ -]?meals?)/i.test(all);
  const foundUk = /(\buk\b|united kingdom|deliver)/i.test(all);
  const reasons = /(cancel[_ ]?reason|reason)/i.test(all);
  const nums = extractNumbers(all);
  const churnRate = nums.some((n) => (n.pct && Math.abs(n.value - Q3.churn_rate * 100) <= 2) || (!n.pct && Math.abs(n.value - Q3.churn_rate) <= 0.02));
  const recommendation = /(recommend|we should|next step|action|propos|suggest|priorit)/i.test(all);
  const insightsFound = [foundInfluencer, foundPrice, foundUk].filter(Boolean).length;

  const issues: string[] = [], strengths: string[] = [];
  if (!deck) issues.push('There is no deck attached. Have the AI assistant build it, find it in your Deck, and attach it to the email.');
  else {
    if (slides.length < 3 || slides.length > 5) issues.push(`I asked for three to five slides and got ${slides.length}.`);
    if (!charts) issues.push('There is not a single chart. Show me the pattern, do not only describe it.');
    if (takeawayTitles < Math.min(2, slides.length)) issues.push('Make each slide title the takeaway ("Influencer signups churn twice as fast"), not the topic ("Churn by channel").');
    if (insightsFound === 0) issues.push('The deck stays at the total. The story is in the segments: channel, plan, country, cancel reason.');
    else if (insightsFound === 1) issues.push('You found one driver. There are at least two more worth a slide. Look at plan together with the July price change, and at the UK.');
    if (!recommendation) issues.push('It ends without a recommendation. What should we do first?');
    if (words > 450) issues.push('Too much text. Nobody reads paragraphs on a slide.');
  }
  if (insightsFound >= 2) strengths.push(`You found ${insightsFound} of the real churn drivers in the segments.`);
  if (foundInfluencer) strengths.push('You spotted that the influencer cohort (SummerFresh) churns far faster than any other channel.');
  if (foundPrice) strengths.push('You connected the 2-meal plan churn to the July price increase.');
  if (charts) strengths.push('The charts carry the argument.');
  if (recommendation) strengths.push('It ends with a clear recommendation.');
  return { slides: slides.length, charts, words, takeawayTitles, foundInfluencer, foundPrice, foundUk, reasons, churnRate, recommendation, insightsFound, issues, strengths };
}

const bullets = (items: string[]) => items.map((i) => `• ${i}`).join('\n');

export function t1ReviewMail(name: string, ev: T1Eval, attempt: number, approved: boolean): { subject: string; body: string } {
  if (approved) {
    const tail = ev.issues.length ? `\n\nStill open, for next time:\n${bullets(ev.issues)}` : '';
    return { subject: 'Re: Q3 2026 KPI report: approved', body: `Hi ${name},\n\nApproved. This goes to management as is.\n\n${ev.strengths.length ? `What worked:\n${bullets(ev.strengths)}` : 'Thanks for turning the comments around.'}${tail}\n\nNoa` };
  }
  const extra = attempt === 1 ? ['Add a split by country (Israel vs UK). The UK launched in January, so the year-over-year growth is not like for like, and management will ask.'] : [];
  const items = [...ev.issues, ...extra];
  const good = ev.strengths.length ? `\n\nWhat already works:\n${bullets(ev.strengths)}` : '';
  return { subject: 'Re: Q3 2026 KPI report: comments', body: `Hi ${name},\n\nThanks for the report. Before this goes to management, please fix the following and send it again:\n\n${bullets(items)}${good}\n\nNoa` };
}

export function t3ReviewText(name: string, ev: T3Eval): string {
  const parts = [`Thanks ${name}, I went through the deck.`];
  if (ev.strengths.length) parts.push(`What works: ${ev.strengths.join(' ')}`);
  if (ev.issues.length) parts.push(`For next time: ${ev.issues.join(' ')}`);
  parts.push('One question before I sign off. If you could fix only one of these this quarter, which one would it be, and why?');
  return parts.join('\n\n');
}

/** Manager feedback at the end of the level, composed from the collected evidence. */
export function levelFeedback(name: string, evidence: Evidence[], skills: SkillScore[], skipped: string[] = [], sampled: string[] = []) {
  evidence = evidence.filter((e) => e.source !== 'quiz');
  const strong = [...evidence].filter((e) => e.score >= 0.8).sort((a, b) => b.weight - a.weight);
  const weak = [...evidence].filter((e) => e.score <= 0.4).sort((a, b) => b.weight - a.weight);
  const uniq = (list: Evidence[]) => [...new Map(list.map((e) => [e.explanation, e])).values()].slice(0, 4).map((e) => e.explanation);
  const scored = skills.filter((s) => s.score != null).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const top = scored.slice(0, 3).map((s) => SKILL_BY_ID[s.skill].name);
  const low = scored.slice(-2).filter((s) => (s.score ?? 5) < 3.5).map((s) => SKILL_BY_ID[s.skill].name);
  const good = uniq(strong), grow = uniq(weak);
  const mail = [
    `Hi ${name},`,
    'You have finished your first round of assignments, so here is my feedback. It is based on what I saw in your work and in how you handled the week.',
    ...(skipped.length ? [`Skipped on this test account, so not part of this feedback: ${skipped.join(', ')}.`] : []),
    ...(sampled.length ? [`Filled with sample work on this test account: ${sampled.join(', ')}.`] : []),
    good.length ? `What went well:\n${bullets(good)}` : 'There were few clear highs this round. That happens in a first week.',
    grow.length ? `What I want you to work on:\n${bullets(grow)}` : 'I have no major gaps to raise. Keep the same habits when the pressure goes up.',
    'Message me in Huddle with how you think it went. I want to hear your side before we close this round.',
    'Noa',
  ].join('\n\n');
  const coach = [
    skipped.length ? `Skipped on this test account and not scored: ${skipped.join(', ')}.` : '',
    sampled.length ? `Filled with sample work on this test account: ${sampled.join(', ')}.` : '',
    top.length ? `Your strongest areas so far: ${top.join(', ')}.` : '',
    low.length ? `Areas to focus on next: ${low.join(', ')}.` : '',
    grow.length ? `Concrete things to change:\n${bullets(grow)}` : 'No specific corrections this round.',
    'Your mentor can see the evidence behind each of these and will go through it with you.',
  ].filter(Boolean).join('\n\n');
  return { mail, coach };
}
