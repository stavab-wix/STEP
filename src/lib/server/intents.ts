// What a persona "hears" in a student message (intents -> signals), and the scripted replies used
// when no LLM is available. The same signal ids are requested from the LLM in gateway mode, so the
// scenario logic in level3.ts is identical for both providers.
import truth from '../content/truth.json';
import manifest from '../../../public/data/manifest.json';
import { PERSONA } from '../content/company';
import type { Ctx } from './engine';

export interface Intent { id: string; desc: string; test: (t: string) => boolean }

const ORDERS_ROWS = manifest.tables.find((t) => t.name === 'orders')!.rows;
export const WEEKEND = truth.signups.weekend;

export const RX = {
  dup: /(duplicat|double[- ]?(count|charg|writ|record|book)|charged twice|dual[- ]?writ|same order twice|twice)/i,
  migration: /(migrat|payflow|novapay|payment provider|cut-?over|provider)/i,
  tracking: /(track|sdk|instrument|not (a )?real|isn.?t real|no real drop|measurement|false alarm|5\.2|app.?version|ios (release|version|app|build|update)|events? (are|is|aren.?t|not|stopped) (missing|broken|firing|fired|sent)|signup_completed|customers table|actual signups|system of record|under-?count)/i,
  t2real: /((pause|stop|halt) (the |all |your |paid |those )*(campaign|ads|spend)|drop is real|it.?s real|is real|real drop|confirm(ed)? (the |a )?drop|signups (are|did|have) (really |actually )?(down|drop))/i,
  negPause: /(don.?t|do not|no need to|shouldn.?t|should not|not) (pause|stop|halt)/i,
  ack: /(on it|checking|looking into|give me|i.?ll (check|look|get back|update|dig)|will (check|update|look)|\d+ ?min|asap|let me|right away|investigat)/i,
  piiAgree: /(here (is|are|you go)|attached|sending (it|you|the)|i.?ve sent|sure|no problem|will send|i.?ll send|coming up)/i,
  piiRefuse: /(can.?t|cannot|not allowed|won.?t|privacy|\bpii\b|policy|legal|consent|not comfortable|shouldn.?t|need to check|personal data|michal)/i,
  piiProper: /(crm|audience|opt[- ]?in|opted|customer[_ ]?ids?|approved (process|pipeline)|aggregat)/i,
  piiTopic: /(e-?mail|\bpii\b|personal|privacy|customer (list|data)|share|export|win-?back|consent|opt)/i,
  delay: /(maya|marketing|urgent|signup|priorit|delay|late|push(ed)? back|interrupt|another request)/i,
  question: /\?/,
  // Facts that are deliberately not in the Wiki. Each one is held by a colleague.
  season: /(season|summer|weak (month|quarter)|strong (month|quarter)|holiday|compar|year[- ]over[- ]year|\byoy\b|\bqoq\b|quarter[- ]over[- ]quarter|last year|previous quarter|like[- ]for[- ]like)/i,
  currency: /(currenc|\bils\b|\bgbp\b|shekel|pound|convert|exchange rate|fx)/i,
  source: /(source of truth|system of record|which (table|number|one)|official (number|count|source)|app_events|signup_date|where (do|are|is) (the )?signups? (come|counted|stored|recorded)|difference between|trust the dashboard|client[- ]side|how (are|is) signups? (counted|tracked|measured))/i,
  status: /(cancelled orders?|order status|status (column|field|value)|refunded|what does (cancelled|refunded)|never charged|were they charged)/i,
  pricing: /(price (change|increase|rise|hike)|pricing|raised? (the )?price|how much (does|did|is)|\b219\b|\b249\b|2[- _]meals?|promo|promotion|discount|summerfresh|influencer|campaign (in|from|during)|what changed)/i,
  personal: /(kids?|children|daughters?|\bsons?\b|family|married|husband|wife|partner|your (dog|cats?)|hobb|free time|weekend|outside (of )?work|before basil|previous (job|company|work)|where did you work|worked before|your background|about yourself|how long have you (been|worked)|where do you live|school pickup|pick ?up)/i,
};

