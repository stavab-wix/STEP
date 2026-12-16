import { useEffect, useState } from 'react';
import { useSim } from '../../lib/client/store';
import { PERSONA } from '../../lib/content/company';
import { TASKS, URGENCY } from '../../lib/content/tasks';
import { fmtDuration } from '../../lib/shared/simtime';
import { Avatar, Btn, cx, Empty, Pill } from '../ui';

const STATUS = { active: ['In progress', 'blue'], submitted: ['In review', 'amber'], revision: ['Changes requested', 'red'], done: ['Done', 'green'] } as const;

export default function Tasks() {
  const run = useSim((s) => s.run)!;
  const { compose, openChat, logEvent, call } = useSim.getState();
  const tester = useSim((s) => s.user?.tester === true);
  const visible = TASKS.filter((t) => run.tasks[t.id] && run.tasks[t.id].status !== 'locked');
  const [sel, setSel] = useState<string | null>(null);
  const cur = visible.find((t) => t.id === sel) ?? visible.find((t) => run.tasks[t.id].status !== 'done') ?? visible[0];
  useEffect(() => { if (cur) logEvent('task_viewed', { taskId: cur.id }); }, [cur?.id, logEvent]);
  if (!cur) return <Empty title="No assignments yet">Your manager will brief you in Huddle. Say hello to the team in the meantime.</Empty>;
  const st = run.tasks[cur.id];
  const urgency = URGENCY[cur.urgency];
  const others = visible.filter((t) => t.id !== cur.id && run.tasks[t.id].status !== 'done').length;
  return (
    <div className="flex h-full">
      <div className="w-64 shrink-0 space-y-1.5 border-r border-line bg-paper p-2.5">
        {visible.map((t) => {
          const s = run.tasks[t.id], [label, tone] = s.outcome === 'skipped' ? (['Skipped', 'gray'] as const) : s.outcome === 'sample' ? (['Sample work', 'gray'] as const) : STATUS[s.status as keyof typeof STATUS];
          return (
            <button key={t.id} onClick={() => setSel(t.id)} aria-current={t.id === cur.id} className={cx('block w-full rounded-xl border p-2.5 text-left', t.id === cur.id ? 'border-basil-500 bg-white' : 'border-transparent hover:bg-white/70')}>
              <div className="text-sm font-semibold">{t.title}</div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5"><Pill tone={URGENCY[t.urgency].tone}>{URGENCY[t.urgency].label}</Pill><Pill tone={tone}>{label}</Pill><span className="text-[11px] text-muted">from {PERSONA[t.requester].first}</span></div>
            </button>
          );
        })}
      </div>
      <div className="scroll-thin min-w-0 flex-1 overflow-auto p-6">
        <div className="flex items-start gap-3">
          <Avatar id={cur.requester} size={36} />
          <div><h2 className="text-lg font-semibold leading-tight">{cur.title}</h2><div className="text-xs text-muted">Requested by {PERSONA[cur.requester].name}, {PERSONA[cur.requester].role}</div></div>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Urgency', urgency.label],
            ['Status', st.status === 'done' ? (st.outcome === 'skipped' ? 'Skipped' : st.outcome === 'sample' ? 'Sample work' : 'Done') : STATUS[st.status as keyof typeof STATUS][0]],
            ['Time open', fmtDuration(st.activeMin)],
            ['Submissions', String(st.attempts)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-line p-3"><dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">{k}</dt><dd className={cx('mt-0.5 text-sm font-semibold', k === 'Urgency' && cur.urgency === 'urgent' && 'text-red-700', k === 'Urgency' && cur.urgency === 'important' && 'text-amber-700')}>{v}</dd></div>
          ))}
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-muted">{urgency.hint} There is no deadline and no time estimate: you decide the order and the pace.{st.status !== 'done' && others > 0 && ` ${others} other assignment${others > 1 ? 's are' : ' is'} open as well, and each one is timed.`}</p>
        <h3 className="mt-6 text-sm font-semibold">What is needed</h3>
        <p className="mt-1 text-sm leading-relaxed">{cur.summary}</p>
        <h3 className="mt-4 text-sm font-semibold">How to deliver</h3>
        <p className="mt-1 text-sm leading-relaxed">{cur.deliverable}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {cur.submitByMail && st.status !== 'done' && st.status !== 'submitted' && <Btn variant="primary" onClick={() => compose({ to: [cur.requester], subject: cur.title, submitFor: cur.id })}>Write the submission email</Btn>}
          <Btn onClick={() => openChat(`dm:${cur.requester}`)}>Ask {PERSONA[cur.requester].first} a question</Btn>
          {tester && st.status !== 'done' && <Btn onClick={() => void call('tester.skip', { target: cur.id }).catch(() => {})}>Skip this assignment (tester)</Btn>}
          {tester && run.phase === 'sim' && (st.status !== 'done' || st.outcome === 'skipped') && <Btn onClick={() => void call('tester.skip', { target: cur.id, sample: true }).catch(() => {})}>Fill with sample work (tester)</Btn>}
        </div>
        {st.status === 'submitted' && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Submitted. {PERSONA[cur.requester].first} is reviewing it and will get back to you.</p>}
        {st.status === 'revision' && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{PERSONA[cur.requester].first} asked for changes. Check your Mail, fix them and submit again.</p>}
      </div>
    </div>
  );
}
