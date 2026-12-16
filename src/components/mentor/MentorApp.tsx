import { useEffect, useState, type FormEvent } from 'react';
import { rpc, RpcError } from '../../lib/client/api';
import { PRODUCT_NAME } from '../../lib/content/company';
import { SKILL_BY_ID, SKILLS } from '../../lib/content/skills';
import { TASK, URGENCY } from '../../lib/content/tasks';
import { fmtDuration, fmtSim } from '../../lib/shared/simtime';
import type { CoachReport, DecisionRecord, Deliverable, Evidence, MentorNote, Message, SimEvent, SkillId, SkillScore, TaskState } from '../../lib/shared/types';
import { SkillBars, SkillRadar } from '../apps/Report';
import { Btn, cx, nameOf, Pill } from '../ui';

interface StudentRow { id: string; name: string; email: string; cohort: string; runs: number; phase: string; clockMin: number; lastActive: number; tasksDone: number; tasksOpen: number; avgScore: number | null; flags: number; skills: SkillScore[] }
interface Detail {
  user: { id: string; name: string; email: string; cohort: string };
  runs: { id: string; runNumber: number; status: string; phase: string; createdAt: number }[];
  run: { id: string; runNumber: number; status: string; phase: string; clockMin: number; tasks: Record<string, TaskState>; decisions: DecisionRecord[]; onboarding: { answers: Record<string, { correct: boolean }> }; ai: { tokensUsed: number; budget: number; mode: string }; coach: CoachReport[]; counters: Record<string, number> } | null;
  skills: SkillScore[]; evidence: Evidence[]; talkingPoints: { kind: 'strength' | 'growth' | 'question'; text: string }[];
  events: SimEvent[]; eventCount: number; messages: Message[]; deliverables: Deliverable[]; notes: MentorNote[];
}
const PHASE: Record<string, [string, 'gray' | 'blue' | 'green']> = { onboarding: ['Onboarding', 'gray'], sim: ['Level 3 in progress', 'blue'], level_done: ['Level 3 complete', 'green'] };
const ago = (ts: number) => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
const scoreTone = (s: number) => (s >= 0.75 ? 'green' : s >= 0.45 ? 'amber' : 'red');

