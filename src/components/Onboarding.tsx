import { useEffect, useState } from 'react';
import { useSim } from '../lib/client/store';
import { PRODUCT_NAME } from '../lib/content/company';
import { WIKI } from '../lib/content/wiki';
import { ClockText, PauseButton, PausedOverlay } from './ClockControl';
import TimeExplainer from './onboarding/TimeExplainer';
import { ArrowRight } from 'lucide-react';
import { Btn, cx } from './ui';
import { Markdown } from './apps/Wiki';

export default function Onboarding() {
  const run = useSim((s) => s.run)!;
  const steps = useSim((s) => s.onboarding);
  const call = useSim((s) => s.call);
  const user = useSim((s) => s.user)!;
  const tester = user.tester === true;
  const reached = Math.min(run.onboarding.step, steps.length - 1);
  // The server remembers how far the student got; going back to re-read is local only.
  const [view, setView] = useState(reached);
  // The welcome screen comes first, on its own, for a student who has not started reading yet.
  const [welcome, setWelcome] = useState(reached === 0);
  const [doc, setDoc] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setView(reached); }, [reached]);
  useEffect(() => { window.scrollTo(0, 0); setDoc(null); }, [view, welcome]);
  const step = steps[view];
  if (!step) return null;
  const firstName = user.name.trim().split(/\s+/)[0];
  const last = view + 1 >= steps.length;

  async function next() {
    if (view < reached) { setView(view + 1); return; }
    setBusy(true); setErr(null);
    try { await call('onboarding.next'); } catch (e) { setErr(e instanceof Error ? e.message : 'Failed'); }
    setBusy(false);
  }
  async function skipAll() {
    setBusy(true); setErr(null);
    try { await call('tester.skip', { target: 'onboarding' }); } catch (e) { setErr(e instanceof Error ? e.message : 'Failed'); }
    setBusy(false);
  }
  const wikiDoc = doc ? WIKI.find((d) => d.id === doc) : null;
  const library = (
    <div className="rounded-xl border border-line bg-white p-4">
      <div className="text-sm font-semibold">Company library</div>
      <p className="mt-1 text-xs text-muted">Read as much as you like. The whole library stays available at your desk.</p>
      <div className="mt-3 space-y-1">
        {step.wikiDocs.map((id) => {
          const d = WIKI.find((x) => x.id === id);
          return d && <button key={id} onClick={() => setDoc(id)} className="block w-full rounded-lg px-2.5 py-1.5 text-left text-sm text-basil-700 hover:bg-basil-50">{d.title}</button>;
        })}
      </div>
    </div>
  );

  if (welcome) {
    return (
      <div className="welcome-hero flex min-h-screen flex-col text-white">
        <header className="flex items-center gap-4 px-6 py-4 sm:px-10">
          <div className="text-sm font-semibold tracking-widest text-basil-200">{PRODUCT_NAME}</div>
          <div className="flex-1" />
          <span className="hidden text-xs text-white/70 sm:inline"><ClockText /></span>
          <PauseButton dark />
        </header>
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 pb-24 sm:px-10">
          <div className="rise-in text-sm font-semibold tracking-widest text-basil-200 uppercase sm:text-base" style={{ animationDelay: '120ms' }}>Hi {firstName}</div>
          <h1 className="rise-in mt-4 text-6xl leading-[1.02] font-bold tracking-tight sm:text-8xl lg:text-9xl" style={{ animationDelay: '220ms' }}>Welcome to Basil!</h1>
          <p className="rise-in mt-8 max-w-3xl text-2xl leading-snug text-white/85 sm:text-4xl" style={{ animationDelay: '360ms' }}>
            We are excited that you are joining us as a <span className="font-semibold text-white">Junior Data Analyst</span>.
          </p>
          <p className="rise-in mt-8 max-w-xl text-base leading-relaxed text-white/60" style={{ animationDelay: '480ms' }}>
            Four short pages before you get to your desk: the company, your team, your tools, and how time works here. Nothing to answer, just read.
          </p>
          <div className="rise-in mt-12 flex flex-wrap items-center gap-3" style={{ animationDelay: '620ms' }}>
            <button autoFocus onClick={() => setWelcome(false)} className="inline-flex items-center gap-2.5 rounded-2xl bg-white px-8 py-4 text-lg font-semibold text-basil-900 shadow-lg transition-transform hover:translate-x-0.5 hover:bg-basil-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              Next <ArrowRight size={20} />
            </button>
            {tester && <button disabled={busy} onClick={() => void skipAll()} className="rounded-2xl px-5 py-4 text-sm font-medium text-white/70 ring-1 ring-white/25 hover:bg-white/10 disabled:opacity-60">Skip onboarding (tester)</button>}
          </div>
          {err && <div role="alert" className="mt-4 max-w-md rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
        </main>
        <PausedOverlay />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-10 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-6 py-3">
          <div className="text-sm font-semibold tracking-widest text-basil-600">{PRODUCT_NAME}</div>
          <div className="flex flex-1 items-center justify-center gap-2" aria-label={`Step ${view + 1} of ${steps.length}`}>
            {steps.map((s, i) => <span key={s.id} className={cx('h-1.5 w-12 rounded-full transition-colors duration-500', i <= view ? 'bg-basil-500' : 'bg-line')} />)}
          </div>
          <span className="hidden text-xs text-muted sm:inline"><ClockText /></span>
          <PauseButton />
          <div className="hidden text-sm text-muted md:block">{user.name}</div>
        </div>
      </header>

      <main key={step.id} className="mx-auto max-w-5xl px-6 py-8">
        <div className={cx('grid gap-8', step.id !== 'time' && 'lg:grid-cols-[1fr_320px]')}>
          <section className="min-w-0">
            <div className="text-xs font-semibold tracking-wider text-basil-600 uppercase">{step.subtitle}</div>
            <h2 className="mt-1 text-3xl font-bold tracking-tight">{step.title}</h2>
            {step.id === 'time' ? (
              <div className="mt-6"><TimeExplainer /></div>
            ) : (
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {step.sections.map((s, i) => (
                  <div key={s.heading} className="rise-in rounded-xl border border-line bg-white p-5" style={{ animationDelay: `${i * 70}ms` }}>
                    <div className="text-sm font-semibold">{s.heading}</div>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.body}</p>
                  </div>
                ))}
              </div>
            )}
            {err && <div role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
            <div className="mt-10 flex items-center gap-2">
              <Btn disabled={busy} onClick={() => (view > 0 ? setView(view - 1) : setWelcome(true))}>Back</Btn>
              <div className="flex-1" />
              {tester && <Btn disabled={busy} onClick={() => void skipAll()}>Skip onboarding (tester)</Btn>}
              <Btn variant="primary" disabled={busy} onClick={() => void next()}>{last ? 'Go to my desk' : 'Continue'}</Btn>
            </div>
          </section>
          {step.id !== 'time' && <aside className="lg:sticky lg:top-20 lg:self-start">{library}</aside>}
        </div>
      </main>

      {wikiDoc && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-6" onClick={() => setDoc(null)}>
          <div role="dialog" aria-label={wikiDoc.title} className="scroll-thin max-h-[85vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-8 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <Markdown source={wikiDoc.body} />
            <div className="mt-6 text-right"><Btn onClick={() => setDoc(null)}>Close</Btn></div>
          </div>
        </div>
      )}
      <PausedOverlay />
    </div>
  );
}
