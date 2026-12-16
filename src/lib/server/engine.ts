// Generic simulation engine: per-run clock, scheduled actions, outbox of messages/events/evidence.
// Level-specific behaviour lives in a scenario module (src/lib/server/level3.ts).
import { CONTENT_VERSION } from '../content/company';
import type { Attachment, DecisionPrompt, DecisionRecord, Evidence, Message, Run, RunPublic, SimEvent, SkillId, TaskState, Urgency, User } from '../shared/types';
import { randomId } from './auth';
import { env, simSpeed } from './env';

export interface Outbox { messages: Message[]; events: SimEvent[]; evidence: Evidence[] }
export const newOutbox = (): Outbox => ({ messages: [], events: [], evidence: [] });

export function newRun(userId: string, runNumber: number, skipOnboarding = false): Run {
  return {
    id: randomId(), userId, status: 'active', contentVersion: CONTENT_VERSION, createdAt: Date.now(), runNumber,
    phase: skipOnboarding ? 'sim' : 'onboarding', level: 3,
    onboarding: { step: 0, answers: {} },
    sim: { clockMin: 0, lastTickReal: Date.now() },
    tasks: {}, flags: {}, scheduled: [], decisions: [],
    ai: { name: 'Sage', tone: 'friendly', mode: 'explain', tokensUsed: 0, budget: 1_500_000 },
    coach: [], read: {}, seq: 0, counters: {},
  };
}

export function publicRun(run: Run, pendingDecisions: string[] = []): RunPublic {
  const { flags: _f, scheduled: _s, ...rest } = run;
  return { ...rest, speed: simSpeed(), pendingDecisions, canSkip: env('ALLOW_SKIP', '1') === '1', agents: env('AGENT_PROVIDER', 'scripted') === 'gateway' && env('GENAI_GATEWAY_API_KEY') ? 'gateway' : 'scripted' };
}

export interface SendInput {
  kind: 'chat' | 'mail'; channel: string; from: string; body: string;
  to?: string[]; subject?: string; decision?: DecisionPrompt; urgent?: boolean; attachments?: Attachment[]; submitFor?: string;
}

export class Ctx {
  constructor(public run: Run, public user: User, public out: Outbox) {}
  /** All evidence of this run (stored + pending). Injected by the API layer. */
  loadEvidence: () => Promise<Evidence[]> = async () => this.out.evidence;
  get now() { return this.run.sim.clockMin; }
  get firstName() { return this.user.name.trim().split(/\s+/)[0] || 'there'; }

  send(m: SendInput): Message {
    const msg: Message = { id: randomId(), runId: this.run.id, seq: ++this.run.seq, simTs: this.now, realTs: Date.now(), ...m };
    this.out.messages.push(msg);
    return msg;
  }
  dm(from: string, body: string, extra: Partial<SendInput> = {}) {
    return this.send({ kind: 'chat', channel: `dm:${from}`, from, body, ...extra });
  }
  post(channel: string, from: string, body: string) {
    return this.send({ kind: 'chat', channel, from, body });
  }
  mail(from: string, subject: string, body: string, thread?: string) {
    return this.send({ kind: 'mail', channel: thread ?? `t:${randomId()}`, from, to: ['me'], subject, body });
  }

  schedule(type: string, delayMin: number, data?: Record<string, unknown>) {
    this.run.scheduled.push({ id: randomId(), dueSim: this.now + delayMin, type, data });
  }
  cancel(type: string) { this.run.scheduled = this.run.scheduled.filter((a) => a.type !== type); }
  isScheduled(type: string) { return this.run.scheduled.some((a) => a.type === type); }

  flag(name: string, value: unknown = true) { this.run.flags[name] = value; }
  has(name: string) { return Boolean(this.run.flags[name]); }
  get<T = unknown>(name: string) { return this.run.flags[name] as T | undefined; }
  /** Returns true only the first time it is called for a name. */
  once(name: string) {
    if (this.run.flags[name]) return false;
    this.run.flags[name] = true;
    return true;
  }
  count(name: string, by = 1) { return (this.run.counters[name] = (this.run.counters[name] ?? 0) + by); }

