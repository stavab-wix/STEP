import { type LucideIcon, BarChart3, BookOpen, Clock3, Database, GraduationCap, Layers, ListChecks, LogOut, Mail as MailIcon, MessageSquare, Sparkles, Users, X } from 'lucide-react';
import { useEffect, useRef, useState, type ComponentType, type PointerEvent as RPointerEvent } from 'react';
import { rpc } from '../lib/client/api';
import { unreadIn, useSim, type AppId, type Win } from '../lib/client/store';
import { COMPANY, PRODUCT_NAME } from '../lib/content/company';
import { TASK, URGENCY } from '../lib/content/tasks';
import { PauseButton, PausedOverlay } from './ClockControl';
import { fmtSimDate, fmtSimTime } from '../lib/shared/simtime';
import Assistant from './apps/Assistant';
import Dashboard from './apps/Dashboard';
import Directory from './apps/Directory';
import Huddle from './apps/Huddle';
import MailApp from './apps/Mail';
import Report from './apps/Report';
import ResourceClock from './apps/ResourceClock';
import Deck from './apps/Deck';
import Tasks from './apps/Tasks';
import Wiki from './apps/Wiki';
import Workbench from './apps/Workbench';
import { Avatar, Btn, cx } from './ui';

interface AppDef { id: AppId; title: string; icon: LucideIcon; view: ComponentType; dock: boolean }
export const APPS: AppDef[] = [
  { id: 'huddle', title: 'Huddle', icon: MessageSquare, view: Huddle, dock: true },
  { id: 'mail', title: 'Mail', icon: MailIcon, view: MailApp, dock: true },
  { id: 'tasks', title: 'My Tasks', icon: ListChecks, view: Tasks, dock: true },
  { id: 'dashboard', title: 'Dashboard', icon: BarChart3, view: Dashboard, dock: true },
  { id: 'sql', title: 'SQL Workbench', icon: Database, view: Workbench, dock: true },
  { id: 'slides', title: 'Deck', icon: Layers, view: Deck, dock: true },
  { id: 'wiki', title: 'Wiki', icon: BookOpen, view: Wiki, dock: true },
  { id: 'directory', title: 'Directory', icon: Users, view: Directory, dock: true },
  { id: 'assistant', title: 'AI Assistant', icon: Sparkles, view: Assistant, dock: true },
  { id: 'clock', title: 'Time & resources', icon: Clock3, view: ResourceClock, dock: false },
  { id: 'report', title: 'Level summary', icon: GraduationCap, view: Report, dock: false },
];
const APP = Object.fromEntries(APPS.map((a) => [a.id, a])) as Record<AppId, AppDef>;

function WindowFrame({ win }: { win: Win }) {
  const { focusApp, closeApp, moveWin } = useSim.getState();
  const app = APP[win.id];
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button') || win.max) return;
    drag.current = { dx: e.clientX - win.x, dy: e.clientY - win.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    moveWin(win.id, { x: Math.max(-win.w + 120, Math.min(e.clientX - drag.current.dx, window.innerWidth - 200)), y: Math.max(0, Math.min(e.clientY - drag.current.dy, window.innerHeight - 100)) });
  };
  const style = win.max ? { inset: 0, zIndex: win.z } : { left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z };
  const View = app.view;
  return (
    <section role="dialog" aria-label={app.title} onPointerDownCapture={() => focusApp(win.id)} style={style}
      className={cx('absolute flex flex-col overflow-hidden bg-white shadow-2xl ring-1 ring-black/10', !win.max && 'rounded-xl')}>
      <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} onDoubleClick={() => moveWin(win.id, { max: !win.max })}
        className="flex h-9 shrink-0 cursor-default items-center gap-2 border-b border-line bg-paper px-3 select-none">
        <app.icon size={14} className="text-basil-600" />
        <span className="flex-1 truncate text-xs font-semibold">{app.title}</span>
        <button aria-label={win.max ? 'Restore window' : 'Maximize window'} onClick={() => moveWin(win.id, { max: !win.max })} className="rounded px-1.5 py-0.5 text-xs text-muted hover:bg-black/10">{win.max ? '❐' : '□'}</button>
        <button aria-label={`Close ${app.title}`} onClick={() => closeApp(win.id)} className="rounded p-0.5 text-muted hover:bg-red-100 hover:text-red-700"><X size={14} /></button>
      </div>
      <div className="min-h-0 flex-1"><View /></div>
    </section>
  );
}

