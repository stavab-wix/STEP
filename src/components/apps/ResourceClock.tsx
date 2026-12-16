import { FastForward } from 'lucide-react';
import { useState } from 'react';
import { useSim } from '../../lib/client/store';
import { TASKS, URGENCY } from '../../lib/content/tasks';
import { fmtDuration, fmtSim } from '../../lib/shared/simtime';
import { Btn, cx, Pill } from '../ui';

export default function ResourceClock() {
  const run = useSim((s) => s.run)!;
  const call = useSim((s) => s.call);
  const tester = useSim((s) => s.user?.tester === true);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const tasks = TASKS.filter((t) => run.tasks[t.id] && run.tasks[t.id].status !== 'locked');
  const skip = async (minutes: number) => { setBusy(true); try { await call('clock.skip', { minutes }); } catch { /* ignore */ } setBusy(false); };
  const testerSkip = async (target: string, sample = false) => { setBusy(true); setErr(null); try { await call('tester.skip', { target, sample }); } catch (e) { setErr(e instanceof Error ? e.message : 'Failed'); } setBusy(false); };
  const open = TASKS.filter((t) => run.tasks[t.id]?.status !== 'done');
  /** Tasks the tester can still act on: open ones, and skipped ones that can be filled with sample work. */
  const fillable = TASKS.filter((t) => run.tasks[t.id]?.status !== 'done' || run.tasks[t.id]?.outcome === 'skipped');
  const earned = tasks.filter((t) => run.tasks[t.id].status === 'done' && !['skipped', 'sample'].includes(run.tasks[t.id].outcome ?? '')).reduce((a, t) => a + t.value, 0);
  const openNow = tasks.filter((t) => run.tasks[t.id].status !== 'done').length;

  return (
    <div className="scroll-thin h-full overflow-auto p-5 text-sm">
      <div className="rounded-xl bg-basil-900 p-4 text-white">
        <div className="text-xs text-white/60">Company time</div>
        <div className="text-2xl font-bold tracking-tight">{fmtSim(run.sim.clockMin)}</div>
        <div className="mt-1 text-xs text-white/70">This is your own clock. It runs only while you are here, and stops when you close the tab or press Pause in the top bar. 1 real minute = {run.speed} work minutes.</div>
      </div>
      <h3 className="mt-5 mb-1 text-xs font-semibold uppercase tracking-wider text-muted">Time on your assignments</h3>
      <p className="mb-2 text-xs text-muted">No deadlines and no estimates. Each assignment is timed while it is open{openNow > 1 ? `, and ${openNow} are open right now` : ''}.</p>
      {!tasks.length && <p className="text-muted">No assignments yet.</p>}
      <div className="space-y-2.5">
        {tasks.map((t) => {
          const s = run.tasks[t.id], done = s.status === 'done';
          return (
            <div key={t.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{t.title}</span><Pill tone={URGENCY[t.urgency].tone}>{URGENCY[t.urgency].label}</Pill></div>
                <div className="mt-0.5 text-xs text-muted">{done ? (s.outcome === 'skipped' ? 'Skipped' : s.outcome === 'sample' ? 'Sample work' : 'Closed') : 'Open'} · business value {t.value}</div>
              </div>
              <div className="text-right"><div className={cx('font-mono text-sm font-semibold tabular-nums', done && 'text-basil-700')}>{fmtDuration(s.activeMin)}</div><div className="text-[10px] uppercase tracking-wider text-muted">{done ? 'took' : 'so far'}</div></div>
            </div>
          );
        })}
      </div>
      <h3 className="mt-5 mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Return on your time</h3>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-line p-3"><div className="text-lg font-bold">{tasks.filter((t) => run.tasks[t.id].status === 'done').length}/{tasks.length}</div><div className="text-[11px] text-muted">assignments closed</div></div>
        <div className="rounded-xl border border-line p-3"><div className="text-lg font-bold">{earned}</div><div className="text-[11px] text-muted">value delivered</div></div>
        <div className="rounded-xl border border-line p-3"><div className="text-lg font-bold">{run.ai.tokensUsed.toLocaleString('en-US')}</div><div className="text-[11px] text-muted">AI tokens of {run.ai.budget.toLocaleString('en-US')}</div></div>
      </div>
      {tester && run.phase === 'sim' && (
        <div className="mt-5 rounded-xl border border-dashed border-amber-400 bg-amber-50 p-3">
          <div className="text-xs font-semibold text-amber-900">Tester tools</div>
          <p className="mt-0.5 text-xs text-amber-900/80">Only test accounts see this. <b>Skip</b> closes an assignment without a score. <b>Sample work</b> fills it with a prepared junior analyst's work, so the report has feedback to show. Work you did yourself is kept.</p>
          {fillable.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {fillable.map((t) => {
                const isOpen = run.tasks[t.id]?.status !== 'done';
                return (
                  <div key={t.id} className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="min-w-0 flex-1 truncate font-semibold text-amber-900">{t.title}{!isOpen && <span className="font-normal"> · skipped</span>}</span>
                    {isOpen && <Btn small disabled={busy} onClick={() => void testerSkip(t.id)}><FastForward size={12} /> Skip</Btn>}
                    <Btn small disabled={busy} onClick={() => void testerSkip(t.id, true)}>Sample work</Btn>
                  </div>
                );
              })}
              <div className="flex flex-wrap items-center gap-2 border-t border-amber-300/60 pt-2 text-xs">
                <span className="min-w-0 flex-1 font-semibold text-amber-900">Everything above</span>
                {open.length > 0 && <Btn small disabled={busy} onClick={() => void testerSkip('level')}><FastForward size={12} /> Skip all</Btn>}
                <Btn small disabled={busy} onClick={() => void testerSkip('level', true)}>Sample work for all</Btn>
              </div>
            </div>
          )}
          {!open.length && !run.coach.length && <p className="mt-2 text-xs font-semibold text-amber-900">All assignments are closed. Noa's feedback email arrives in a moment.</p>}
          {!open.length && run.coach.length > 0 && (
            <div className="mt-2">
              <p className="text-xs text-amber-900/80">The feedback is in Mail. Answer Noa in Huddle to close the level, or open the report directly.</p>
              <div className="mt-2"><Btn small disabled={busy} onClick={() => void testerSkip('report')}><FastForward size={12} /> Open the level report</Btn></div>
            </div>
          )}
          {err && <p role="alert" className="mt-2 text-xs text-red-700">{err}</p>}
        </div>
      )}
      {run.canSkip && run.phase === 'sim' && (
        <div className="mt-5 rounded-xl border border-dashed border-line p-3">
          <div className="text-xs font-semibold">Waiting for someone?</div>
          <p className="mt-0.5 text-xs text-muted">Skip ahead in company time. Open assignments keep being timed while you skip.</p>
          <div className="mt-2 flex gap-2">{[5, 15, 60].map((m) => <Btn key={m} small disabled={busy} onClick={() => void skip(m)}><FastForward size={12} /> {m} min</Btn>)}</div>
        </div>
      )}
    </div>
  );
}
