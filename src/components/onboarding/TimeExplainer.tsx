// Onboarding, step 4: how time and urgency work. A small looping scene instead of a wall of text.
// It is a demo only: nothing here touches the student's real clock.
import { CalendarOff, Check, Hourglass, Pause, Play, Power } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import { cx } from '../ui';

const LEVELS = [
  { id: 'normal', label: 'Normal', color: '#2f8f5b', speed: '2.6s', pill: 'bg-basil-100 text-basil-700', text: 'It matters, but nobody is waiting on it right now.', example: 'A deep-dive for a later team meeting.' },
  { id: 'important', label: 'Important', color: '#d97706', speed: '1.5s', pill: 'bg-amber-100 text-amber-800', text: 'Someone is counting on it. Keep it moving.', example: 'A report that management is waiting for.' },
  { id: 'urgent', label: 'Urgent', color: '#dc2626', speed: '0.75s', pill: 'bg-red-100 text-red-700', text: 'Someone is blocked until you answer. Respond first, then solve.', example: 'A colleague about to make a costly call.' },
] as const;
type Level = (typeof LEVELS)[number];
const LEVEL = Object.fromEntries(LEVELS.map((l) => [l.id, l])) as Record<Level['id'], Level>;

// The scene, in seconds of running time. One demo second is four work minutes.
const A_IN = 1, B_IN = 5.5, B_DONE = 10, A_DONE = 13.5, LOOP = 17;
const CAPTIONS = [
  { from: 0, text: 'An assignment arrives with an urgency level. Its timer starts. There is no deadline and no estimate.' },
  { from: B_IN, text: 'A second one arrives. Both are open, so both are being timed.' },
  { from: B_DONE, text: 'You close the urgent one and its timer stops. The other keeps counting.' },
  { from: A_DONE, text: 'That is all we record: how long each assignment was open, next to how urgent it was.' },
];
const workMin = (sec: number) => Math.max(0, Math.floor(sec * 4));
const clock = (sec: number) => { const m = workMin(sec); return `${String(9 + Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

function Dot({ level, size = 10 }: { level: Level; size?: number }) {
  return <span className="pulse-dot inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: level.color, '--pulse-color': `${level.color}66`, '--pulse-speed': level.speed } as CSSProperties} />;
}

function Row({ title, from, level, startedAt, doneAt, t }: { title: string; from: string; level: Level; startedAt: number; doneAt: number; t: number }) {
  const done = t >= doneAt;
  const minutes = workMin((done ? doneAt : t) - startedAt);
  return (
    <div className="rise-in flex items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-3 shadow-sm">
      {done ? <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-basil-500 text-white"><Check size={12} strokeWidth={3} /></span> : <span className="flex h-5 w-5 shrink-0 items-center justify-center"><Dot level={level} /></span>}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cx('text-sm font-semibold', done && 'text-muted')}>{title}</span>
          <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-semibold', level.pill)}>{level.label}</span>
          <span className="text-[11px] text-muted">from {from}</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" style={{ color: level.color }}>
          {done ? <div className="h-full w-full rounded-full bg-basil-200" /> : <div className="comet" style={{ '--comet-speed': level.id === 'urgent' ? '1s' : '1.9s' } as CSSProperties} />}
        </div>
      </div>
      <div className="w-20 shrink-0 text-right">
        <div className={cx('font-mono text-sm font-semibold tabular-nums', done ? 'text-basil-700' : 'text-ink')}>{minutes} min</div>
        <div className="text-[10px] uppercase tracking-wider text-muted">{done ? 'closed' : 'open'}</div>
      </div>
    </div>
  );
}

export default function TimeExplainer() {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);

  // People who asked for less motion get a still frame with everything visible, and a Play button.
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setPlaying(false); setT(B_DONE + 1.5); }
  }, []);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setT((v) => (v + 0.1 >= LOOP ? 0 : v + 0.1)), 100);
    return () => clearInterval(id);
  }, [playing]);

  const caption = CAPTIONS.reduce((i, c, idx) => (t >= c.from ? idx : i), 0);

  return (
    <div className="space-y-8">
      {/* 1. The three levels */}
      <div>
        <h2 className="text-lg font-semibold">Every assignment has an urgency level</h2>
        <p className="mt-1 text-sm text-muted">That is the only signal you get. You decide what comes first and how fast to move.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {LEVELS.map((l, i) => (
            <div key={l.id} className="rise-in rounded-xl border border-line bg-white p-4" style={{ animationDelay: `${i * 90}ms` }}>
              <div className="flex items-center gap-2.5"><Dot level={l} size={12} /><span className="text-base font-bold">{l.label}</span></div>
              <p className="mt-2 text-sm leading-relaxed">{l.text}</p>
              <p className="mt-2 text-xs text-muted">For example: {l.example}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. The scene */}
      <div>
        <h2 className="text-lg font-semibold">Watch how it plays out</h2>
        <p className="mt-1 text-sm text-muted">A short loop of a morning at your desk. Try the Pause button: it works the same way in the real top bar.</p>
        <div className={cx('mt-4 overflow-hidden rounded-2xl border border-line bg-paper shadow-sm', !playing && 'demo-paused')}>
          <div className="flex items-center gap-3 bg-basil-900 px-4 py-2.5 text-white">
            <span className="text-[11px] font-bold tracking-widest text-basil-200">YOUR DESK</span>
            <div className="flex-1" />
            {!playing && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-semibold text-black">Paused · nothing is being timed</span>}
            <span className={cx('rounded-md bg-white/10 px-2.5 py-1 text-xs', !playing && 'opacity-50')}>Mon, Oct 5 · <span className="font-mono tabular-nums">{clock(t)}</span></span>
            <button type="button" onClick={() => setPlaying((p) => !p)} aria-pressed={!playing}
              className={cx('flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold', playing ? 'bg-white/15 ring-1 ring-white/25 hover:bg-white/25' : 'bg-amber-400 text-black hover:bg-amber-300')}>
              {playing ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />} {playing ? 'Pause' : 'Resume'}
            </button>
          </div>
          <div className="min-h-[188px] space-y-2.5 p-4">
            {t < A_IN && <div className="flex h-[156px] items-center justify-center text-sm text-muted">Your desk is quiet.</div>}
            {t >= B_IN && <Row title="Signups dropped: is it real?" from="Marketing" level={LEVEL.urgent} startedAt={B_IN} doneAt={B_DONE} t={t} />}
            {t >= A_IN && <Row title="Quarterly report" from="your manager" level={LEVEL.important} startedAt={A_IN} doneAt={A_DONE} t={t} />}
          </div>
          <div className="border-t border-line bg-white px-4 py-3">
            <p className="min-h-[2.5rem] text-sm leading-snug" aria-live="polite">{CAPTIONS[caption].text}</p>
            <div className="mt-2 flex gap-1.5" aria-hidden>
              {CAPTIONS.map((c, i) => <span key={c.from} className={cx('h-1 flex-1 rounded-full transition-colors duration-500', i <= caption ? 'bg-basil-500' : 'bg-line')} />)}
            </div>
          </div>
        </div>
      </div>

      {/* 3. The rules, in three lines */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: CalendarOff, title: 'No deadlines', body: 'Nobody will give you a date or an hour. Read the urgency and decide.' },
          { icon: Hourglass, title: 'No time estimates', body: 'Nobody will tell you how long something should take. That judgement is yours.' },
          { icon: Power, title: 'The clock is yours', body: 'It runs only while you are here. Close the tab or press Pause, and it stops.' },
        ].map((f, i) => (
          <div key={f.title} className="rise-in flex gap-3 rounded-xl bg-basil-50 p-4" style={{ animationDelay: `${i * 90}ms` }}>
            <f.icon size={20} className="mt-0.5 shrink-0 text-basil-600" />
            <div><div className="text-sm font-semibold">{f.title}</div><p className="mt-0.5 text-sm leading-relaxed text-muted">{f.body}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
}