function Toasts() {
  const toasts = useSim((s) => s.toasts);
  const { dismissToast, openChat, openApp, openDeck } = useSim.getState();
  useEffect(() => {
    if (!toasts.length) return;
    const t = setTimeout(() => dismissToast(toasts[0].id), toasts[0].urgent ? 12000 : 7000);
    return () => clearTimeout(t);
  }, [toasts, dismissToast]);
  return (
    <div className="pointer-events-none absolute top-3 right-3 z-[9999] flex w-80 flex-col gap-2" aria-live="polite">
      {toasts.map((t) => (
        <button key={t.id} onClick={() => { dismissToast(t.id); if (t.open) openDeck(t.open); else if (t.app === 'huddle' && t.channel) openChat(t.channel); else { useSim.setState({ mailThread: t.channel ?? null, mailDraft: null }); openApp('mail'); } }}
          className={cx('toast pointer-events-auto rounded-xl bg-white p-3 text-left shadow-xl ring-1', t.urgent ? 'ring-2 ring-red-400' : 'ring-black/10')}>
          <div className="flex items-center gap-2 text-xs font-semibold">{t.urgent && !t.open && <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] text-white">URGENT</span>}<span className="truncate">{t.title}</span></div>
          <div className="mt-0.5 line-clamp-2 text-xs text-muted">{t.body}</div>
        </button>
      ))}
    </div>
  );
}

