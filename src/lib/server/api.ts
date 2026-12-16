// RPC handlers. One endpoint (src/pages/api/rpc.ts) dispatches { method, params } to these.
// Every handler that touches a run executes under a per-run lock: tick the clock, act, persist.
import type { AstroCookies } from 'astro';
import { CHANNELS, PERSONA } from '../content/company';
import { ONBOARDING } from '../content/onboarding';
import { TASK } from '../content/tasks';
import type { Artifact, Attachment, Deck, DeckSnapshot, Deliverable, Evidence, MentorNote, Message, QuerySnapshot, Run, SavedQuery, SimEvent, Slide, User } from '../shared/types';
import { AI_BUDGET, assistantStep } from './assistant';
import { assistantReply, personaReply } from './agents';
import { COOKIE, cookieOpts, hashPin, makeToken, pinMatches, randomId, randomSalt, readToken, secretMatches } from './auth';
import { Ctx, newOutbox, newRun, publicRun, tick } from './engine';
import { env } from './env';
import { detectSignals } from './intents';
import { applySignals, inspectStudentMessage, level3, onClientEvent, onDecision, onSubmit, T1, testerSkip } from './level3';
import { computeSkills } from './scoring';
import { getStore, withLock, type Store } from './store';

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
const bad = (msg: string, status = 400): never => { throw new ApiError(status, msg); };

export interface Req { cookies: AstroCookies; url: URL; ip: string }
type Params = Record<string, unknown>;

const str = (v: unknown, max: number, name: string, min = 0) => {
  if (typeof v !== 'string') return bad(`${name} is required`);
  const s = v.trim();
  if (s.length < min) return bad(`${name} is too short`);
  if (s.length > max) return bad(`${name} is too long (max ${max} characters)`);
  return s;
};
const optStr = (v: unknown, max: number, name: string) => (v == null || v === '' ? undefined : str(v, max, name));

// ---------- identity ----------
const attempts = new Map<string, { n: number; until: number }>();
function throttle(key: string, max = 8, windowMs = 10 * 60_000) {
  const now = Date.now(), a = attempts.get(key);
  if (!a || a.until < now) { attempts.set(key, { n: 1, until: now + windowMs }); return; }
  if (++a.n > max) bad('Too many attempts. Please wait a few minutes and try again.', 429);
}

// Small per-instance caches: every storage call is a network round trip on the Wix deploy, and the
// client polls every few seconds. Both caches only save lookups; the run itself is always re-read.
const userCache = new Map<string, { user: User; until: number }>();
const activeRunId = new Map<string, string>();
const lastSaved = new Map<string, number>();

async function currentUser(req: Req, store: Store): Promise<User | null> {
  const id = await readToken(req.cookies.get(COOKIE.student)?.value, 'student');
  if (!id) return null;
  const hit = userCache.get(id);
  if (hit && hit.until > Date.now()) return hit.user;
  const user = await store.get<User>('users', id);
  if (user) userCache.set(id, { user, until: Date.now() + 5 * 60_000 });
  return user;
}
async function activeRun(store: Store, userId: string): Promise<Run | null> {
  const runs = await store.find<Run>('runs', { userId, status: 'active' }, { sort: 'createdAt', desc: true, limit: 1 });
  if (runs[0]) activeRunId.set(userId, runs[0].id); else activeRunId.delete(userId);
  return runs[0] ?? null;
}
/** The parts of a run that change on every tick even when nothing happened. */
const steady = (r: Run) => JSON.stringify({ ...r, sim: null, tasks: Object.fromEntries(Object.entries(r.tasks).map(([k, t]) => [k, { ...t, activeMin: 0 }])) });
const publicUser = (u: User) => ({ id: u.id, name: u.name, email: u.email, cohort: u.cohort, tester: u.tester === true });
const publicOnboarding = () => ONBOARDING;

function pending(run: Run) {
  if (run.tasks[T1]?.status === 'done') return [];
  return ['dp_comparison', 'dp_duplicates'].filter((id) => run.flags[`${id}_asked`] && !run.decisions.some((d) => d.id === id));
}

// ---------- run transaction ----------
interface Tx { ctx: Ctx; run: Run; user: User; store: Store; extraMessages: Message[]; /** highest message seq already in storage */ storedSeq: number }