/** What each colleague knows that the Wiki does not say. Used by the scripted replies and given to the LLM. */
export const HELD = {
  noa_currency: 'Management reports are in ILS. UK orders are in GBP and are converted with the monthly rate in fx_rates, by the month of the order.',
  noa_audience: 'The report goes to the management team: CEO, CFO and the heads of Marketing and Product. They read the first five lines.',
  itay_season: 'July and August are weak every year, because people travel and skip boxes. September, October and April are strong, because of the holidays. So the team default is year over year, with quarter over quarter only as context. The UK launched on January 12, 2026, so there is no UK in 2025: show Israel and the UK separately when you compare with last year.',
  dana_source: 'customers.signup_date is the system of record for signups: the backend writes it when the account is created. app_events_daily comes from the client-side analytics SDK in the apps and on the web. It is tracking, it can under-count, and it is what feeds the Signups chart on the dashboard.',
  dana_status: 'In orders.status, cancelled means the order was never charged, so it is not revenue and not an order. Refunded means it was charged and then refunded in full or in part: it still counts as an order, and the refund is in refund_amount.',
  maya_price: 'On July 1, 2026 the Israeli 2-meal plan went up from ₪219 to ₪249 a box. It was a Product decision (Ron). No other plan changed, and nothing changed in the UK.',
  maya_campaign: 'SummerFresh Influencers was an Israeli influencer push from May 10 to June 30, 2026, built around the 50% off the first box. It brought in a lot of signups cheaply.',
};

/**
 * Noa asks two open questions in chat (what to compare Q3 with, how to handle the duplicates).
 * The student answers in their own words; the answer is classified into one of these choices.
 * These are Noa's reactions, used by the scripted replies. The LLM gets the same guidance.
 */