export default function Desktop() {
  const run = useSim((s) => s.run)!;
  const user = useSim((s) => s.user)!;
  const wins = useSim((s) => s.wins);
  const messages = useSim((s) => s.messages);
  const { openApp, call, boot } = useSim.getState();
  const [menu, setMenu] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const [reason, setReason] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    openApp(run.phase === 'level_done' ? 'report' : 'huddle');
  }, [openApp, run.phase]);
  useEffect(() => { if (run.phase === 'level_done') openApp('report'); }, [run.phase, openApp]);

  const channels = [...new Set(messages.map((m) => m.channel))];
  const unread = (kind: 'chat' | 'mail') => channels.filter((c) => (kind === 'mail') === c.startsWith('t:')).reduce((a, c) => a + unreadIn(messages, run.read, c), 0);
  const badge: Partial<Record<AppId, number>> = { huddle: unread('chat'), mail: unread('mail'), tasks: Object.values(run.tasks).filter((t) => t.status === 'revision').length, slides: (run.reminders ?? []).filter((r) => r.status === 'due').length };
  // The most urgent open assignment. There are no deadlines to count down to.
  const RANK = { urgent: 0, important: 1, normal: 2 } as const;
  const open = Object.keys(run.tasks).filter((id) => TASK[id] && run.tasks[id].status !== 'done' && run.tasks[id].status !== 'locked').sort((a, b) => RANK[TASK[a].urgency] - RANK[TASK[b].urgency])[0];
  const openCount = Object.values(run.tasks).filter((t) => t.status !== 'done' && t.status !== 'locked').length;

  async function resign() {
    await rpc('run.resign', { reason });
    setConfirmResign(false); setMenu(false);
    await boot();
  }
  async function logout() { await rpc('auth.logout'); await boot(); }

  return (
    <div className="wallpaper relative h-screen overflow-hidden">
      <header className="absolute inset-x-0 top-0 z-[9000] flex h-11 items-center gap-3 bg-black/35 px-4 text-white backdrop-blur">
        <span className="text-xs font-bold tracking-widest text-basil-200">{PRODUCT_NAME}</span>
        <span className="text-xs text-white/60">{COMPANY.name} workspace</span>
        <div className="flex-1" />
        {open && (
          <button onClick={() => openApp('tasks')} className={cx('hidden items-center gap-1.5 rounded-md px-2 py-1 text-xs sm:flex', TASK[open].urgency === 'urgent' ? 'bg-red-500/85' : TASK[open].urgency === 'important' ? 'bg-amber-500/80' : 'bg-white/10 hover:bg-white/20')}>
            <span className="font-semibold">{URGENCY[TASK[open].urgency].label}</span> · {TASK[open].title}{openCount > 1 && <span className="text-white/75"> +{openCount - 1} open</span>}
          </button>
        )}
        <button onClick={() => openApp('clock')} className="flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium hover:bg-white/20" aria-label="Open time and resources">
          <Clock3 size={13} /> {fmtSimDate(run.sim.clockMin)} · <span className="font-mono">{fmtSimTime(run.sim.clockMin)}</span>
        </button>
        {run.phase === 'sim' && <PauseButton dark />}
        <div className="relative">
          <button onClick={() => setMenu(!menu)} aria-haspopup="menu" aria-expanded={menu} className="flex items-center gap-2 rounded-md px-1.5 py-1 text-xs hover:bg-white/10">
            <Avatar id="me" me={user.name} size={22} /> <span className="hidden sm:inline">{user.name}</span>
          </button>
          {menu && (
            <div role="menu" className="absolute right-0 mt-1 w-60 rounded-xl bg-white p-1.5 text-sm text-ink shadow-xl ring-1 ring-black/10">
              <div className="px-2.5 py-1.5 text-xs text-muted">{user.email}<br />Run #{run.runNumber} · Level {run.level}</div>
              <button role="menuitem" onClick={() => { setConfirmResign(true); setMenu(false); }} className="block w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-paper">Resign and start over at another company…</button>
              <button role="menuitem" onClick={() => void logout()} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-paper"><LogOut size={14} /> Sign out</button>
            </div>
          )}
        </div>
      </header>

      <nav aria-label="Applications" className="absolute top-11 bottom-0 left-0 z-[8000] flex w-[84px] flex-col items-center gap-1 overflow-y-auto bg-black/25 py-3 backdrop-blur">
        {APPS.filter((a) => a.dock).map((a) => {
          const isOpen = wins.some((w) => w.id === a.id), n = badge[a.id] ?? 0;
          return (
            <button key={a.id} onClick={() => openApp(a.id)} className={cx('relative flex w-[72px] flex-col items-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium text-white/85 hover:bg-white/15', isOpen && 'bg-white/15')}>
              <a.icon size={20} />
              <span className="leading-tight">{a.title}</span>
              {n > 0 && <span className="absolute top-1 right-2 min-w-4 rounded-full bg-red-500 px-1 text-center text-[10px] font-bold text-white" aria-label={`${n} unread`}>{n}</span>}
            </button>
          );
        })}
      </nav>

      <main className="absolute top-11 right-0 bottom-0 left-[84px]">
        {wins.map((w) => <WindowFrame key={w.id} win={w} />)}
        {!wins.length && <div className="flex h-full items-center justify-center text-sm text-white/50">Open an app from the dock on the left.</div>}
        <Toasts />
      </main>

      {confirmResign && (
        <div className="absolute inset-0 z-[9500] flex items-center justify-center bg-black/50 p-6">
          <div role="alertdialog" aria-label="Resign" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-semibold">Resign from {COMPANY.name}?</h2>
            <p className="mt-2 text-sm text-muted">You will start again at level 3 with a clean slate: new first day, same company data. This run stays on record for your mentor, including the fact that you left. It cannot be undone.</p>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why are you leaving? (optional, your mentor will see this)" className="mt-3 h-20 w-full rounded-lg border border-line p-2 text-sm" maxLength={500} />
            <div className="mt-4 flex justify-end gap-2">
              <Btn onClick={() => setConfirmResign(false)}>Stay</Btn>
              <Btn variant="danger" onClick={() => void resign()}>Resign and restart</Btn>
            </div>
          </div>
        </div>
      )}
      <PausedOverlay />
    </div>
  );
}
