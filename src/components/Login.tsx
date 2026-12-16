import { useState, type FormEvent } from 'react';
import { rpc } from '../lib/client/api';
import { useSim } from '../lib/client/store';
import { COMPANY, PRODUCT_NAME } from '../lib/content/company';
import { Btn } from './ui';

const field = 'mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-basil-500 focus:ring-2 focus:ring-basil-100';

export default function Login() {
  const boot = useSim((s) => s.boot);
  const [mode, setMode] = useState<'new' | 'back'>('new');
  const [f, setF] = useState({ name: '', email: '', pin: '', cohort: '', consent: false });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr(null); setBusy(true);
    try {
      await rpc('auth.login', mode === 'new' ? f : { email: f.email, pin: f.pin, returning: true });
      await boot();
    } catch (x) {
      const msg = x instanceof Error ? x.message : 'Could not sign in';
      // Unknown email: move to the sign-up form with the email and PIN already filled in.
      if (mode === 'back' && msg.startsWith('There is no account')) setMode('new');
      setErr(msg);
    }
    setBusy(false);
  }

  return (
    <div className="wallpaper flex min-h-screen items-center justify-center p-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl md:grid-cols-2">
        <div className="hidden flex-col justify-between bg-basil-900 p-10 text-white md:flex">
          <div>
            <div className="text-sm font-semibold tracking-widest text-basil-200">{PRODUCT_NAME}</div>
            <h1 className="mt-6 text-3xl font-bold leading-tight">Your first week as a Data Analyst starts here.</h1>
            <p className="mt-4 text-sm leading-relaxed text-white/75">
              You are joining {COMPANY.name}, a meal-kit company. You get a desk, a team, three years of company data and real assignments.
              How you handle them is what counts.
            </p>
          </div>
          <ul className="space-y-2 text-sm text-white/80">
            <li>· Real requests from colleagues, over chat and email</li>
            <li>· A full data warehouse you query with SQL</li>
            <li>· Feedback from your manager at the end</li>
          </ul>
        </div>
        <form onSubmit={submit} className="p-8 md:p-10">
          <div className="mb-6 flex gap-1 rounded-lg bg-paper p-1 text-sm">
            {(['new', 'back'] as const).map((m) => (
              <button key={m} type="button" onClick={() => { setMode(m); setErr(null); }}
                className={`flex-1 rounded-md px-3 py-1.5 font-medium ${mode === m ? 'bg-white shadow-sm' : 'text-muted'}`}>
                {m === 'new' ? 'I am new' : 'I have been here before'}
              </button>
            ))}
          </div>
          {mode === 'new' && (
            <label className="mb-4 block text-sm font-medium">Full name
              <input className={field} value={f.name} onChange={set('name')} autoComplete="name" required minLength={2} maxLength={60} />
            </label>
          )}
          <label className="mb-4 block text-sm font-medium">Email
            <input className={field} type="email" value={f.email} onChange={set('email')} autoComplete="email" required />
          </label>
          <label className="mb-4 block text-sm font-medium">{mode === 'new' ? 'Choose a PIN (4 to 8 digits)' : 'Your PIN'}
            <input className={field} type="password" inputMode="numeric" pattern="\d{4,8}" value={f.pin} onChange={set('pin')} autoComplete={mode === 'new' ? 'new-password' : 'current-password'} required />
            {mode === 'new' && <span className="mt-1 block text-xs font-normal text-muted">You will need the email and PIN to continue where you left off, from any device.</span>}
          </label>
          {mode === 'new' && (
            <>
              <label className="mb-4 block text-sm font-medium">Cohort code
                <input className={field} value={f.cohort} onChange={set('cohort')} autoComplete="off" />
                <span className="mt-1 block text-xs font-normal text-muted">You got it from your mentor.</span>
              </label>
              <label className="mb-5 flex items-start gap-2 text-xs text-muted">
                <input type="checkbox" className="mt-0.5" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} />
                <span>I understand that my actions and messages inside the simulator are recorded and shared with my mentor, so they can give me feedback.</span>
              </label>
            </>
          )}
          {err && <div role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
          <Btn variant="primary" type="submit" disabled={busy} className="w-full">{busy ? 'One moment…' : mode === 'new' ? 'Start my first day' : 'Continue'}</Btn>
        </form>
      </div>
    </div>
  );
}