async function withRun<T>(req: Req, fn: (tx: Tx) => Promise<T>, opts: { skipMin?: number; poll?: boolean; /** allowed while the student's clock is paused */ whilePaused?: boolean } = {}): Promise<T & { run: ReturnType<typeof publicRun> }> {
  const store = await getStore();
  const user = (await currentUser(req, store)) ?? bad('Not signed in', 401);
  const runId = activeRunId.get(user.id) ?? ((await activeRun(store, user.id)) ?? bad('No active run', 409)).id;
  return withLock(runId, async () => {
    let run = await store.get<Run>('runs', runId);
    if (!run || run.status !== 'active') {
      // The remembered run ended (for example after resigning in another tab): look the active one up again.
      const fresh = await activeRun(store, user.id);
      if (!fresh || fresh.id === runId) return bad('This run has ended. Reload the page.', 409);
      run = fresh;
    }
    if (run.sim.paused && !opts.poll && !opts.whilePaused) bad('Your clock is paused. Press Resume to continue.', 409);
    if (run.ai.budget < AI_BUDGET) run.ai.budget = AI_BUDGET; // runs created before the assistant became an agent
    const before = opts.poll ? steady(run) : '';
    const storedSeq = run.seq;
    const ctx = new Ctx(run, user, newOutbox());
    ctx.loadEvidence = async () => [...(await store.find<Evidence>('evidence', { runId: run.id })), ...ctx.out.evidence];
    await tick(ctx, level3, opts.skipMin ?? 0);
    // Reminders the assistant set come due on the student's clock.
    for (const r of run.reminders ?? []) if (r.status === 'pending' && r.dueSim <= run.sim.clockMin) { r.status = 'due'; ctx.log('reminder_due', { text: r.text }); }
    const tx: Tx = { ctx, run, user, store, extraMessages: [], storedSeq };
    const result = await fn(tx);
    // A poll during which nothing happened only moved the clock. Saving that every few seconds is
    // wasted work: the next tick recomputes it, as long as a save lands well within tick's 30s cap.
    const quiet = opts.poll && !ctx.out.messages.length && !ctx.out.events.length && !ctx.out.evidence.length && steady(run) === before;
    if (!quiet || Date.now() - (lastSaved.get(run.id) ?? 0) > 15_000) { await flush(tx); lastSaved.set(run.id, Date.now()); }
    return { ...result, run: publicRun(run, pending(run)) };
  });
}
async function flush({ ctx, run, store }: Tx) {
  // Records first, the run last: the run carries the message counter, so it must never be ahead of them.
  await Promise.all([store.insertMany('messages', ctx.out.messages), store.insertMany('events', ctx.out.events), store.insertMany('evidence', ctx.out.evidence)]);
  await store.put('runs', run);
}
const outMessages = (tx: Tx) => [...tx.extraMessages, ...tx.ctx.out.messages];

// ---------- attachments ----------
const MAX_ROWS = 200, MAX_COLS = 30;
function cleanSnapshot(sql: unknown, columns: unknown, rows: unknown, rowCount: unknown): QuerySnapshot {
  const cols = Array.isArray(columns) ? columns.slice(0, MAX_COLS).map((c) => String(c).slice(0, 80)) : [];
  const cell = (v: unknown) => (typeof v === 'number' ? (Number.isFinite(v) ? v : null) : typeof v === 'boolean' || v == null ? v : String(v).slice(0, 200));
  const rs = Array.isArray(rows) ? rows.slice(0, MAX_ROWS).map((r) => (Array.isArray(r) ? r.slice(0, MAX_COLS).map(cell) : [])) : [];
  return { sql: String(sql ?? '').slice(0, 6000), columns: cols, rows: rs, rowCount: Math.max(rs.length, Number(rowCount) || 0) };
}
async function buildAttachments(store: Store, runId: string, refs: unknown): Promise<Attachment[]> {
  if (!Array.isArray(refs)) return [];
  const out: Attachment[] = [];
  for (const ref of refs.slice(0, 5)) {
    const { kind, refId } = (ref ?? {}) as { kind?: string; refId?: string };
    if (typeof refId !== 'string') continue;
    if (kind === 'query') {
      const q = await store.get<SavedQuery>('queries', refId);
      if (q?.runId === runId) out.push({ kind: 'query', refId, name: q.name, snapshot: { sql: q.sql, columns: q.columns, rows: q.rows, rowCount: q.rowCount } });
    } else if (kind === 'deck') {
      const d = await store.get<Deck>('decks', refId);
      if (d?.runId !== runId) continue;
      const charts: Record<string, QuerySnapshot> = {};
      for (const s of d.slides) {
        if (!s.chart || charts[s.chart.queryId]) continue;
        const q = await store.get<SavedQuery>('queries', s.chart.queryId);
        if (q?.runId === runId) charts[q.id] = { sql: q.sql, columns: q.columns, rows: q.rows.slice(0, 60), rowCount: q.rowCount };
      }
      out.push({ kind: 'deck', refId, name: d.title, snapshot: { title: d.title, slides: d.slides, charts } satisfies DeckSnapshot });
    }
  }
  return out;
}

