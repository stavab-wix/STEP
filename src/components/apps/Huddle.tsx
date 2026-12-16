import { Hash, Send } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { unreadIn, useSim } from '../../lib/client/store';
import { CHANNELS, PERSONA, PERSONAS } from '../../lib/content/company';
import { fmtSimDate, fmtSimTime } from '../../lib/shared/simtime';
import type { Message } from '../../lib/shared/types';
import { Avatar, Btn, cx, nameOf } from '../ui';
import { AttachmentChips, AttachmentPicker, type Ref } from './Attachments';

function Decision({ m }: { m: Message }) {
  const call = useSim((s) => s.call);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const d = m.decision!;
  const pick = async (optionId?: string) => {
    setBusy(true);
    try { await call('decide', { messageId: m.id, optionId, freeText: text || undefined }); } catch { /* shown by the next sync */ }
    setBusy(false);
  };
  if (d.answered) return <div className="mt-2 text-xs text-muted">You answered: {d.options.find((o) => o.id === d.answered)?.label ?? 'your own answer'}</div>;
  return (
    <div className="mt-2 rounded-xl border border-basil-200 bg-basil-50 p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-basil-700">Your call</div>
      <div className="mt-2 grid gap-1.5">
        {d.options.map((o) => <button key={o.id} disabled={busy} onClick={() => void pick(o.id)} className="rounded-lg border border-basil-200 bg-white px-3 py-1.5 text-left text-sm hover:border-basil-500 disabled:opacity-50">{o.label}</button>)}
      </div>
      {d.allowFreeText && (
        <div className="mt-2 flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Or write your own approach…" maxLength={1000} className="min-w-0 flex-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm" />
          <Btn small disabled={busy || !text.trim()} onClick={() => void pick(undefined)}>Send</Btn>
        </div>
      )}
    </div>
  );
}

function Item({ id, label, icon, current, unread }: { id: string; label: string; icon: React.ReactNode; current: boolean; unread: number }) {
  return (
    <button onClick={() => useSim.setState({ chatChannel: id })} aria-current={current}
      className={cx('flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm', current ? 'bg-basil-600 text-white' : 'text-white/80 hover:bg-white/10', unread > 0 && !current && 'font-semibold text-white')}>
      {icon}<span className="min-w-0 flex-1 truncate">{label}</span>
      {unread > 0 && !current && <span className="rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">{unread}</span>}
    </button>
  );
}