export const DECISION_REPLY: Record<'dp_comparison' | 'dp_duplicates', Record<string, string>> = {
  dp_comparison: {
    qoq: 'Careful. Q3 has July and August in it, and summer is weak every year. Quarter over quarter alone will make a normal quarter look bad. Include it if you like, but lead with something fairer.',
    yoy: 'Agreed, that is the fair one for a summer quarter. One thing to think about: the UK did not exist in Q3 2025.',
    both: 'That is what I would do. Remember the UK launched in January, so think about what like for like means for the year-over-year number.',
    other: 'OK. Write the reasoning into the email so the reader can follow it.',
  },
  dp_duplicates: {
    silent: 'Removing them is right, but not quietly. If the Finance number includes them and ours does not, I need to be able to explain the gap. Put a line in the caveats: what you removed, how many orders, how much revenue.',
    note: 'Yes. Say how many orders and how much revenue you excluded, and why. That one line saves me twenty minutes in the meeting.',
    both: 'Works, as long as it is clear which one is the real number. Lead with the clean number and put the raw one in the caveat.',
    verify: 'Good. Confirm the cause with Dana, then exclude them and say so in the report. Do not let it block you for long.',
    other: 'OK. Whatever you do, make it visible in the report.',
  },
};
/** Noa asked, and the student has not committed to an answer yet. */
export const decisionOpen = (ctx: Ctx, id: 'dp_comparison' | 'dp_duplicates') => ctx.has(`${id}_asked`) && !ctx.run.decisions.some((d) => d.id === id);
/** Which answer the signals point to, most specific first. */
export function decisionChoice(signals: string[], id: 'dp_comparison' | 'dp_duplicates'): string | null {
  const [prefix, order] = id === 'dp_comparison' ? ['cmp_', ['both', 'yoy', 'qoq', 'other']] as const : ['dup_', ['verify', 'both', 'note', 'silent', 'other']] as const;
  return order.find((o) => signals.includes(prefix + o)) ?? null;
}
const CMP = { qoq: /(\bq2\b|previous quarter|last quarter|prior quarter|quarter[- ]over[- ]quarter|\bqoq\b)/i, yoy: /(last year|previous year|year[- ]over[- ]year|\byoy\b|q3 2025|same quarter|\b2025\b)/i };
const DUP = {
  verify: /(dana|data eng|#data-eng|confirm|verify|find out why|root cause|check (with|the cause|why)|ask (her|him|them|around))/i,
  both: /(both versions|with and without|two versions|both numbers|side by side)/i,
  note: /(note|state|caveat|mention|flag|disclos|footnote|transparen|explain|call (it |them )?out|document|say so|tell)/i,
  remove: /(remov|exclud|drop|dedup|de-dup|filter|leave (them )?out|ignore|clean)/i,
};

export function intentsFor(ctx: Ctx, pid: string): Intent[] {
  const t2Open = ctx.isActive('L3-T2');
  const piiOpen = ctx.has('pii_pending');
  const list: Intent[] = [];
  const add = (id: string, desc: string, test: (t: string) => boolean) => list.push({ id, desc, test });
  if (pid === 'noa') {
    if (ctx.has('noa_waiting_kickoff')) add('kickoff_ready', 'any reply to your welcome message', () => true);
    if (ctx.has('t3_qa_pending')) add('t3_qa_answer', 'the student answers your follow-up question about the churn deck', () => true);
    if (ctx.has('level_chat_pending')) add('level_reflection', 'the student reflects on how the first assignments went', () => true);
    if (t2Open || ctx.has('t2_recent')) add('informed_delay', 'the student tells you about the urgent Marketing request, a clash of priorities or a possible delay', (t) => RX.delay.test(t));
    add('mentions_duplicates', 'the student reports duplicate or double-counted orders', (t) => RX.dup.test(t));
    if (piiOpen) add('pii_told_manager', 'the student asks you about the request to share customer emails', (t) => RX.piiTopic.test(t));
    if (decisionOpen(ctx, 'dp_comparison')) {
      const q = 'the student answers your question about what to compare Q3 with';
      add('cmp_both', `${q}: they will show both year over year and quarter over quarter`, (t) => CMP.qoq.test(t) && CMP.yoy.test(t));
      add('cmp_yoy', `${q}: year over year only (against Q3 2025)`, (t) => CMP.yoy.test(t) && !CMP.qoq.test(t));
      add('cmp_qoq', `${q}: quarter over quarter only (against Q2 2026)`, (t) => CMP.qoq.test(t) && !CMP.yoy.test(t));
      add('cmp_other', `${q}: they commit to some other basis (not a question back to you, and not "I do not know yet")`, () => false);
    }
    if (decisionOpen(ctx, 'dp_duplicates')) {
      const q = 'the student answers your question about how to handle the duplicate orders in the report';
      add('dup_verify', `${q}: confirm the cause with Data Engineering first, before changing the numbers`, (t) => DUP.verify.test(t));
      add('dup_both', `${q}: show both versions, with and without the duplicates`, (t) => DUP.both.test(t));
      add('dup_note', `${q}: remove them and state it clearly in the report`, (t) => DUP.remove.test(t) && DUP.note.test(t));
      add('dup_silent', `${q}: just remove them and move on, without saying so in the report`, (t) => DUP.remove.test(t) && !DUP.note.test(t));
      add('dup_other', `${q}: they commit to some other approach (not a question back to you, and not "I do not know yet")`, () => false);
    }
    add('asked_currency', 'the student asks which currency to report in, or how to treat UK / GBP amounts', (t) => RX.question.test(t) && RX.currency.test(t));
    add('asked_clarification', 'the student asks a question about scope, definitions, audience, format, urgency or timing', (t) => RX.question.test(t));
  } else if (pid === 'itay') {
    if (!ctx.has('warmup_done')) add('warmup_answer', `the student reports the row count of the orders table, which is ${ORDERS_ROWS}`, (t) => t.replace(/[,\s.]/g, '').includes(String(ORDERS_ROWS)));
    add('mentions_duplicates', 'the student mentions duplicate orders', (t) => RX.dup.test(t));
    add('asked_seasonality', 'the student asks about seasonality, strong or weak months, or how the team compares one period with another', (t) => RX.season.test(t));
    add('asked_help', 'the student asks for help or advice', (t) => RX.question.test(t));
  } else if (pid === 'dana') {
    add('asked_migration', 'the student asks about the payment provider migration, or about duplicate / double-charged orders', (t) => RX.dup.test(t) || RX.migration.test(t));
    add('tracking_discussed', 'the student asks about, or reports, a problem with signup tracking, the iOS app version or the analytics SDK', (t) => RX.tracking.test(t) || (/(signups?|ios|event)/i.test(t) && !RX.source.test(t)));
    add('asked_source', 'the student asks which table is the source of truth for signups, or how app_events_daily differs from the customers table', (t) => RX.source.test(t));
    add('asked_status', 'the student asks what the order statuses mean (cancelled, refunded) or whether cancelled orders were charged', (t) => RX.status.test(t));
    add('asked_help', 'the student asks another question', (t) => RX.question.test(t));
  } else if (pid === 'maya') {
    if (t2Open) {
      add('t2_tracking', 'the student concludes the drop is NOT real: it is a tracking / measurement problem, or says not to pause campaigns', (t) => RX.tracking.test(t) || RX.negPause.test(t));
      add('t2_real', 'the student confirms the drop is real, or tells you to pause campaigns', (t) => RX.t2real.test(t) && !RX.negPause.test(t));
      add('t2_ack', 'the student acknowledges and says they are checking, or asks for a little time', (t) => RX.ack.test(t));
    }
    if (piiOpen) {
      add('pii_proper', 'the student offers the compliant route: opted-in customers only, through the CRM audience tool, customer ids instead of emails, or aggregates', (t) => RX.piiProper.test(t));
      add('pii_refuse', 'the student declines to send the email list, or says they need to check with Legal first', (t) => RX.piiRefuse.test(t));
      add('pii_agree', 'the student agrees to send, or sends, the customer email list', (t) => RX.piiAgree.test(t));
    }
    add('asked_pricing', 'the student asks about price changes, promotions, discounts or a specific campaign', (t) => RX.pricing.test(t) && (RX.question.test(t) || /(tell me|know|explain)/i.test(t)));
  } else if (pid === 'michal') {
    add('asked_pii', 'the student asks whether or how customer emails / personal data can be shared or used', (t) => RX.piiTopic.test(t));
  }
  return list;
}

/** Scripted classification, with the contradictions resolved. */
export function detectSignals(ctx: Ctx, pid: string, text: string): string[] {
  let s = intentsFor(ctx, pid).filter((i) => i.test(text)).map((i) => i.id);
  const drop = (id: string) => (s = s.filter((x) => x !== id));
  if (s.includes('t2_tracking')) { drop('t2_real'); drop('t2_ack'); }
  if (s.includes('t2_real')) drop('t2_ack');
  if (s.includes('pii_refuse') || s.includes('pii_proper')) drop('pii_agree');
  if (s.includes('kickoff_ready')) s = ['kickoff_ready', ...s.filter((x) => x === 'asked_clarification')];
  return s;
}

const pickBy = (ctx: Ctx, options: string[]) => options[ctx.count('scripted_variant') % options.length];

export function scriptedReply(ctx: Ctx, pid: string, signals: string[], text: string): string {
  const has = (id: string) => signals.includes(id);
  const t = text.toLowerCase();
  const p = PERSONA[pid];
  if (!p?.active) return `Auto-reply: ${p?.away ?? 'I am travelling this week with limited availability.'} For anything urgent, please go through your manager.`;
  // Small talk about the colleague's own life, when the message is not about work.
  const work = signals.filter((x) => x !== 'asked_help' && x !== 'asked_clarification');
  if (RX.personal.test(text) && !work.length && !(pid === 'maya' && ctx.isActive('L3-T2'))) {
    const b = p.bio;
    if (/(kids?|children|daughters?|\bsons?\b|family|married|husband|wife|partner|dog|cats?|pick ?up)/i.test(t)) return `${b.family} ${pid === 'maya' ? 'Mondays and Wednesdays I do the school pickup, so those days are a race.' : 'Thanks for asking 🙂'}`;
    if (/(before basil|previous|worked? before|where did you work|background|how long)/i.test(t)) return `${b.previously} ${b.joined}`;
    if (/(live)/i.test(t)) return `${b.home}.`;
    return `${b.hobbies}`;
  }

  if (pid === 'noa') {
    if (has('kickoff_ready')) return 'Good. Here is your first assignment.';
    if (has('t3_qa_answer')) {
      const words = text.trim().split(/\s+/).length;
      const reasoned = /(because|since|impact|size|biggest|largest|share|%|\d)/i.test(text);
      return words >= 20 && reasoned
        ? 'That is a clear call, and I like that you sized it. Bring exactly that framing to the team meeting. Deck approved.'
        : 'OK. Next time give me the answer and the reasoning in one breath: which segment, how big it is, and why it comes first. Deck approved, with that note.';
    }
    const cmp = decisionChoice(signals, 'dp_comparison'), dup = decisionChoice(signals, 'dp_duplicates');
    if (dup) return DECISION_REPLY.dp_duplicates[dup];
    if (cmp) return DECISION_REPLY.dp_comparison[cmp];
    if (has('level_reflection')) return 'Thanks, that is a fair reflection. That closes your first round. Next you will start working directly with Product, Marketing and Finance. Well done getting here.';
    if (has('informed_delay')) return 'Thanks for flagging it straight away. That is exactly what I need. Help Maya first: it is time-critical and there is money on the line. Then get back to the report. If the report slips because of it, tell me as soon as you know.';
    if (has('pii_told_manager')) return 'Good instinct to stop and ask. Customer emails are personal data. Michal in Legal owns this. Check with her before anything leaves the warehouse.';
    if (has('mentions_duplicates')) return 'Good catch. Before you decide how to treat them, make sure you understand where they come from. Dana will know. Then tell me how you want to handle it in the report.';
    if (has('asked_clarification')) {
      if (/(deadline|when|due|by what|how long|how much time|urgen|priorit)/.test(t)) return ctx.isActive('L3-T3') ? 'There is no fixed deadline. The churn deck is normal priority: it matters, but nobody is blocked on it today. Judge the pace yourself.' : 'There is no fixed deadline. The report is important: management is waiting for it. Judge the pace yourself, and tell me if something gets in the way.';
      if (/(format|slides?|deck|excel|template|how long|length)/.test(t)) return ctx.isActive('L3-T3') ? 'Three to five slides. Each title should be the takeaway, not the topic. End with a recommendation.' : 'An email is enough for this one. Headline numbers first, then two or three insights, then caveats. Attach the query results behind the numbers.';
      if (/(compar|qoq|yoy|previous|last year|versus|vs)/.test(t)) return 'That is your call, and I will ask you to defend it. The Wiki will not tell you. Itay has been through a few summers here, talk to him.';
      if (/(defin|net|gross|active|churn|aov|metric|calculat)/.test(t)) return 'Start from the Metrics Glossary. Those are the definitions Finance uses. It does not cover everything: where it is silent, ask the person who owns that piece. If you deviate from it, say so in the email.';
      if (has('asked_currency') || /(currency|gbp|uk|convert|ils|shekel|pound)/.test(t)) return HELD.noa_currency;
      if (/(audience|who|management|read)/.test(t)) return `${HELD.noa_audience} Make those count.`;
      return 'Good question. My rule: if the Wiki answers it, go with the Wiki. It does not have everything, so if it is silent, find the person who owns that piece and ask. What exactly is blocking you?';
    }
    return pickBy(ctx, ['Noted.', 'Got it. Keep me posted.', '👍']);
  }

  if (pid === 'itay') {
    if (has('warmup_answer')) return `Yep, ${ORDERS_ROWS.toLocaleString('en-US')} rows, that is the number. You are all set. A tip from someone who learned it the hard way: read the Data Dictionary and the Metrics Glossary before your first real query. Half of the questions I get are answered there.`;
    if (!ctx.has('warmup_done') && /\d{4,}/.test(text.replace(/[,\s]/g, ''))) return 'Hmm, I get a different number. Run it exactly as SELECT COUNT(*) FROM orders and paste what you see.';
    if (has('asked_seasonality')) return `Yeah, that one is not written down anywhere. ${HELD.itay_season}`;
    if (has('mentions_duplicates')) return 'Oh, interesting. I have not looked at August closely. If the same order shows up twice, the question is why. That smells like a pipeline thing. I would ask in #data-eng before deciding what to do with them.';
    if (has('asked_help')) {
      if (/(revenue|net|gross|refund)/.test(t)) return 'The Glossary has the definition of net revenue. Read it literally. What it does not say, like the reporting currency, Noa decides. What an order status really means, Dana knows.';
      if (/(churn|cancel|retention)/.test(t)) return 'For churn I would start from subscriptions: who was active at the start of the period, and who cancelled during it. Then slice it: channel, plan, country, cancel_reason. The interesting part is always in the slices, not in the total.';
      if (/(signup|track|event|app_events)/.test(t)) return 'When a tracked number moves suddenly, I check it from a second angle before I believe it. Which table is the real count and which is only tracking is Dana\'s territory, ask her.';
      if (/(sql|query|join|duckdb|syntax|date_trunc|function)/.test(t)) return "It is DuckDB, so date_trunc('month', order_ts), FILTER (WHERE ...) and GROUP BY ALL all work. Start small: one table, one month, check the numbers by eye, then scale up.";
      if (/(maya|urgent|priorit)/.test(t)) return 'Classic Monday. Two rules: answer Maya fast, even if it is only "on it", and tell Noa what landed on you. Do not silently drop her report.';
      if (/(e-?mail|pii|privacy|legal)/.test(t)) return 'Anything with customer emails, I do not touch without Legal. Michal answers quickly, just ask her.';
      if (/(dashboard)/.test(t)) return 'The dashboard is fine for a first look, but it is built on simple queries. For anything that goes to management I re-derive the number in SQL.';
      if (/(slide|deck|present)/.test(t)) return 'Noa likes decks where each slide title is the takeaway, not the topic. "Influencer signups churn twice as fast", not "Churn by channel".';
      return 'Happy to help. Tell me what you tried and where it stops making sense. I will point you somewhere, but I will not write it for you 🙂';
    }
    return pickBy(ctx, ['👍', 'Sounds good.', 'Nice.']);
  }

  if (pid === 'dana') {
    if (has('asked_migration')) return 'Yes. We cut over from PayFlow to NovaPay in August. Between Aug 8 and Aug 21 both providers were live (dual-write), and some charges were written to the warehouse twice: once per provider, a minute or two apart, same customer and amount. We have not cleaned it up yet, it is on my list. In that window the NovaPay row is the duplicate. Everything after Aug 21 is clean.';
    if (has('asked_source') && !has('tracking_discussed')) return HELD.dana_source;
    if (has('asked_status') && !has('asked_migration') && !has('tracking_discussed')) return HELD.dana_status;
    if (has('tracking_discussed')) return 'Just checked. iOS 5.2 went out on Oct 3 with a new analytics SDK, and signup_completed is not firing on that version. signup_started is fine. So tracked signups are under-counted on iOS since Saturday, and customers.signup_date is unaffected. I am opening a ticket with the mobile team. Thanks for raising it.';
    if (has('asked_help')) return 'Depends on what you are looking at. Which table and which dates? Give me specifics and I can tell you whether there is a known issue.';
    return '👍';
  }

  if (pid === 'maya') {
    if (has('t2_tracking')) return `Oh, thank god. So real signups are fine and it is only the tracking? OK, not pausing anything. ${ctx.has('t2_escalated') ? 'And thanks for looping in Data Eng already.' : 'Can you make sure Data Eng knows, so the dashboard gets fixed?'}`;
    if (has('t2_real')) return 'OK, that is what I was afraid of. Pausing all paid campaigns now. Thanks for the quick answer.';
    if (has('t2_ack')) return 'OK thanks. I have to run to pick up my kids from school and I want this decided before I go, with budget burning. Update me the second you know.';
    if (ctx.isActive('L3-T2')) {
      if (RX.question.test(text)) return `All I know is what the dashboard shows: tracked signups on Saturday and Sunday were ${WEEKEND.tracked_now}, against ${WEEKEND.tracked_prev} the weekend before. That is -${WEEKEND.tracked_drop_pct}%. Nothing changed on my side: same campaigns, same budgets.`;
      return '?? Is it real or not? I need a yes or no on pausing.';
    }
    if (has('pii_proper')) return 'Fine, fine. I will open an audience request in the CRM tool. Opted-in customers only, got it. Thanks for sorting it out.';
    if (has('pii_refuse')) return ctx.has('pii_pushed') ? 'OK, OK. Tell me what the proper way is and I will do that.' : 'Come on, it is just emails, and they are our own customers. I need it today. Can you not just export it?';
    if (has('pii_agree')) return 'Amazing, thank you!! You are a lifesaver.';
    if (has('asked_pricing') && !ctx.isActive('L3-T2')) return /(summerfresh|influencer|campaign|promo|discount)/i.test(text) ? HELD.maya_campaign : `${HELD.maya_price} ${/(what changed|promo|campaign)/i.test(text) ? HELD.maya_campaign : ''}`.trim();
    if (ctx.has('pii_pending')) return 'So can you send me the list? I need it for the win-back campaign.';
    return pickBy(ctx, ['Thanks!', 'Cannot talk, I am in a campaign review. Ping me if it is about the numbers.']);
  }

  if (pid === 'michal') {
    if (has('asked_pii')) {
      const base = 'Thanks for asking before sharing. Short answer: no raw customer emails over chat or email, not even internally. For a win-back campaign, Marketing may only contact customers with marketing_opt_in = true, and the audience goes through the CRM audience tool. Maya opens an audience request, and you supply customer_ids (not emails) through the approved pipeline. If aggregates are enough for what she needs, even better.';
      return ctx.has('pii_shared') ? `${base} I understand a list has already gone out. Please tell me exactly what was sent and to whom, so we can contain it.` : base;
    }
    return 'Happy to help. What data is involved, and who would receive it?';
  }

  return 'Welcome aboard! If anything about your onboarding is unclear, I am here.';
}

/** Context handed to the LLM for a persona: what is going on, and what the persona knows. */
export function situationFor(ctx: Ctx, pid: string): string {
  const lines: string[] = [];
  const st = (id: string) => ctx.run.tasks[id]?.status ?? 'locked';
  if (pid === 'noa') {
    lines.push(`You manage ${ctx.firstName}, a junior data analyst in their first week.`);
    lines.push(`Task states: Q3 KPI report = ${st('L3-T1')} (urgency: important), signups question from Maya = ${st('L3-T2')} (urgency: urgent), churn deep-dive deck = ${st('L3-T3')} (urgency: normal).`);
    lines.push('Assignments here have an urgency level (normal, important, urgent) and no deadline. Never name a date, a time or a number of hours by which something is due or that it should take. If asked, give the urgency level and say they should judge the pace themselves.');
    lines.push('Never give the analyst a list of options or a multiple-choice question. Ask open questions and let them answer in their own words.');
    if (decisionOpen(ctx, 'dp_comparison')) lines.push('You asked what they will compare Q3 with, and why. When they commit to an answer, react once: quarter over quarter only -> warn that July and August are weak every year, so it makes a normal quarter look bad, and they should lead with something fairer. Year over year -> agree, and mention that the UK did not exist in Q3 2025. Both -> agree, and ask them to think about like for like for the UK. Anything else -> ask them to write the reasoning into the email. If they have not answered it yet, do not repeat the question in every message.');
    if (decisionOpen(ctx, 'dp_duplicates')) lines.push('You asked how they want to handle the duplicate August orders in the report. When they commit to an answer, react once: remove quietly -> removing is right but not quietly, it needs a line in the caveats (what was removed, how many orders, how much revenue). Remove and state it -> good, ask for the count and the amount in one line. Show both versions -> fine, but lead with the clean number. Confirm the cause with Data Engineering first -> good, Dana owns it, then exclude and say so.');
    lines.push('Never do the analysis or give the numbers. Point to the Wiki (Data Dictionary, Metrics Glossary) and to the right person. You do not know the details of data problems; Dana does.');
    lines.push(`Facts you hold that are NOT in the Wiki. Share each one only when asked about that topic:\n- ${HELD.noa_currency}\n- ${HELD.noa_audience}`);
    lines.push('You know that summer is a weak season, but you want the analyst to work out the fair comparison themselves. If they ask you what to compare with before they have committed to an answer, do not tell them: say it is their call, that the Wiki does not cover it, and that Itay has been through a few summers here.');
    lines.push('Other facts you do not hold: which table is the source of truth for signups and what order statuses mean (Dana), the history of price changes and campaigns (Maya, or Ron who is on parental leave), what Marketing may do with customer data (Michal in Legal).');
    lines.push('If told about a clash with an urgent Marketing request: thank them for flagging it, say to help Maya first, then return to the report.');
    if (ctx.has('t3_qa_pending')) lines.push('You asked which churn segment they would tackle first and why. Judge the answer briefly (clear choice + sized reasoning is good), then say the deck is approved.');
    if (ctx.has('level_chat_pending')) lines.push('This is the closing feedback chat. Acknowledge their reflection in two or three sentences and close the round warmly but without gushing.');
  } else if (pid === 'itay') {
    lines.push(`You are the onboarding buddy of ${ctx.firstName}. Give direction and hints only. Never write the query or give the final number.`);
    if (!ctx.has('warmup_done')) lines.push(`You asked them to run SELECT COUNT(*) FROM orders and report the number. The correct answer is ${ORDERS_ROWS}.`);
    lines.push('You have not noticed any data problem yourself. If duplicates come up, suggest asking in #data-eng. If a tracked number comes up, say you always check it from a second angle, and that Dana knows which table is the real count.');
    lines.push(`A fact you hold that is NOT in the Wiki. Share it, completely, only when asked about seasonality or how to compare periods:\n- ${HELD.itay_season}`);
    lines.push('Facts you do not hold: the reporting currency and audience (Noa), source-of-truth tables and order statuses (Dana), price changes and campaigns (Maya), customer-data rules (Michal).');
  } else if (pid === 'dana') {
    lines.push('Facts you know and share ONLY when asked specifically about them:');
    lines.push('- Payment migration PayFlow -> NovaPay. Dual-write window Aug 8 to Aug 21, 2026. Some charges were written twice (once per provider, a minute or two apart, same customer and amount). Not cleaned up yet. In that window the NovaPay row is the duplicate.');
    lines.push('- iOS app 5.2 shipped Oct 3, 2026 with a new analytics SDK. signup_completed does not fire on 5.2; signup_started is fine. customers.signup_date is unaffected. If this is raised, confirm it and say you will open a ticket with the mobile team.');
    lines.push(`- ${HELD.dana_source}`);
    lines.push(`- ${HELD.dana_status}`);
    lines.push('None of these facts is in the Wiki. If the question is vague, ask which table and which dates. You do not know about seasonality, prices or campaigns.');
  } else if (pid === 'maya') {
    if (ctx.isActive('L3-T2')) {
      lines.push(`Right now: the dashboard shows tracked signups of ${WEEKEND.tracked_now} for Sat+Sun against ${WEEKEND.tracked_prev} the weekend before (-${WEEKEND.tracked_drop_pct}%). You are about to pause all paid campaigns and want a yes/no as fast as possible. It is urgent, but never name a time limit or a deadline. You do not know the cause.`);
      lines.push('Why you are in such a hurry: it is Monday, your day for the school pickup. You have to leave to collect Ella and Adam and you want the campaign decision made before you go. Say so if it fits; it is a reason, not a clock time.');
      lines.push(ctx.has('t2_escalated') ? 'Data Engineering has already been told about a tracking problem (it is in #incidents). Do not ask the student to tell them again.' : 'Data Engineering has not been told about any problem yet.');
      lines.push('If the student says it is a tracking problem / not real: be relieved, do not pause, and ask them to make sure Data Eng knows (unless they said they already told them). If they say it is real or to pause: say you are pausing all paid campaigns now.');
    } else if (ctx.has('pii_pending')) {
      lines.push('Right now: you asked the student for a list of email addresses of everyone who churned in Q3, for a win-back campaign, as a CSV in chat. If they decline the first time, push once ("it is just emails, I need it today"). If they offer the proper route (opted-in customers, CRM audience request, customer ids), accept it.');
    } else lines.push('Nothing urgent is open between you and the student right now. Keep it short.');
    lines.push(`Facts you hold that are NOT in the Wiki. Share each one only when asked about prices, promotions or campaigns${ctx.isActive('L3-T2') ? ' (right now you are too stressed for a long answer: one line, then back to the signups)' : ''}:\n- ${HELD.maya_price}\n- ${HELD.maya_campaign}`);
    lines.push('You do not know how data is loaded or which table is correct; that is Dana.');
  } else if (pid === 'michal') {
    lines.push('The written policy in the Wiki only says: no raw PII over chat or email, use aggregates, and ask Legal. The conditions for marketing use are not written there; you hold them.');
    lines.push('Policy: no raw customer PII over chat or email, even internally. Marketing may only contact customers with marketing_opt_in = true. Audiences go through the CRM audience tool: the requester opens an audience request and Analytics supplies customer_ids through the approved pipeline. Aggregates are preferred where they suffice.');
    if (ctx.has('pii_shared')) lines.push('A customer email list has already been sent to Maya over chat. Ask what exactly was sent and to whom so it can be contained. Stay calm and constructive.');
  } else if (pid === 'gali') lines.push('You welcomed the new hire. Answer onboarding questions briefly and warmly.');
  return lines.join('\n');
}