function LoginForm({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try { await rpc('mentor.login', { password }); onDone(); } catch (x) { setErr(x instanceof Error ? x.message : 'Failed'); }
  };
  return (
    <div className="wallpaper flex min-h-screen items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-2xl">
        <div className="text-xs font-semibold tracking-widest text-basil-600">{PRODUCT_NAME} · MENTOR</div>
        <h1 className="mt-2 text-xl font-bold">Mentor sign-in</h1>
        <label className="mt-5 block text-sm font-medium">Password
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm" />
        </label>
        {err && <div role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
        <Btn variant="primary" type="submit" className="mt-5 w-full">Sign in</Btn>
      </form>
    </div>
  );
}

function StudentDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const [d, setD] = useState<Detail | null>(null);
  const [runId, setRunId] = useState<string | undefined>();
  const [tab, setTab] = useState<'overview' | 'evidence' | 'decisions' | 'work' | 'messages' | 'activity'>('overview');
  const [skill, setSkill] = useState<SkillId | 'all'>('all');
  const [note, setNote] = useState('');
  const load = () => rpc<Detail>('mentor.student', { userId: id, runId }).then(setD).catch(() => {});
  useEffect(() => { void load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [id, runId]);
  if (!d) return <div className="p-10 text-sm text-muted">Loading…</div>;

  async function addNote(e: FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    await rpc('mentor.note', { userId: id, body: note });
    setNote(''); void load();
  }
  async function exportJson() {
    const full = await rpc<Detail>('mentor.student', { userId: id, runId, full: true });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(full, null, 2)], { type: 'application/json' }));
    a.download = `${d!.user.name.replace(/\W+/g, '-').toLowerCase()}-run-${d!.run?.runNumber ?? 0}.json`; a.click();
    URL.revokeObjectURL(a.href);
  }
  const run = d.run;
  const evidence = d.evidence.filter((e) => skill === 'all' || e.skill === skill);
  const tabs = [['overview', 'Overview'], ['evidence', `Evidence (${d.evidence.length})`], ['decisions', `Decisions (${run?.decisions.length ?? 0})`], ['work', `Deliverables (${d.deliverables.length})`], ['messages', 'Conversations'], ['activity', `Activity log (${d.eventCount})`]] as const;

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <button onClick={onBack} className="text-sm text-basil-700 hover:underline">← All students</button>
      <div className="mt-2 flex flex-wrap items-end gap-3">
        <div><h1 className="text-2xl font-bold tracking-tight">{d.user.name}</h1><div className="text-sm text-muted">{d.user.email} · cohort {d.user.cohort || '—'}</div></div>
        <div className="flex-1" />
        {d.runs.length > 1 && (
          <label className="text-xs text-muted">Run <select className="rounded-lg border border-line px-2 py-1 text-sm text-ink" value={run?.id} onChange={(e) => setRunId(e.target.value)}>
            {d.runs.map((r) => <option key={r.id} value={r.id}>#{r.runNumber} · {r.status === 'resigned' ? 'resigned' : PHASE[r.phase]?.[0]}</option>)}
          </select></label>
        )}
        <Btn small onClick={() => void exportJson()}>Export JSON</Btn>
      </div>
      {!run ? <p className="mt-6 text-sm text-muted">This student has not started yet.</p> : (<>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
          <Pill tone={run.status === 'resigned' ? 'red' : PHASE[run.phase]?.[1]}>{run.status === 'resigned' ? 'Resigned' : PHASE[run.phase]?.[0]}</Pill>
          <span>Company time: {fmtSim(run.clockMin)}</span><span>· AI tokens: {run.ai.tokensUsed.toLocaleString('en-US')} ({run.ai.mode} mode)</span>
          <span>· Queries run: {run.counters.queries ?? 0}</span>
          <span title="Questions to the AI assistant, and the things it did for the student: queries, reading, decks, drafts">· AI assistant: {run.counters.ai_questions ?? 0} questions, {run.counters.ai_actions ?? 0} actions ({run.counters.ai_queries ?? 0} queries)</span>
          {Object.keys(run.onboarding.answers).length > 0 && <span>· Onboarding quiz: {Object.values(run.onboarding.answers).filter((a) => a.correct).length}/{Object.keys(run.onboarding.answers).length}</span>}
        </div>
        <div className="mt-5 flex gap-1 overflow-x-auto border-b border-line" role="tablist">
          {tabs.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('whitespace-nowrap border-b-2 px-3 py-2 text-sm', tab === k ? 'border-basil-600 font-semibold text-basil-700' : 'border-transparent text-muted hover:text-ink')}>{label}</button>)}
        </div>

        {tab === 'overview' && (
          <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_1fr]">
            <section className="rounded-xl border border-line bg-white p-4">
              <h2 className="text-sm font-semibold">Soft-skill indicators</h2>
              <p className="text-xs text-muted">Scale 1 to 5, weighted by evidence. Confidence shows how much evidence there is.</p>
              <SkillRadar skills={d.skills} height={260} />
              <SkillBars skills={d.skills} />
            </section>
            <div className="space-y-6">
              <section className="rounded-xl border border-line bg-white p-4">
                <h2 className="text-sm font-semibold">For your next conversation</h2>
                {!d.talkingPoints.length && <p className="mt-1 text-sm text-muted">Not enough activity yet.</p>}
                <ul className="mt-2 space-y-2">
                  {d.talkingPoints.map((t, i) => (
                    <li key={i} className="flex gap-2 text-sm"><Pill tone={t.kind === 'strength' ? 'green' : t.kind === 'growth' ? 'amber' : 'blue'}>{t.kind === 'strength' ? 'Strength' : t.kind === 'growth' ? 'To grow' : 'Ask'}</Pill><span className="min-w-0 flex-1">{t.text.replace(/^Ask: /, '')}</span></li>
                  ))}
                </ul>
              </section>
              <section className="rounded-xl border border-line bg-white p-4">
                <h2 className="text-sm font-semibold">Tasks</h2>
                <table className="mt-2 w-full text-sm">
                  <thead><tr className="text-left text-xs text-muted"><th className="py-1 font-medium">Task</th><th className="font-medium">Urgency</th><th className="font-medium">Status</th><th className="font-medium">Attempts</th><th className="font-medium" title="Work time the task was open. Every open task counts, also in parallel.">Time open</th><th className="font-medium" title="Real time with the student present, not paused">Real time</th><th className="font-medium" title="Work time during which another task was open too">In parallel</th><th className="font-medium" title="Things the AI assistant did for the student while this task was in focus">AI actions</th></tr></thead>
                  <tbody>{Object.entries(run.tasks).map(([tid, t]) => (
                    <tr key={tid} className="border-t border-line/70"><td className="py-1.5">{TASK[tid]?.title ?? tid}</td><td>{TASK[tid] ? <Pill tone={URGENCY[TASK[tid].urgency].tone}>{URGENCY[TASK[tid].urgency].label}</Pill> : '—'}</td><td>{t.status}{t.outcome ? ` · ${t.outcome}` : ''}</td><td>{t.attempts}</td><td>{fmtDuration(t.activeMin)}</td><td>{t.realMs != null ? fmtDuration(t.realMs / 60000) : '—'}</td><td>{t.parallelMin ? fmtDuration(t.parallelMin) : '—'}</td><td>{run.counters[`ai_actions:${tid}`] ?? 0}</td></tr>
                  ))}</tbody>
                </table>
              </section>
              <section className="rounded-xl border border-line bg-white p-4">
                <h2 className="text-sm font-semibold">Your notes</h2>
                <form onSubmit={addNote} className="mt-2 flex gap-2"><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={4000} placeholder="Add a private note…" className="min-w-0 flex-1 rounded-lg border border-line px-2.5 py-1.5 text-sm" /><Btn small variant="primary" type="submit">Add</Btn></form>
                <ul className="mt-2 space-y-1.5">{d.notes.map((n) => <li key={n.id} className="rounded-lg bg-paper px-3 py-2 text-sm"><div className="text-[11px] text-muted">{new Date(n.createdAt).toLocaleString()}</div>{n.body}</li>)}</ul>
              </section>
              {run.coach.at(-1) && <section className="rounded-xl border border-line bg-white p-4"><h2 className="text-sm font-semibold">Coach summary shown to the student</h2><p className="mt-2 text-sm whitespace-pre-wrap">{run.coach.at(-1)!.body}</p></section>}
            </div>
          </div>
        )}

        {tab === 'evidence' && (
          <div className="mt-4">
            <label className="text-xs text-muted">Skill <select className="rounded-lg border border-line px-2 py-1 text-sm text-ink" value={skill} onChange={(e) => setSkill(e.target.value as SkillId | 'all')}><option value="all">All skills</option>{SKILLS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
            <table className="mt-3 w-full text-sm">
              <thead><tr className="border-b border-line text-left text-xs text-muted"><th className="py-1.5 font-medium">When</th><th className="font-medium">Skill</th><th className="font-medium">What happened</th><th className="font-medium">Signal</th><th className="font-medium">Weight</th><th className="font-medium">Task</th></tr></thead>
              <tbody>{evidence.map((e) => (
                <tr key={e.id} className="border-b border-line/60 align-top"><td className="py-1.5 pr-3 text-xs whitespace-nowrap text-muted">{fmtSim(e.tsSim)}</td><td className="pr-3 whitespace-nowrap">{SKILL_BY_ID[e.skill].name}</td><td className="pr-3">{e.explanation}</td><td className="pr-3"><Pill tone={scoreTone(e.score)}>{e.score >= 0.75 ? 'Positive' : e.score >= 0.45 ? 'Mixed' : 'Concern'}</Pill></td><td className="pr-3 text-xs">{e.weight}</td><td className="text-xs text-muted">{e.taskId ? TASK[e.taskId]?.title : e.source}{e.source === 'sample' && ' · sample work'}{e.source === 'assisted' && ' · with the AI assistant'}</td></tr>
              ))}</tbody>
            </table>
            {!evidence.length && <p className="mt-4 text-sm text-muted">No evidence yet.</p>}
          </div>
        )}

        {tab === 'decisions' && (
          <ol className="mt-5 space-y-3">
            {!run.decisions.length && <p className="text-sm text-muted">No decisions recorded yet.</p>}
            {run.decisions.map((x, i) => (
              <li key={i} className="rounded-xl border border-line bg-white p-4">
                <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold">{x.title}</span><Pill tone={x.kind === 'explicit' ? 'blue' : 'gray'}>{x.kind === 'explicit' ? 'Asked directly' : 'Observed from behaviour'}</Pill></div>
                <div className="mt-1 text-sm">Chose: <b>{x.choiceLabel}</b>{x.freeText ? ` — “${x.freeText}”` : ''}</div>
                <div className="mt-1 text-xs text-muted">{fmtSim(x.decidedSim)} · took {fmtDuration(x.decidedSim - x.askedSim)}{x.context ? ` · context: ${Object.entries(x.context).filter(([k]) => k !== 'taskId').map(([k, v]) => `${k}=${String(v)}`).join(', ')}` : ''}</div>
              </li>
            ))}
          </ol>
        )}

        {tab === 'work' && (
          <div className="mt-5 space-y-4">
            {!d.deliverables.length && <p className="text-sm text-muted">Nothing submitted yet.</p>}
            {d.deliverables.map((x) => {
              const ev = (x.evaluation ?? {}) as { issues?: string[]; strengths?: string[] };
              return (
                <article key={x.id} className="rounded-xl border border-line bg-white p-4">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">{TASK[x.taskId]?.title}<Pill>Attempt {x.attempt}</Pill><span className="text-xs font-normal text-muted">{fmtSim(x.submittedSim)}</span></div>
                  <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-paper p-3 font-sans text-sm whitespace-pre-wrap">{x.text}</pre>
                  {x.attachments.length > 0 && <div className="mt-2 text-xs text-muted">Attachments: {x.attachments.map((a) => a.name).join(', ')}</div>}
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div><div className="text-xs font-semibold text-basil-700">What worked</div><ul className="mt-1 list-disc pl-4 text-sm">{(ev.strengths ?? []).map((s, i) => <li key={i}>{s}</li>)}</ul></div>
                    <div><div className="text-xs font-semibold text-red-700">Issues found by the review</div><ul className="mt-1 list-disc pl-4 text-sm">{(ev.issues ?? []).map((s, i) => <li key={i}>{s}</li>)}</ul></div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {tab === 'messages' && (
          <div className="mt-5 space-y-5">
            {[...new Set(d.messages.map((m) => m.channel))].map((ch) => {
              const items = d.messages.filter((m) => m.channel === ch);
              const title = ch.startsWith('dm:') ? `Chat with ${nameOf(ch.slice(3))}` : ch.startsWith('#') ? ch : `Mail: ${items[0].subject ?? ''}`;
              return (
                <details key={ch} className="rounded-xl border border-line bg-white p-4">
                  <summary className="cursor-pointer text-sm font-semibold">{title} <span className="font-normal text-muted">· {items.length} messages</span></summary>
                  <div className="mt-3 space-y-2">{items.map((m) => (
                    <div key={m.id} className={cx('rounded-lg px-3 py-2 text-sm', m.from === 'me' ? 'bg-basil-50' : 'bg-paper')}>
                      <div className="text-[11px] text-muted">{nameOf(m.from, d.user.name)} · {fmtSim(m.simTs)}</div>
                      <div className="whitespace-pre-wrap">{m.body}</div>
                    </div>
                  ))}</div>
                </details>
              );
            })}
          </div>
        )}

        {tab === 'activity' && (
          <div className="mt-4">
            {d.eventCount > d.events.length && <p className="mb-2 text-xs text-muted">Showing the latest {d.events.length} of {d.eventCount} events. Export JSON for the full log.</p>}
            <table className="w-full text-xs">
              <thead><tr className="border-b border-line text-left text-muted"><th className="py-1.5 font-medium">Company time</th><th className="font-medium">Actor</th><th className="font-medium">Event</th><th className="font-medium">Details</th></tr></thead>
              <tbody>{[...d.events].reverse().map((e) => (
                <tr key={e.id} className="border-b border-line/50 align-top"><td className="py-1 pr-3 whitespace-nowrap text-muted">{fmtSim(e.tsSim)}</td><td className="pr-3 whitespace-nowrap">{e.actor}</td><td className="pr-3 font-mono whitespace-nowrap">{e.type}</td><td className="max-w-xl truncate font-mono text-muted" title={JSON.stringify(e.payload)}>{JSON.stringify(e.payload)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </>)}
    </div>
  );
}

export default function MentorApp() {
  const [auth, setAuth] = useState<'checking' | 'no' | 'yes'>('checking');
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [cohort, setCohort] = useState('all');
  const load = () => rpc<{ students: StudentRow[] }>('mentor.students').then((r) => { setStudents(r.students); setAuth('yes'); }, (e) => setAuth(e instanceof RpcError && e.status === 401 ? 'no' : 'yes'));
  useEffect(() => { void load(); }, []);
  useEffect(() => { if (auth !== 'yes' || sel) return; const t = setInterval(load, 15000); return () => clearInterval(t); }, [auth, sel]);

  if (auth === 'checking') return <div className="p-10 text-sm text-muted">Loading…</div>;
  if (auth === 'no') return <LoginForm onDone={() => void load()} />;
  const cohorts = [...new Set(students.map((s) => s.cohort).filter(Boolean))];
  const rows = students.filter((s) => cohort === 'all' || s.cohort === cohort);

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-6 py-3">
          <span className="text-sm font-bold tracking-widest text-basil-600">{PRODUCT_NAME}</span><span className="text-sm text-muted">Mentor portal</span>
          <div className="flex-1" />
          <Btn small variant="ghost" onClick={async () => { await rpc('mentor.logout'); setAuth('no'); }}>Sign out</Btn>
        </div>
      </header>
      {sel ? <StudentDetail id={sel} onBack={() => { setSel(null); void load(); }} /> : (
        <main className="mx-auto max-w-6xl px-6 py-6">
          <div className="flex flex-wrap items-end gap-3">
            <div><h1 className="text-2xl font-bold tracking-tight">Students</h1><p className="text-sm text-muted">{rows.length} students · updates every 15 seconds</p></div>
            <div className="flex-1" />
            {cohorts.length > 1 && <label className="text-xs text-muted">Cohort <select className="rounded-lg border border-line px-2 py-1 text-sm text-ink" value={cohort} onChange={(e) => setCohort(e.target.value)}><option value="all">All</option>{cohorts.map((c) => <option key={c}>{c}</option>)}</select></label>}
          </div>
          <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-line bg-paper text-left text-xs text-muted"><th className="px-4 py-2 font-medium">Student</th><th className="font-medium">Cohort</th><th className="font-medium">Stage</th><th className="font-medium">Tasks done</th><th className="font-medium">Avg skill</th><th className="font-medium">Concerns</th><th className="font-medium">Strongest / weakest</th><th className="font-medium">Last active</th></tr></thead>
              <tbody>
                {!rows.length && <tr><td colSpan={8} className="px-4 py-8 text-center text-muted">No students have signed in yet.</td></tr>}
                {rows.map((s) => {
                  const scored = s.skills.filter((x) => x.score != null).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
                  return (
                    <tr key={s.id} onClick={() => setSel(s.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setSel(s.id)} className="cursor-pointer border-b border-line/60 hover:bg-basil-50">
                      <td className="px-4 py-2.5"><div className="font-semibold">{s.name}</div><div className="text-xs text-muted">{s.email}{s.runs > 1 ? ` · ${s.runs} runs` : ''}</div></td>
                      <td>{s.cohort || '—'}</td>
                      <td><Pill tone={PHASE[s.phase]?.[1]}>{PHASE[s.phase]?.[0]}</Pill></td>
                      <td>{s.tasksDone}/3</td>
                      <td className="font-semibold">{s.avgScore?.toFixed(1) ?? '—'}</td>
                      <td>{s.flags > 0 ? <Pill tone="red">{s.flags}</Pill> : '—'}</td>
                      <td className="text-xs">{scored.length ? <>{SKILL_BY_ID[scored[0].skill].short} <span className="text-muted">/</span> {SKILL_BY_ID[scored.at(-1)!.skill].short}</> : '—'}</td>
                      <td className="text-xs text-muted">{ago(s.lastActive)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </main>
      )}
    </div>
  );
}
