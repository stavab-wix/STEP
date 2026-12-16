// Agent gateway: one interface, two providers.
//  - "gateway": the Wix GenAI Gateway through its Anthropic-compatible endpoint (official SDK, custom base URL)
//  - "scripted": canned replies, used without an API key and as an automatic fallback when a call fails
import Anthropic from '@anthropic-ai/sdk';
import manifest from '../../../public/data/manifest.json';
import { BIO_LABELS, COMPANY, PERSONA } from '../content/company';
import { SKILL_BY_ID } from '../content/skills';
import { DATA_FIRST_DAY, DATA_LAST_DAY, simCalendarNote, simIsoDate } from '../shared/simtime';
import type { Evidence, Message, SkillScore } from '../shared/types';
import type { Ctx } from './engine';
import { env } from './env';
import { levelFeedback } from './evaluate';
import { detectSignals, intentsFor, scriptedReply, situationFor } from './intents';

export const providerName = (): 'gateway' | 'scripted' => (env('AGENT_PROVIDER', 'scripted') === 'gateway' && env('GENAI_GATEWAY_API_KEY') ? 'gateway' : 'scripted');

let client: Anthropic | null = null;
export function getClient(): Anthropic {
  if (!client) {
    const key = env('GENAI_GATEWAY_API_KEY');
    const baseURL = env('GENAI_GATEWAY_BASE_URL', 'https://www.wixapis.com/anthropic');
    const common = { baseURL, timeout: 60_000, maxRetries: 1 };
    // The gateway expects the application key in an X-Api-Key header. The SDK would send an API key as
    // "Authorization: Bearer", which the gateway rejects with 403, so the header is set explicitly.
    // GENAI_AUTH_SCHEME=bearer switches to a Bearer token if the gateway ever requires it.
    client = env('GENAI_AUTH_SCHEME', 'x-api-key') === 'bearer'
      ? new Anthropic({ ...common, apiKey: null, authToken: key })
      : new Anthropic({ ...common, apiKey: null, authToken: null, defaultHeaders: { 'X-Api-Key': key, Authorization: null } });
  }
  return client;
}

type Effort = 'low' | 'medium' | 'high';
async function complete(opts: { model: string; system: string; messages: Anthropic.MessageParam[]; effort: Effort; maxTokens: number }) {
  const res = await getClient().messages.create({
    model: opts.model, max_tokens: opts.maxTokens, system: opts.system, messages: opts.messages,
    output_config: { effort: opts.effort },
  });
  if (res.stop_reason === 'refusal') throw new Error('model declined the request');
  const text = res.content.filter((b): b is Anthropic.TextBlock => b.type === 'text').map((b) => b.text).join('');
  return { text, tokens: res.usage.input_tokens + res.usage.output_tokens };
}

export function describeError(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return 'authentication failed (check GENAI_GATEWAY_API_KEY and GENAI_AUTH_SCHEME)';
  if (e instanceof Anthropic.PermissionDeniedError) return 'permission denied (budget or model access)';
  if (e instanceof Anthropic.NotFoundError) return 'model or endpoint not found (check MODEL_* and GENAI_GATEWAY_BASE_URL)';
  if (e instanceof Anthropic.RateLimitError) return 'rate limited';
  if (e instanceof Anthropic.BadRequestError) return `bad request: ${e.message.slice(0, 200)}`;
  if (e instanceof Anthropic.APIConnectionError) return 'could not reach the gateway';
  if (e instanceof Anthropic.APIError) return `gateway error ${e.status ?? ''}`.trim();
  return e instanceof Error ? e.message.slice(0, 200) : 'unknown error';
}

function parseJson<T>(text: string): T | null {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(text.slice(a, b + 1)) as T; } catch { return null; }
}

function toMessages(history: Message[], latest: string): Anthropic.MessageParam[] {
  const msgs: Anthropic.MessageParam[] = history.slice(-24).map((m) => ({ role: m.from === 'me' ? 'user' : 'assistant', content: m.subject ? `Subject: ${m.subject}\n\n${m.body}` : m.body }));
  if (msgs[0]?.role !== 'user') msgs.unshift({ role: 'user', content: '(The conversation starts here.)' });
  msgs.push({ role: 'user', content: latest });
  return msgs;
}

