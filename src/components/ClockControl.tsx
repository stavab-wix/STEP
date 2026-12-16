// The student's own clock: it only runs while they are here, and they can stop it themselves.
import { Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { useSim } from '../lib/client/store';
import { fmtSimDate, fmtSimTime } from '../lib/shared/simtime';
import { cx } from './ui';

function usePause() {
  const paused = useSim((s) => s.run?.sim.paused === true);
  const call = useSim((s) => s.call);
  const [busy, setBusy] = useState(false);
  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    try { await call('clock.pause', { paused: !paused }); } catch { /* the next poll shows the real state */ }
    setBusy(false);
  };
  return { paused, busy, toggle };
}

/** Pause / Resume button for a header. `dark` is for the desktop's dark top bar. */
export function PauseButton({ dark }: { dark?: boolean }) {
  const { paused, busy, toggle } = usePause();
  return (
    <button onClick={() => void toggle()} disabled={busy} aria-pressed={paused}
      className={cx('flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-60',
        dark ? (paused ? 'bg-amber-400 text-black hover:bg-amber-300' : 'bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/25')
          : (paused ? 'bg-amber-400 text-black hover:bg-amber-300' : 'border border-line bg-white text-ink hover:bg-paper'))}>
      {paused ? <Play size={12} fill="currentColor" /> : <Pause size={12} fill="currentColor" />} {paused ? 'Resume' : 'Pause'}
    </button>
  );
}

/** Company time, as text. */
export function ClockText() {
  const run = useSim((s) => s.run)!;
  return <>{fmtSimDate(run.sim.clockMin)} · <span className="font-mono">{fmtSimTime(run.sim.clockMin)}</span></>;
}

/** Covers the whole screen while paused, so no work happens off the clock. */
export function PausedOverlay() {
  const { paused, busy, toggle } = usePause();
  if (!paused) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Clock paused" className="fixed inset-0 z-[10000] flex items-center justify-center bg-basil-900/75 p-6 backdrop-blur-md">
      <div className="rise-in w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700"><Pause size={26} fill="currentColor" /></div>
        <h2 className="mt-4 text-xl font-bold tracking-tight">Your clock is paused</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">Nothing is being timed and nobody is waiting. Everything is exactly where you left it.</p>
        <button onClick={() => void toggle()} disabled={busy} autoFocus className="mt-6 inline-flex items-center gap-2 rounded-xl bg-basil-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-basil-700 disabled:opacity-60">
          <Play size={14} fill="currentColor" /> Resume
        </button>
      </div>
    </div>
  );
}
