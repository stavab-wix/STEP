import { useEffect } from 'react';
import { useSim } from '../lib/client/store';
import Desktop from './Desktop';
import Login from './Login';
import Onboarding from './Onboarding';
import { Btn } from './ui';

export default function App() {
  const status = useSim((s) => s.status);
  const phase = useSim((s) => s.run?.phase);
  const error = useSim((s) => s.error);
  const boot = useSim((s) => s.boot);
  const poll = useSim((s) => s.poll);

  useEffect(() => { void boot(); }, [boot]);
  useEffect(() => {
    if (status !== 'ready') return;
    const t = setInterval(() => void poll(), 4000);
    const onVisible = () => { if (!document.hidden) void poll(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVisible); };
  }, [status, poll]);

  if (status === 'loading') return <div className="wallpaper flex h-screen items-center justify-center text-sm text-white/70">Loading your workspace…</div>;
  if (status === 'error') return (
    <div className="flex h-screen flex-col items-center justify-center gap-3">
      <div className="text-sm">Could not load the workspace: {error}</div>
      <Btn variant="primary" onClick={() => void boot()}>Try again</Btn>
    </div>
  );
  if (status === 'anon') return <Login />;
  return phase === 'onboarding' ? <Onboarding /> : <Desktop />;
}