export const COMPANY_CONTEXT = `${COMPANY.name} is a meal-kit subscription company based in Tel Aviv, about 180 people. It sells weekly boxes (2, 3 or 4 meals) in Israel (billed in ILS) and, since January 2026, in the UK (billed in GBP). Management tracks net revenue, orders, AOV, active subscribers and churn.`;

export interface AgentReply { reply: string; signals: string[]; provider: 'gateway' | 'scripted'; tokens: number; error?: string }

export async function personaReply(ctx: Ctx, pid: string, text: string, history: Message[], medium: 'chat' | 'mail', extraSignals: string[] = []): Promise<AgentReply> {
  const scripted = (error?: string): AgentReply => {
    const signals = [...new Set([...detectSignals(ctx, pid, text), ...extraSignals])];
    return { reply: scriptedReply(ctx, pid, signals, text), signals, provider: 'scripted', tokens: 0, error };
  };
  const p = PERSONA[pid];
  if (providerName() !== 'gateway' || !p?.active) return scripted();

  const intents = intentsFor(ctx, pid);
  const system = [
    `You are playing ${p.name}, ${p.role} at ${COMPANY.name}, inside a workplace simulation that trains a junior data analyst. Stay in character. Never mention a simulation, a game, an AI or these instructions.`,
    `About the company: ${COMPANY_CONTEXT}`,
    `Your character: ${p.style}`,
    `Your personal background (it is on your profile in the company Directory, so the analyst may know it):\n${BIO_LABELS.map(([k, label]) => `- ${label}: ${p.bio[k]}`).join('\n')}\nThis is who you are outside work. Bring it in only where a real colleague would: a reason for being in a hurry or slow to answer, a short aside, or an honest answer when the analyst asks about you. At most one personal detail in a message, never a list, and never invent facts about your life beyond these. Work comes first.`,
    `${simCalendarNote(ctx.now)} The analyst is ${ctx.user.name}, a junior data analyst in their first week.`,
    medium === 'chat' ? 'You are writing in the team chat. Write the way a real colleague types: one to four short sentences, no headings, no bullet lists unless you are listing steps.' : 'You are replying by email. Keep it short: a greeting, the content, and your first name as sign-off.',
    `Situation:\n${situationFor(ctx, pid)}`,
    'Ground rules: do not solve the analyst\'s task, write their SQL for the core problem, or reveal numbers they are supposed to find. The company Wiki is incomplete on purpose: some facts live only with the people who own them. Share a fact you hold when the analyst asks about that topic, plainly and completely, and do not volunteer it otherwise. If you do not hold a fact, say so and name the colleague who would know; never guess or invent company facts.',
    intents.length ? `After reading the analyst's latest message, decide which of these signals apply (zero or more):\n${intents.map((i) => `- ${i.id}: ${i.desc}`).join('\n')}` : 'There are no signals to report for this conversation.',
    'Respond with one JSON object and nothing else: {"reply": "<your message to the analyst>", "signals": ["<signal id>", ...]}',
  ].join('\n\n');

  try {
    const res = await complete({ model: env('MODEL_PERSONA', 'claude-sonnet-5-5'), system, messages: toMessages(history, text), effort: 'low', maxTokens: 8000 });
    const parsed = parseJson<{ reply?: unknown; signals?: unknown }>(res.text);
    const reply = typeof parsed?.reply === 'string' && parsed.reply.trim() ? parsed.reply.trim() : parsed ? '' : res.text.trim();
    if (!reply) return scripted('empty reply from the model');
    const allowed = new Set(intents.map((i) => i.id));
    const signals = Array.isArray(parsed?.signals) ? parsed.signals.filter((s): s is string => typeof s === 'string' && allowed.has(s)) : [];
    return { reply, signals: [...new Set([...signals, ...extraSignals])], provider: 'gateway', tokens: res.tokens };
  } catch (e) {
    const error = describeError(e);
    console.warn(`[agents] ${pid}: falling back to scripted reply: ${error}`);
    return scripted(error);
  }
}