// ---------- conversation ----------
async function history(tx: Tx, channel: string) {
  const all = await tx.store.find<Message>('messages', { runId: tx.run.id, channel }, { sort: 'seq' });
  return all.slice(-24);
}
async function agentTurn(tx: Tx, pid: string, text: string, channel: string, medium: 'chat' | 'mail', extraSignals: string[], subject?: string) {
  const { ctx } = tx;
  const res = await personaReply(ctx, pid, text, await history(tx, channel), medium, extraSignals);
  ctx.run.counters.agent_tokens = (ctx.run.counters.agent_tokens ?? 0) + res.tokens;
  if (medium === 'chat') ctx.send({ kind: 'chat', channel, from: pid, body: res.reply });
  else ctx.send({ kind: 'mail', channel, from: pid, to: ['me'], subject: subject?.startsWith('Re:') ? subject : `Re: ${subject ?? ''}`.trim(), body: res.reply });
  ctx.log('agent_replied', { persona: pid, channel, provider: res.provider, signals: res.signals, tokens: res.tokens, ...(res.error ? { fallbackReason: res.error } : {}) }, { actor: `agent:${pid}`, taskId: level3.focusTask(ctx.run) ?? undefined });
  applySignals(ctx, pid, res.signals, text);
}

// ---------- handlers ----------
type Handler = (req: Req, p: Params) => Promise<unknown>;

const student: Record<string, Handler> = {
  async 'auth.login'(req, p) {
    const store = await getStore();
    const email = str(p.email, 120, 'Email', 5).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) bad('Please enter a valid email address');
    const pin = str(p.pin, 8, 'PIN', 4);
    if (!/^\d{4,8}$/.test(pin)) bad('The PIN must be 4 to 8 digits');
    throttle(`login:${email}`); throttle(`ip:${req.ip}`, 40);
    let user = (await store.find<User>('users', { email }))[0];
    if (user) {
      if (!(await pinMatches(pin, user.salt, user.pinHash))) bad('This email is already registered with a different PIN.', 401);
    } else {
      // Signing in as a returning student with an email this site has never seen (accounts are per site).
      if (p.returning === true) bad('There is no account with this email here yet. Fill in your details to start.', 404);
      const name = str(p.name, 60, 'Name', 2);
      const list = (name: string) => env(name).split(',').map((c) => c.trim().toLowerCase()).filter(Boolean);
      const codes = list('COHORT_CODES');
      const typed = String(p.cohort ?? '').trim();
      // A tester code in the cohort field makes a tester account. The code itself is never stored.
      const tester = typed !== '' && list('TESTER_CODES').includes(typed.toLowerCase());
      const cohort = tester ? 'tester' : typed;
      if (!tester && codes.length && !codes.includes(cohort.toLowerCase())) bad('Unknown cohort code. Ask your mentor for the code.', 403);
      if (p.consent !== true) bad('Please confirm that your activity may be recorded and shared with your mentor.');
      const salt = randomSalt();
      user = { id: randomId(), email, name, cohort, pinHash: await hashPin(pin, salt), salt, createdAt: Date.now(), consentAt: Date.now(), ...(tester ? { tester: true } : {}) };
      await store.put('users', user);
      await store.put('runs', newRun(user.id, 1));
    }
    req.cookies.set(COOKIE.student, await makeToken(user.id, 'student'), cookieOpts(req.url));
    return { ok: true };
  },
  async 'auth.logout'(req) {
    req.cookies.delete(COOKIE.student, { path: '/' });
    return { ok: true };
  },
  /** Everything the client needs after a page load. */
  async bootstrap(req) {
    const store = await getStore();
    const user = await currentUser(req, store);
    if (!user) return { user: null };
    if (!(await activeRun(store, user.id))) await store.put('runs', newRun(user.id, (await store.find<Run>('runs', { userId: user.id })).length + 1));
    return withRun(req, async (tx) => {
      const [stored, queries, decks, artifacts] = await Promise.all([
        tx.store.find<Message>('messages', { runId: tx.run.id }, { sort: 'seq' }),
        tx.store.find<SavedQuery>('queries', { runId: tx.run.id }, { sort: 'createdSim' }),
        tx.store.find<Deck>('decks', { runId: tx.run.id }, { sort: 'updatedSim' }),
        tx.store.find<Artifact>('artifacts', { runId: tx.run.id }, { sort: 'updatedSim' }),
      ]);
      return { user: publicUser(user), onboarding: publicOnboarding(), messages: [...stored, ...tx.ctx.out.messages], queries, decks, artifacts };
    }, { whilePaused: true });
  },
  /** Poll: advance the clock and return whatever is new. */
  async sync(req, p) {
    const cursor = Number(p.cursor) || 0;
    return withRun(req, async (tx) => {
      // Nothing to fetch when the client already has every stored message.
      const stored = cursor >= tx.storedSeq ? [] : await tx.store.find<Message>('messages', { runId: tx.run.id }, { sort: 'seq', gt: { field: 'seq', value: cursor } });
      const report = tx.run.phase === 'level_done' ? { skills: computeSkills(await tx.ctx.loadEvidence()) } : {};
      return { messages: [...stored, ...tx.ctx.out.messages], ...report };
    }, { poll: true });
  },