export default function Huddle() {
  const run = useSim((s) => s.run)!;
  const user = useSim((s) => s.user)!;
  const all = useSim((s) => s.messages);
  const channel = useSim((s) => s.chatChannel);
  const typing = useSim((s) => s.typing);
  const pendingChat = useSim((s) => s.pendingChat);
  const call = useSim((s) => s.call);
  const [text, setText] = useState('');
  const [atts, setAtts] = useState<Ref[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const msgs = all.filter((m) => m.kind === 'chat' && m.channel === channel);
  const last = msgs.at(-1)?.seq ?? 0;
  // The student's own message shows the moment it is sent, before the server and the colleague answer.
  const pending = pendingChat && pendingChat.channel === channel && !msgs.some((m) => m.from === 'me' && m.seq > pendingChat.afterSeq && m.body === pendingChat.body) ? pendingChat : null;
  const lastShown = msgs.at(-1);
  const dm = channel.startsWith('dm:') ? PERSONA[channel.slice(3)] : null;
  const chan = CHANNELS.find((c) => c.id === channel);

  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [last, channel, typing, pending]);
  useEffect(() => { if (last > (run.read[channel] ?? 0)) void call('read', { channel }).catch(() => {}); }, [last, channel, call, run.read]);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const body = text.trim();
    if (!body || typing) return;
    setText(''); setErr(null);
    const sent = atts; setAtts([]);
    useSim.setState({ typing: channel, pendingChat: { channel, body, attachments: sent, afterSeq: useSim.getState().messages.at(-1)?.seq ?? 0, simTs: run.sim.clockMin } });
    try { await call('chat.send', { channel, body, attachments: sent }); }
    catch (x) { setErr(x instanceof Error ? x.message : 'Could not send'); setText(body); setAtts(sent); }
    useSim.setState({ typing: null, pendingChat: null });
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } };
  const dmList = PERSONAS.filter((p) => p.active || all.some((m) => m.channel === `dm:${p.id}`));

  return (
    <div className="flex h-full">
      <nav aria-label="Conversations" className="scroll-thin w-52 shrink-0 overflow-auto bg-basil-900 p-2.5">
        <div className="px-2 pt-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/50">Channels</div>
        {CHANNELS.map((c) => <Item key={c.id} id={c.id} label={c.id.slice(1)} icon={<Hash size={14} />} current={c.id === channel} unread={unreadIn(all, run.read, c.id)} />)}
        <div className="px-2 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/50">Direct messages</div>
        {dmList.map((p) => <Item key={p.id} id={`dm:${p.id}`} label={p.name} icon={<Avatar id={p.id} size={18} />} current={channel === `dm:${p.id}`} unread={unreadIn(all, run.read, `dm:${p.id}`)} />)}
        <button onClick={() => useSim.getState().openApp('directory')} className="mt-2 w-full rounded-lg px-2 py-1.5 text-left text-xs text-white/60 hover:bg-white/10">+ Find someone in the Directory</button>
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-b border-line px-4 py-2.5">
          <div className="text-sm font-semibold">{dm ? dm.name : channel}</div>
          <div className="text-xs text-muted">{dm ? `${dm.role} · ${dm.team}` : chan?.topic}</div>
        </div>
        <div className="scroll-thin min-h-0 flex-1 overflow-auto px-4 py-3">
          {!msgs.length && !pending && <div className="py-10 text-center text-sm text-muted">{dm ? `This is the start of your conversation with ${dm.first}.` : 'Nothing here yet.'}</div>}
          {msgs.map((m, i) => {
            const prev = msgs[i - 1];
            const newDay = !prev || fmtSimDate(prev.simTs) !== fmtSimDate(m.simTs);
            const grouped = !newDay && prev?.from === m.from && m.simTs - prev.simTs < 5;
            return (
              <div key={m.id}>
                {newDay && <div className="my-3 flex items-center gap-3 text-[11px] font-medium text-muted"><span className="h-px flex-1 bg-line" />{fmtSimDate(m.simTs)}<span className="h-px flex-1 bg-line" /></div>}
                <div className={cx('flex gap-2.5', grouped ? 'mt-0.5' : 'mt-3')}>
                  <div className="w-8 shrink-0">{!grouped && <Avatar id={m.from} me={user.name} />}</div>
                  <div className="min-w-0 flex-1">
                    {!grouped && <div className="flex items-baseline gap-2"><span className="text-sm font-semibold">{nameOf(m.from, user.name)}</span><span className="text-[11px] text-muted">{fmtSimTime(m.simTs)}</span>{m.urgent && <span className="rounded bg-red-600 px-1.5 text-[10px] font-bold text-white">URGENT</span>}</div>}
                    <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">{m.body}</div>
                    <AttachmentChips items={m.attachments} />
                    {m.decision && <Decision m={m} />}
                  </div>
                </div>
              </div>
            );
          })}
          {pending && (() => {
            const grouped = lastShown?.from === 'me' && fmtSimDate(lastShown.simTs) === fmtSimDate(pending.simTs) && pending.simTs - lastShown.simTs < 5;
            return (
              <div className={cx('flex gap-2.5', grouped ? 'mt-0.5' : 'mt-3')}>
                <div className="w-8 shrink-0">{!grouped && <Avatar id="me" me={user.name} />}</div>
                <div className="min-w-0 flex-1">
                  {!grouped && <div className="flex items-baseline gap-2"><span className="text-sm font-semibold">{nameOf('me', user.name)}</span><span className="text-[11px] text-muted">{fmtSimTime(pending.simTs)}</span></div>}
                  <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">{pending.body}</div>
                  {pending.attachments.length > 0 && <div className="mt-1 flex flex-wrap gap-1.5">{pending.attachments.map((a) => <span key={a.refId} className="rounded-md border border-line bg-paper px-2 py-0.5 text-xs text-muted">{a.name}</span>)}</div>}
                </div>
              </div>
            );
          })()}
          {typing === channel && <div className="mt-3 ml-10 text-xs text-muted">{dm ? dm.first : 'Someone'} is typing<span className="dots"><span>.</span><span>.</span><span>.</span></span></div>}
          <div ref={end} />
        </div>
        <form onSubmit={send} className="border-t border-line p-3">
          {err && <div role="alert" className="mb-2 text-xs text-red-700">{err}</div>}
          <div className="rounded-xl border border-line focus-within:border-basil-500">
            <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} rows={2} maxLength={6000} aria-label="Message"
              placeholder={dm ? `Message ${dm.first}` : `Post in ${channel}`} className="block w-full resize-none rounded-xl px-3 py-2 text-sm outline-none" />
            <div className="flex items-center justify-between gap-2 px-2 pb-2">
              <AttachmentPicker value={atts} onChange={setAtts} />
              <Btn small variant="primary" type="submit" disabled={!text.trim() || !!typing}><Send size={12} /> Send</Btn>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
