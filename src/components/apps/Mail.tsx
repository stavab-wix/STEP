import { PenSquare, Reply } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { unreadIn, useSim, type MailDraft } from '../../lib/client/store';
import { PERSONAS } from '../../lib/content/company';
import { TASK, TASKS } from '../../lib/content/tasks';
import { fmtSim } from '../../lib/shared/simtime';
import { Avatar, Btn, cx, Empty, nameOf, Pill } from '../ui';
import { AttachmentChips, AttachmentPicker } from './Attachments';

function Compose({ draft }: { draft: MailDraft }) {
  const run = useSim((s) => s.run)!;
  const call = useSim((s) => s.call);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<MailDraft>) => useSim.setState({ mailDraft: { ...draft, ...patch } });
  const openTasks = TASKS.filter((t) => t.submitByMail && ['active', 'revision'].includes(run.tasks[t.id]?.status ?? ''));
  const field = 'w-full rounded-lg border border-line px-2.5 py-1.5 text-sm outline-none focus:border-basil-500';

  async function send(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      await call('mail.send', { ...draft, attachments: draft.attachments });
      useSim.setState({ mailDraft: null, mailThread: draft.thread ?? null });
    } catch (x) { setErr(x instanceof Error ? x.message : 'Could not send'); }
    setBusy(false);
  }
  return (
    <form onSubmit={send} className="flex h-full flex-col gap-2.5 p-4">
      <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">New message</h2><Btn small type="button" variant="ghost" onClick={() => useSim.setState({ mailDraft: null })}>Discard</Btn></div>
      <label className="flex items-center gap-2 text-sm"><span className="w-16 text-muted">To</span>
        <select className={field} value={draft.to[0] ?? ''} onChange={(e) => set({ to: e.target.value ? [e.target.value] : [] })} required>
          <option value="">Choose a recipient…</option>
          {PERSONAS.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.role}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm"><span className="w-16 text-muted">Subject</span>
        <input className={field} value={draft.subject} onChange={(e) => set({ subject: e.target.value })} maxLength={200} required />
      </label>
      <textarea className={cx(field, 'min-h-0 flex-1 resize-none leading-relaxed')} value={draft.body} onChange={(e) => set({ body: e.target.value })} maxLength={12000} required aria-label="Message body" placeholder="Write your message…" />
      <AttachmentPicker value={draft.attachments} onChange={(attachments) => set({ attachments })} />
      {openTasks.length > 0 && (
        <label className="flex items-center gap-2 rounded-lg bg-paper px-3 py-2 text-sm">
          <input type="checkbox" checked={!!draft.submitFor} onChange={(e) => set(e.target.checked ? { submitFor: openTasks[0].id, to: [openTasks[0].requester] } : { submitFor: undefined })} />
          <span>Submit as the deliverable for</span>
          <select className="rounded-md border border-line bg-white px-1.5 py-0.5 text-sm" disabled={!draft.submitFor} value={draft.submitFor ?? openTasks[0].id} onChange={(e) => set({ submitFor: e.target.value, to: [TASK[e.target.value].requester] })}>
            {openTasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </label>
      )}
      {err && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
      <div className="flex justify-end"><Btn variant="primary" type="submit" disabled={busy}>{busy ? 'Sending…' : draft.submitFor ? 'Send and submit' : 'Send'}</Btn></div>
    </form>
  );
}

export default function MailApp() {
  const run = useSim((s) => s.run)!;
  const user = useSim((s) => s.user)!;
  const all = useSim((s) => s.messages);
  const draft = useSim((s) => s.mailDraft);
  const selected = useSim((s) => s.mailThread);
  const call = useSim((s) => s.call);
  const mails = all.filter((m) => m.kind === 'mail');
  const threads = [...new Set(mails.map((m) => m.channel))].map((id) => {
    const items = mails.filter((m) => m.channel === id);
    return { id, items, last: items.at(-1)!, subject: items[0].subject ?? '(no subject)', unread: unreadIn(all, run.read, id) };
  }).sort((a, b) => b.last.seq - a.last.seq);
  const thread = threads.find((t) => t.id === selected) ?? null;
  const lastSeq = thread?.last.seq ?? 0;

  useEffect(() => { if (thread && lastSeq > (run.read[thread.id] ?? 0)) void call('read', { channel: thread.id }).catch(() => {}); }, [thread, lastSeq, call, run.read]);

  const reply = () => {
    if (!thread) return;
    const other = [...thread.items].reverse().find((m) => m.from !== 'me');
    const task = thread.items.find((m) => m.submitFor)?.submitFor;
    useSim.getState().compose({ to: [other?.from ?? thread.items[0].to?.[0] ?? ''], subject: thread.subject.startsWith('Re:') ? thread.subject : `Re: ${thread.subject}`, thread: thread.id, submitFor: task && ['active', 'revision'].includes(run.tasks[task]?.status ?? '') ? task : undefined });
  };

  return (
    <div className="flex h-full">
      <div className="flex w-72 shrink-0 flex-col border-r border-line bg-paper">
        <div className="p-2.5"><Btn variant="primary" className="w-full" onClick={() => useSim.getState().compose({})}><PenSquare size={14} /> Compose</Btn></div>
        <div className="scroll-thin min-h-0 flex-1 overflow-auto" role="list" aria-label="Mail threads">
          {!threads.length && <div className="p-4 text-xs text-muted">Your inbox is empty.</div>}
          {threads.map((t) => (
            <button role="listitem" key={t.id} onClick={() => useSim.setState({ mailThread: t.id, mailDraft: null })}
              className={cx('block w-full border-b border-line/70 px-3 py-2.5 text-left', t.id === selected && !draft ? 'bg-white' : 'hover:bg-white/60')}>
              <div className="flex items-center gap-2">
                {t.unread > 0 && <span className="h-2 w-2 shrink-0 rounded-full bg-basil-500" aria-label="Unread" />}
                <span className={cx('min-w-0 flex-1 truncate text-sm', t.unread > 0 ? 'font-bold' : 'font-medium')}>{nameOf(t.last.from === 'me' ? (t.last.to?.[0] ?? '') : t.last.from)}</span>
                <span className="shrink-0 text-[10px] text-muted">{fmtSim(t.last.simTs).split(' · ')[1]}</span>
              </div>
              <div className={cx('truncate text-xs', t.unread > 0 && 'font-semibold')}>{t.subject}</div>
              <div className="truncate text-xs text-muted">{t.last.from === 'me' ? 'You: ' : ''}{t.last.body.slice(0, 80)}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        {draft ? <Compose draft={draft} /> : !thread ? <Empty title="Select a message">Assignments, reviews and feedback from your manager arrive here.</Empty> : (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
              <h2 className="min-w-0 truncate text-base font-semibold">{thread.subject}</h2>
              <Btn small onClick={reply}><Reply size={12} /> Reply</Btn>
            </div>
            <div className="scroll-thin min-h-0 flex-1 space-y-4 overflow-auto p-5">
              {thread.items.map((m) => (
                <article key={m.id} className="rounded-xl border border-line p-4">
                  <header className="mb-2 flex items-center gap-2.5">
                    <Avatar id={m.from} me={user.name} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold">{nameOf(m.from, user.name)}</div>
                      <div className="text-xs text-muted">to {(m.to ?? []).map((t) => nameOf(t, 'you')).join(', ')} · {fmtSim(m.simTs)}</div>
                    </div>
                    {m.submitFor && <Pill tone="green">Submission · {TASK[m.submitFor]?.title}</Pill>}
                  </header>
                  <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">{m.body}</div>
                  <AttachmentChips items={m.attachments} />
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