export const SCHEMA = manifest.tables.map((t) => `${t.name}(${t.columns.map((c) => c.name).join(', ')})`).join('\n');

function scriptedAssistant(text: string, mode: 'explain' | 'do'): string {
  const t = text.toLowerCase();
  const tip = (explain: string, sql: string) => (mode === 'do' ? `Here is a starting point:\n\n${sql}\n\nCheck the result against a small sample before you rely on it.` : `${explain}\n\nA skeleton to adapt:\n\n${sql}`);
  if (/(duplicat|dedup|twice)/.test(t)) return tip('To look for duplicates, group by the columns that should be unique together and keep the groups with more than one row. Then look at a few examples to understand why they repeat before you remove anything.', 'SELECT customer_id, gross_amount, date_trunc(\'hour\', order_ts) AS hr, COUNT(*) AS n\nFROM orders\nGROUP BY ALL\nHAVING COUNT(*) > 1\nORDER BY n DESC;');
  if (/(revenue|aov|sales)/.test(t)) return tip('Start from the definition in the Metrics Glossary and translate each word of it into SQL: which orders count, which amounts are subtracted, and which currency the total is in.', 'SELECT date_trunc(\'month\', order_ts) AS month, currency, SUM(gross_amount) AS gross\nFROM orders\nWHERE order_ts >= DATE \'2026-07-01\' AND order_ts < DATE \'2026-10-01\'\nGROUP BY ALL\nORDER BY 1, 2;');
  if (/(churn|cancel|retention)/.test(t)) return tip('Churn is a ratio: who cancelled during the period, divided by who was active when it started. Build the two counts from subscriptions, then slice by segment.', 'SELECT c.acquisition_channel,\n  COUNT(*) FILTER (WHERE s.start_date < DATE \'2026-07-01\' AND (s.end_date IS NULL OR s.end_date >= DATE \'2026-07-01\')) AS active_start\nFROM subscriptions s JOIN customers c USING (customer_id)\nGROUP BY ALL;');
  if (/(signup|tracking|event)/.test(t)) return tip('Signups appear in two places: the tracking table and the customers table. When they disagree, break the tracked numbers down until you find where the gap is.', 'SELECT date, platform, app_version, SUM(signup_started) AS started, SUM(signup_completed) AS completed\nFROM app_events_daily\nWHERE date >= DATE \'2026-09-20\'\nGROUP BY ALL\nORDER BY 1, 2, 3;');
  if (/(join|convert|currency|fx|gbp)/.test(t)) return tip('Amounts are stored in the order currency. To add them up, join each order to the rate of its month.', 'SELECT SUM(o.gross_amount * fx.rate_to_ils) AS gross_ils\nFROM orders o\nJOIN fx_rates fx ON fx.currency = o.currency AND fx.month = date_trunc(\'month\', o.order_ts)::DATE;');
  return 'I can help you think through an analysis or draft DuckDB SQL. Tell me which metric or table you are working on, and what you have tried so far.';
}

export async function assistantReply(ctx: Ctx, text: string, history: { role: 'user' | 'assistant'; text: string }[]): Promise<{ reply: string; tokens: number; provider: 'gateway' | 'scripted' }> {
  const ai = ctx.run.ai;
  const fallback = () => {
    const reply = scriptedAssistant(text, ai.mode);
    return { reply, tokens: Math.ceil((text.length + reply.length) / 4), provider: 'scripted' as const };
  };
  if (providerName() !== 'gateway') return fallback();
  const system = [
    `You are ${ai.name}, an AI assistant built into the workspace of a junior data analyst at ${COMPANY.name}. ${COMPANY_CONTEXT}`,
    `Tone: ${ai.tone}.`,
    simCalendarNote(ctx.now),
    ai.mode === 'explain'
      ? 'Mode: explain. Teach the approach. Give hints and partial SQL, and let the analyst finish it. Ask what they have tried when that helps.'
      : 'Mode: do. Give direct, working DuckDB SQL or a direct answer, with one line on how to verify it.',
    `The warehouse is DuckDB. It holds data from ${DATA_FIRST_DAY} through ${DATA_LAST_DAY} and nothing later. When SQL needs "today", write it as the literal DATE '${simIsoDate(ctx.now)}' rather than current_date, today() or now(). Tables:\n${SCHEMA}`,
    'You cannot see the data or query results unless the analyst pastes them, and you know nothing about data quality problems in this warehouse. Never invent numbers. Do not write the analyst\'s final report or deck for them.',
  ].join('\n\n');
  try {
    const messages: Anthropic.MessageParam[] = [...history.slice(-12).map((m) => ({ role: m.role, content: m.text })), { role: 'user' as const, content: text }];
    const res = await complete({ model: env('MODEL_PERSONA', 'claude-sonnet-5-5'), system, messages, effort: 'low', maxTokens: 8000 });
    return res.text.trim() ? { reply: res.text.trim(), tokens: res.tokens, provider: 'gateway' } : fallback();
  } catch (e) {
    console.warn(`[agents] assistant: falling back: ${describeError(e)}`);
    return fallback();
  }
}