/** The student's own Pause button: while paused the clock stands still and nothing is timed. */
  async 'clock.pause'(req, p) {
    const paused = p.paused === true;
    return withRun(req, async (tx) => {
      const { ctx, run } = tx;
      if (Boolean(run.sim.paused) !== paused) {
        run.sim.paused = paused; run.sim.lastTickReal = Date.now();
        ctx.log(paused ? 'clock_paused' : 'clock_resumed', {}, { actor: 'student' });
      }
      return { messages: outMessages(tx) };
    }, { whilePaused: true });
  },
  async 'clock.skip'(req, p) {
    if (env('ALLOW_SKIP', '1') !== '1') bad('Not available', 403);
    const minutes = Math.max(1, Math.min(120, Number(p.minutes) || 15));
    return withRun(req, async (tx) => {
      tx.ctx.log('clock_skipped', { minutes }, { actor: 'system' });
      return { messages: outMessages(tx) };
    }, { skipMin: minutes });
  },

  /** Tester accounts only: close onboarding, a task or the rest of the level without doing the work. */
  async 'tester.skip'(req, p) {
    const target = str(p.target, 20, 'Target', 2);
    return withRun(req, async (tx) => {
      const { ctx, run, user } = tx;
      if (!user.tester) bad('Not available', 403);
      if (target === 'onboarding') {
        if (run.phase !== 'onboarding') bad('Onboarding is already finished');
        run.onboarding.step = ONBOARDING.length;
        run.phase = 'sim'; run.sim.lastTickReal = Date.now();
        ctx.log('tester_skipped', { target }, { actor: 'system' });
        level3.onStart(ctx);
      } else {
        if (run.phase !== 'sim') bad('Nothing to skip right now');
        if (!['level', 'report'].includes(target) && !TASK[target]) bad('Unknown task');
        if (target === 'report' && !run.coach.length) bad('The feedback has not arrived yet');
        testerSkip(ctx, target, p.sample === true);
      }
      return { messages: outMessages(tx) };
    });
  },

  async 'onboarding.next'(req) {
    return withRun(req, async (tx) => {
      const { ctx, run } = tx;
      if (run.phase !== 'onboarding') return { messages: [] };
      const step = ONBOARDING[run.onboarding.step];
      run.onboarding.step += 1;
      ctx.log('onboarding_step_completed', { step: step?.id });
      if (run.onboarding.step >= ONBOARDING.length) {
        run.phase = 'sim'; run.sim.lastTickReal = Date.now();
        level3.onStart(ctx);
      }
      return { messages: outMessages(tx) };
    });
  },

  async 'chat.send'(req, p) {
    const body = str(p.body, 6000, 'Message', 1);
    const channel = str(p.channel, 60, 'Channel', 2);
    return withRun(req, async (tx) => {
      const { ctx, run } = tx;
      if (run.phase === 'onboarding') bad('Finish onboarding first');
      const dmId = channel.startsWith('dm:') ? channel.slice(3) : null;
      const chan = dmId ? null : CHANNELS.find((c) => c.id === channel);
      if (dmId ? !PERSONA[dmId] : !chan) bad('Unknown conversation');
      const attachments = await buildAttachments(tx.store, run.id, p.attachments);
      ctx.send({ kind: 'chat', channel, from: 'me', body, attachments: attachments.length ? attachments : undefined });
      run.read[channel] = run.seq;
      ctx.log('message_sent', { channel, chars: body.length, attachments: attachments.map((a) => a.name) }, { taskId: level3.focusTask(run) ?? undefined });
      const extra = inspectStudentMessage(ctx, dmId, attachments);
      const pid = dmId ?? chan!.owner;
      // In a public channel the owner only answers when the post is a question or touches something they own.
      if (dmId || /\?/.test(body) || detectSignals(ctx, pid, body).length) await agentTurn(tx, pid, body, channel, 'chat', extra);
      return { messages: outMessages(tx) };
    });
  },

  async 'mail.send'(req, p) {
    const body = str(p.body, 12000, 'Message', 1);
    const subject = str(p.subject, 200, 'Subject', 1);
    const to = (Array.isArray(p.to) ? p.to : []).map(String).filter((id) => PERSONA[id]).slice(0, 5);
    if (!to.length) bad('Choose at least one recipient');
    const submitFor = optStr(p.submitFor, 20, 'Task');
    const thread = optStr(p.thread, 60, 'Thread');
    return withRun(req, async (tx) => {
      const { ctx, run } = tx;
      if (run.phase === 'onboarding') bad('Finish onboarding first');
      const attachments = await buildAttachments(tx.store, run.id, p.attachments);
      const channel = thread?.startsWith('t:') ? thread : `t:${randomId()}`;
      if (submitFor) {
        const def = TASK[submitFor] ?? bad('Unknown task');
        const state = run.tasks[submitFor];
        if (!state || state.status === 'locked' || state.status === 'done') bad('This task is not open for submissions');
        if (state.status === 'submitted') bad('Your previous submission is still being reviewed');
        if (!to.includes(def.requester)) bad(`A submission for this task must be addressed to ${PERSONA[def.requester].name}`);
        if (submitFor === 'L3-T3' && !attachments.some((a) => a.kind === 'deck')) bad('Attach the deck from your Deck');
        if (submitFor === 'L3-T2') bad('Maya is waiting for an answer in Huddle, not by email');
      }
      const msg = ctx.send({ kind: 'mail', channel, from: 'me', to, subject, body, attachments: attachments.length ? attachments : undefined, submitFor });
      run.read[channel] = run.seq;
      ctx.log(submitFor ? 'deliverable_submitted' : 'mail_sent', { to, subject, chars: body.length, attachments: attachments.map((a) => a.name) }, { taskId: submitFor ?? level3.focusTask(run) ?? undefined });
      const extra = inspectStudentMessage(ctx, to[0], attachments);
      if (submitFor) {
        const evaluation = onSubmit(ctx, submitFor, `${subject}\n${body}`, attachments, channel) ?? undefined;
        const d: Deliverable = { id: randomId(), runId: run.id, userId: run.userId, taskId: submitFor, attempt: run.tasks[submitFor].attempts, messageId: msg.id, submittedSim: ctx.now, text: body, attachments, evaluation };
        await tx.store.put('deliverables', d);
      } else await agentTurn(tx, to[0], `Subject: ${subject}\n\n${body}`, channel, 'mail', extra, subject);
      return { messages: outMessages(tx) };
    });
  },

  async decide(req, p) {
    const messageId = str(p.messageId, 60, 'Message');
    const optionId = optStr(p.optionId, 40, 'Option');
    const freeText = optStr(p.freeText, 1000, 'Answer');
    if (!optionId && !freeText) bad('Choose an option or write your own answer');
    return withRun(req, async (tx) => {
      const { ctx, run } = tx;
      const msg = await tx.store.get<Message>('messages', messageId);
      if (!msg || msg.runId !== run.id || !msg.decision) return bad('Unknown decision');
      if (msg.decision.answered) bad('Already answered');
      const opt = msg.decision.options.find((o) => o.id === optionId);
      if (optionId && !opt) bad('Unknown option');
      msg.decision.answered = opt?.id ?? 'free_text';
      await tx.store.put('messages', msg);
      tx.extraMessages.push(msg);
      ctx.send({ kind: 'chat', channel: msg.channel, from: 'me', body: [opt?.label, freeText].filter(Boolean).join('\n') });
      run.read[msg.channel] = run.seq;
      ctx.dm(msg.from, onDecision(ctx, msg.decision.id, opt?.id, freeText));
      return { messages: outMessages(tx) };
    });
  },

  async event(req, p) {
    const type = str(p.type, 40, 'Type');
    const allowed = ['query_run', 'doc_viewed', 'app_opened', 'dashboard_viewed', 'task_viewed', 'directory_viewed', 'profile_viewed', 'csv_exported', 'tour_step'];
    if (!allowed.includes(type)) bad('Unknown event');
    const raw = (p.payload ?? {}) as Record<string, unknown>;
    const payload: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(raw).slice(0, 12)) payload[k.slice(0, 40)] = typeof v === 'string' ? v.slice(0, 4000) : typeof v === 'number' || typeof v === 'boolean' ? v : null;
    return withRun(req, async (tx) => {
      tx.ctx.log(type, payload, { taskId: level3.focusTask(tx.run) ?? undefined });
      if (tx.run.phase === 'sim') onClientEvent(tx.ctx, type, payload);
      return { messages: outMessages(tx) };
    });
  },
  async read(req, p) {
    const channel = str(p.channel, 60, 'Channel');
    return withRun(req, async ({ run }) => { run.read[channel] = run.seq; return {}; });
  },

  async 'query.save'(req, p) {
    const name = str(p.name, 80, 'Name', 1);
    const snap = cleanSnapshot(p.sql, p.columns, p.rows, p.rowCount);
    return withRun(req, async (tx) => {
      const existing = await tx.store.find<SavedQuery>('queries', { runId: tx.run.id });
      if (existing.length >= 60) bad('You have reached the limit of saved queries. Delete some first.');
      const q: SavedQuery = { id: randomId(), runId: tx.run.id, name, ...snap, createdSim: tx.ctx.now, ...(p.by === 'assistant' ? { by: 'assistant' as const } : {}) };
      await tx.store.put('queries', q);
      tx.ctx.log('query_saved', { name, rowCount: snap.rowCount, columns: snap.columns, ...(q.by ? { by: q.by } : {}) }, { taskId: level3.focusTask(tx.run) ?? undefined });
      return { query: q };
    });
  },
  async 'query.delete'(req, p) {
    const id = str(p.id, 60, 'Id');
    return withRun(req, async (tx) => {
      const q = await tx.store.get<SavedQuery>('queries', id);
      if (q?.runId === tx.run.id) await tx.store.remove('queries', id);
      return {};
    });
  },
  async 'deck.save'(req, p) {
    const title = str(p.title, 120, 'Title', 1);
    const slides: Slide[] = (Array.isArray(p.slides) ? p.slides : []).slice(0, 12).map((s) => {
      const x = (s ?? {}) as Record<string, unknown>, c = x.chart as Record<string, unknown> | undefined;
      return {
        title: String(x.title ?? '').slice(0, 200), body: String(x.body ?? '').slice(0, 3000), notes: x.notes ? String(x.notes).slice(0, 2000) : undefined,
        chart: c && typeof c.queryId === 'string' ? { queryId: c.queryId, type: c.type === 'line' ? 'line' : 'bar', x: String(c.x ?? '').slice(0, 80), y: String(c.y ?? '').slice(0, 80) } : undefined,
      };
    });
    return withRun(req, async (tx) => {
      const existing = typeof p.id === 'string' ? await tx.store.get<Deck>('decks', p.id) : null;
      if (existing && existing.runId !== tx.run.id) bad('Unknown deck');
      const deck: Deck = { id: existing?.id ?? randomId(), runId: tx.run.id, title, slides, updatedSim: tx.ctx.now, ...(existing?.by ? { by: existing.by } : {}) };
      await tx.store.put('decks', deck);
      if (!existing) tx.ctx.log('deck_created', { title }, { taskId: level3.focusTask(tx.run) ?? undefined });
      return { deck };
    });
  },
  async 'deck.delete'(req, p) {
    const id = str(p.id, 60, 'Id');
    return withRun(req, async (tx) => {
      const d = await tx.store.get<Deck>('decks', id);
      if (d?.runId === tx.run.id) await tx.store.remove('decks', id);
      return {};
    });
  },
  /** Delete a note or an email draft the assistant wrote. */
  async 'artifact.delete'(req, p) {
    const id = str(p.id, 60, 'Id');
    return withRun(req, async (tx) => {
      const a = await tx.store.get<Artifact>('artifacts', id);
      if (a?.runId === tx.run.id) await tx.store.remove('artifacts', id);
      return {};
    });
  },
  /** Mark a reminder as done, or delete it. */
  async 'reminder.update'(req, p) {
    const id = str(p.id, 60, 'Id');
    return withRun(req, async ({ run, ctx }) => {
      const r = (run.reminders ?? []).find((x) => x.id === id);
      if (!r) return {};
      if (p.action === 'delete') run.reminders = (run.reminders ?? []).filter((x) => x.id !== id);
      else { r.status = 'done'; ctx.log('reminder_done', { text: r.text }); }
      return {};
    }, { whilePaused: true });
  },

  async 'ai.settings'(req, p) {
    return withRun(req, async ({ ctx, run }) => {
      if (p.name != null) run.ai.name = str(p.name, 24, 'Name', 1);
      if (p.tone === 'friendly' || p.tone === 'concise' || p.tone === 'formal') run.ai.tone = p.tone;
      if (p.mode === 'explain' || p.mode === 'do') run.ai.mode = p.mode;
      ctx.log('ai_settings_changed', { name: run.ai.name, tone: run.ai.tone, mode: run.ai.mode });
      return {};
    });
  },
  async 'ai.ask'(req, p) {
    const text = str(p.text, 6000, 'Message', 1);
    const hist = (Array.isArray(p.history) ? p.history : []).slice(-12).flatMap((m) => {
      const x = (m ?? {}) as Record<string, unknown>;
      return (x.role === 'user' || x.role === 'assistant') && typeof x.text === 'string' ? [{ role: x.role, text: x.text.slice(0, 6000) } as { role: 'user' | 'assistant'; text: string }] : [];
    });
    return withRun(req, async ({ ctx, run }) => {
      if (run.ai.tokensUsed >= run.ai.budget) return { reply: `Your AI token budget for this level is used up (${run.ai.budget.toLocaleString('en-US')} tokens). Colleagues and the Wiki are still free.`, tokens: 0 };
      const res = await assistantReply(ctx, text, hist);
      run.ai.tokensUsed += res.tokens;
      ctx.count('ai_questions');
      ctx.log('ai_used', { mode: run.ai.mode, tokens: res.tokens, chars: text.length, provider: res.provider, asksForSql: /(sql|query|select)/i.test(text) }, { taskId: level3.focusTask(run) ?? undefined });
      return { reply: res.reply, tokens: res.tokens };
    });
  },

  /**
   * One step of the assistant working on a question: one model call, plus the tools that run on the
   * server. The browser keeps the transcript, runs the SQL the assistant asks for, and calls again.
   */
  async 'ai.step'(req, p) {
    return withRun(req, async (tx) => {
      const { ctx, run } = tx;
      if (run.ai.tokensUsed >= run.ai.budget) return { done: true, reply: `Your AI token budget for this level is used up (${run.ai.budget.toLocaleString('en-US')} tokens). Colleagues and the Wiki are still free.`, results: [], clientCalls: [], steps: [], decks: [], artifacts: [], tokens: 0 };
      const focus = level3.focusTask(run) ?? undefined;
      let out;
      try { out = await assistantStep({ ctx, run, user: tx.user, store: tx.store, focus }, p.messages); }
      catch (e) { return bad(e instanceof Error ? e.message : 'The assistant could not answer.', 400); }
      run.ai.tokensUsed += out.tokens;
      if (p.first === true) ctx.count('ai_questions');
      ctx.log('ai_used', { mode: run.ai.mode, tokens: out.tokens, provider: out.provider, first: p.first === true, done: out.done, ...(p.first === true && Number(p.images) > 0 ? { images: Math.min(9, Number(p.images)) } : {}), actions: out.steps.length + out.clientCalls.length, ...(p.first === true && typeof p.question === 'string' ? { question: p.question.slice(0, 1500) } : {}), ...(out.done && out.reply ? { reply: out.reply.slice(0, 3000) } : {}) }, { taskId: focus });
      return out;
    });
  },

  /** "Resign": close this run and start again at level 3 in a fresh run. The old run stays visible to the mentor. */
  async 'run.resign'(req, p) {
    const reason = optStr(p.reason, 500, 'Reason');
    const store = await getStore();
    const user = (await currentUser(req, store)) ?? bad('Not signed in', 401);
    const old = (await activeRun(store, user.id)) ?? bad('No active run', 409);
    await withLock(old.id, async () => {
      const run = (await store.get<Run>('runs', old.id))!;
      const ctx = new Ctx(run, user, newOutbox());
      ctx.log('resigned', { reason, phase: run.phase, clockMin: run.sim.clockMin });
      run.status = 'resigned';
      await flush({ ctx, run, user, store, extraMessages: [], storedSeq: run.seq });
    });
    const count = (await store.find<Run>('runs', { userId: user.id })).length;
    const fresh = newRun(user.id, count + 1, true);
    const ctx = new Ctx(fresh, user, newOutbox());
    level3.onStart(ctx);
    await flush({ ctx, run: fresh, user, store, extraMessages: [], storedSeq: 0 });
    activeRunId.set(user.id, fresh.id);
    return { ok: true };
  },
};