  task(id: string): TaskState { return (this.run.tasks[id] ??= { status: 'locked', attempts: 0, activeMin: 0 }); }
  isActive(id: string) { const s = this.run.tasks[id]?.status; return s === 'active' || s === 'submitted' || s === 'revision'; }
  isDone(id: string) { return this.run.tasks[id]?.status === 'done'; }
  startTask(id: string, urgency: Urgency) {
    const t = this.task(id);
    if (t.status !== 'locked') return;
    Object.assign(t, { status: 'active', startedSim: this.now });
    this.log('task_status_changed', { status: 'active', urgency }, { taskId: id, actor: 'system' });
  }
  finishTask(id: string, outcome?: string) {
    const t = this.task(id);
    if (t.status === 'done') return;
    Object.assign(t, { status: 'done', doneSim: this.now, outcome });
    this.log('task_status_changed', { status: 'done', outcome }, { taskId: id, actor: 'system' });
    // The time log of the task: how long it was open, in work time and in real time, and how much of that in parallel with others.
    this.log('task_time', { outcome, workMin: Math.round(t.activeMin), realMin: Math.round((t.realMs ?? 0) / 6000) / 10, parallelMin: Math.round(t.parallelMin ?? 0) }, { taskId: id, actor: 'system' });
  }

  log(type: string, payload: Record<string, unknown> = {}, opts: { actor?: string; taskId?: string; skillTags?: SkillId[] } = {}): SimEvent {
    const ev: SimEvent = {
      id: randomId(), runId: this.run.id, userId: this.user.id, tsReal: Date.now(), tsSim: this.now, level: this.run.level,
      taskId: opts.taskId, actor: opts.actor ?? 'student', type, payload, skillTags: opts.skillTags,
    };
    this.out.events.push(ev);
    return ev;
  }

  /**
   * Record a piece of evidence for a skill. `key` makes it idempotent: the same key is recorded once per run.
   * score is 0..1, weight says how much this observation counts.
   */
  evidence(skill: SkillId, score: number, weight: number, explanation: string, opts: { taskId?: string; key?: string; source?: Evidence['source'] } = {}) {
    if (opts.key && !this.once(`ev:${skill}:${opts.key}`)) return;
    this.out.evidence.push({
      id: randomId(), runId: this.run.id, userId: this.user.id, skill, score: Math.max(0, Math.min(1, score)), weight,
      explanation, taskId: opts.taskId, tsSim: this.now, source: opts.source ?? 'rule', key: opts.key,
    });
  }

  decide(d: Omit<DecisionRecord, 'decidedSim'>) {
    const rec: DecisionRecord = { ...d, decidedSim: this.now };
    this.run.decisions.push(rec);
    this.log('decision_made', { ...rec }, { taskId: (d.context?.taskId as string) ?? undefined });
  }
}

export interface Scenario {
  onStart(ctx: Ctx): void;
  onAction(ctx: Ctx, type: string, data?: Record<string, unknown>): void | Promise<void>;
  onTick(ctx: Ctx): void;
  focusTask(run: Run): string | null;
}

/**
 * Advance the run's clock by the real time that passed and fire due actions.
 * The clock belongs to the student: it runs from the first sign-in, only while they are present
 * (a gap of more than 30 seconds means the tab was closed or hidden and is not counted), and it
 * stands still while paused. Every open task is timed, also when several are open at once.
 */
export async function tick(ctx: Ctx, scenario: Scenario, skipMin = 0) {
  const run = ctx.run;
  const nowReal = Date.now();
  if (run.status !== 'active' || run.phase === 'level_done' || run.sim.paused) { run.sim.lastTickReal = nowReal; return; }
  const dtMs = Math.max(0, Math.min(nowReal - run.sim.lastTickReal, 30_000));
  const deltaMin = (dtMs / 60_000) * simSpeed() + (run.phase === 'sim' ? skipMin : 0);
  run.sim.lastTickReal = nowReal;
  const target = run.sim.clockMin + deltaMin;
  // Time is credited piece by piece, so a task that opens or closes in the middle of this tick only
  // gets its own part of it.
  const credit = (toMin: number) => {
    const min = toMin - run.sim.clockMin;
    if (min <= 0) return;
    const open = Object.values(run.tasks).filter((t) => t.status !== 'locked' && t.status !== 'done');
    for (const t of open) {
      t.activeMin += min;
      t.realMs = (t.realMs ?? 0) + (deltaMin > 0 ? dtMs * (min / deltaMin) : 0);
      if (open.length > 1) t.parallelMin = (t.parallelMin ?? 0) + min;
    }
    run.sim.clockMin = toMin;
  };
  // Fire each due action at its own due time, so messages carry the right timestamp.
  for (let guard = 0; guard < 80; guard++) {
    run.scheduled.sort((x, y) => x.dueSim - y.dueSim);
    const next = run.scheduled[0];
    if (!next || next.dueSim > target) break;
    run.scheduled.shift();
    credit(next.dueSim);
    await scenario.onAction(ctx, next.type, next.data);
  }
  credit(target);
  if (run.phase === 'sim') scenario.onTick(ctx);
}