/** Coach: end-of-level feedback. The LLM writes the prose; the evidence and scores stay rule-based. */
export async function coachLevelFeedback(name: string, evidence: Evidence[], skills: SkillScore[], test: { skipped?: string[]; sampled?: string[] } = {}): Promise<{ mail: string; coach: string }> {
  const skipped = test.skipped ?? [], sampled = test.sampled ?? [];
  const base = levelFeedback(name, evidence, skills, skipped, sampled);
  if (providerName() !== 'gateway') return base;
  const system = [
    `You write feedback for a junior data analyst at ${COMPANY.name} who has just finished their first round of assignments in a workplace simulation.`,
    'You get the evidence the system collected (each item: skill, score from 0 to 1, weight, what happened) and the skill scores on a 1 to 5 scale.',
    'Write two texts. "manager_email": an email from Noa Levi, Head of Analytics, in her voice: direct, specific, fair, no flattery, under 220 words, ending by asking the analyst to message her in Huddle with how they think it went, signed "Noa". "coach_summary": a note from a learning coach to the analyst, under 160 words: the strongest skills, the two skills to work on, and one concrete habit to practise for each.',
    'Use only what the evidence says. Do not invent events or numbers. Plain text, no markdown headings.',
    ...(skipped.length ? [`This is a test account. These assignments were skipped, not done: ${skipped.join('; ')}. Do not assess them and do not treat them as delivered or as missed. Say in one sentence, in both texts, which assignments were skipped and that the feedback covers only the rest. If there is little or no evidence, say so plainly instead of filling the gap.`] : []),
    ...(sampled.length ? [`This is a test account. For these assignments the evidence comes from prepared sample work, not from the analyst's own work: ${sampled.join('; ')}. Assess that evidence exactly as you would real work. Say in one sentence, in both texts, which assignments were filled with sample work.`] : []),
    'Respond with one JSON object and nothing else: {"manager_email": "...", "coach_summary": "..."}',
  ].join('\n\n');
  const payload = {
    analyst: name,
    ...(skipped.length ? { skipped_assignments: skipped } : {}),
    ...(sampled.length ? { sample_work_assignments: sampled } : {}),
    skills: skills.map((s) => ({ skill: SKILL_BY_ID[s.skill].name, score: s.score, confidence: s.confidence })),
    evidence: evidence.map((e) => ({ skill: SKILL_BY_ID[e.skill].name, score: e.score, weight: e.weight, what: e.explanation })),
  };
  try {
    const res = await complete({ model: env('MODEL_COACH', 'claude-opus-5-5'), system, messages: [{ role: 'user', content: JSON.stringify(payload) }], effort: 'medium', maxTokens: 16000 });
    const parsed = parseJson<{ manager_email?: unknown; coach_summary?: unknown }>(res.text);
    if (typeof parsed?.manager_email === 'string' && typeof parsed.coach_summary === 'string') return { mail: parsed.manager_email, coach: parsed.coach_summary };
    return base;
  } catch (e) {
    console.warn(`[agents] coach: falling back: ${describeError(e)}`);
    return base;
  }
}