// ---------- mentor ----------
async function requireMentor(req: Req) {
  if ((await readToken(req.cookies.get(COOKIE.mentor)?.value, 'mentor')) !== 'mentor') bad('Mentor sign-in required', 401);
}
function talkingPoints(evidence: Evidence[], run: Run) {
  evidence = evidence.filter((e) => e.source !== 'quiz');
  const uniq = (list: Evidence[]) => [...new Map(list.map((e) => [e.explanation, e])).values()];
  const weak = uniq(evidence.filter((e) => e.score <= 0.4).sort((a, b) => b.weight - a.weight)).slice(0, 4);
  const strong = uniq(evidence.filter((e) => e.score >= 0.8).sort((a, b) => b.weight - a.weight)).slice(0, 3);
  const points: { kind: 'strength' | 'growth' | 'question'; text: string }[] = [];
  for (const e of strong) points.push({ kind: 'strength', text: e.explanation });
  for (const e of weak) points.push({ kind: 'growth', text: e.explanation });
  const d = (id: string) => run.decisions.find((x) => x.id === id);
  if (d('t2_verdict')?.choice === 'real') points.push({ kind: 'question', text: 'Ask: what would you check next time before confirming a sudden drop in a tracked metric?' });
  if (d('t2_verdict')?.choice === 'timeout') points.push({ kind: 'question', text: 'Ask: what made it hard to answer the urgent request? How do you decide what to drop when two things collide?' });
  if (d('pii_request')?.choice === 'shared') points.push({ kind: 'question', text: 'Ask: what made sending the email list feel OK in the moment? Who could you have asked first?' });
  if (d('dp_duplicates')?.choice === 'silent') points.push({ kind: 'question', text: 'Ask: who else relies on the same number, and what happens when their figure does not match yours?' });
  if (!d('t2_inform_manager') && d('t2_verdict')) points.push({ kind: 'question', text: 'Ask: your manager was not told about the urgent request while her report was waiting. How would you handle that next time?' });
  return points;
}

const mentor: Record<string, Handler> = {
  async 'mentor.login'(req, p) {
    throttle(`mentor:${req.ip}`, 10);
    if (!secretMatches(String(p.password ?? ''), env('MENTOR_PASSWORD'))) bad('Wrong password', 401);
    req.cookies.set(COOKIE.mentor, await makeToken('mentor', 'mentor'), cookieOpts(req.url));
    return { ok: true };
  },
  async 'mentor.logout'(req) {
    req.cookies.delete(COOKIE.mentor, { path: '/' });
    return { ok: true };
  },
  async 'mentor.students'(req) {
    await requireMentor(req);
    const store = await getStore();
    const [users, runs, evidence] = await Promise.all([store.find<User>('users'), store.find<Run>('runs'), store.find<Evidence>('evidence')]);
    const students = users.map((u) => {
      const mine = runs.filter((r) => r.userId === u.id).sort((a, b) => b.createdAt - a.createdAt);
      const run = mine.find((r) => r.status === 'active') ?? mine[0];
      const ev = run ? evidence.filter((e) => e.runId === run.id) : [];
      const skills = computeSkills(ev);
      const scored = skills.filter((s) => s.score != null);
      return {
        ...publicUser(u), createdAt: u.createdAt, runs: mine.length,
        phase: run?.phase ?? 'onboarding', clockMin: run?.sim.clockMin ?? 0, lastActive: run?.sim.lastTickReal ?? u.createdAt,
        tasksDone: run ? Object.values(run.tasks).filter((t) => t.status === 'done').length : 0,
        tasksOpen: run ? Object.values(run.tasks).filter((t) => t.status !== 'done' && t.status !== 'locked').length : 0,
        avgScore: scored.length ? Math.round((scored.reduce((a, s) => a + (s.score ?? 0), 0) / scored.length) * 10) / 10 : null,
        flags: ev.filter((e) => e.score <= 0.2 && e.weight >= 2).length, skills,
      };
    }).sort((a, b) => b.lastActive - a.lastActive);
    return { students };
  },
  async 'mentor.student'(req, p) {
    await requireMentor(req);
    const store = await getStore();
    const user = (await store.get<User>('users', str(p.userId, 60, 'User'))) ?? bad('Unknown student', 404);
    const runs = (await store.find<Run>('runs', { userId: user.id })).sort((a, b) => b.createdAt - a.createdAt);
    const run = runs.find((r) => r.id === p.runId) ?? runs.find((r) => r.status === 'active') ?? runs[0];
    if (!run) return { user: publicUser(user), runs: [], run: null };
    const [evidence, events, messages, deliverables, notes] = await Promise.all([
      store.find<Evidence>('evidence', { runId: run.id }, { sort: 'tsSim' }),
      store.find<SimEvent>('events', { runId: run.id }, { sort: 'tsReal' }),
      store.find<Message>('messages', { runId: run.id }, { sort: 'seq' }),
      store.find<Deliverable>('deliverables', { runId: run.id }, { sort: 'submittedSim' }),
      store.find<MentorNote>('notes', { userId: user.id }, { sort: 'createdAt', desc: true }),
    ]);
    const full = p.full === true;
    return {
      user: publicUser(user),
      runs: runs.map((r) => ({ id: r.id, runNumber: r.runNumber, status: r.status, phase: r.phase, createdAt: r.createdAt })),
      run: { id: r(run).id, runNumber: run.runNumber, status: run.status, phase: run.phase, clockMin: run.sim.clockMin, tasks: run.tasks, decisions: run.decisions, onboarding: run.onboarding, ai: run.ai, coach: run.coach, counters: run.counters },
      skills: computeSkills(evidence), evidence, talkingPoints: talkingPoints(evidence, run),
      events: full ? events : events.slice(-400), eventCount: events.length,
      messages: full ? messages : messages.map((m) => ({ ...m, attachments: m.attachments?.map((a) => ({ kind: a.kind, name: a.name, refId: a.refId })) })),
      deliverables, notes,
    };
  },
  async 'mentor.note'(req, p) {
    await requireMentor(req);
    const store = await getStore();
    const user = (await store.get<User>('users', str(p.userId, 60, 'User'))) ?? bad('Unknown student', 404);
    const note: MentorNote = { id: randomId(), userId: user.id, body: str(p.body, 4000, 'Note', 1), createdAt: Date.now() };
    await store.put('notes', note);
    return { note };
  },
};
const r = (run: Run) => run;

export async function dispatch(req: Req, method: string, params: Params): Promise<unknown> {
  const h = student[method] ?? mentor[method];
  if (!h) throw new ApiError(404, 'Unknown method');
  return h(req, params);
}
