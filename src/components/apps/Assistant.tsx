import { ArrowUp, Bell, BookOpen, Check, Copy, Database, FileSearch, FileText, ImagePlus, ListChecks, Mail, MessagesSquare, Presentation, RotateCcw, Settings2, Square, SquarePen, Table2, X } from 'lucide-react';
import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent, type KeyboardEvent } from 'react';
import { askAssistant, MAX_IMAGES, stopAssistant, toPicture, type Picture } from '../../lib/client/agent';
import { useSim, type AgentStepView, type AiMessage } from '../../lib/client/store';
import { Markdown } from '../Markdown';
import { Btn, cx } from '../ui';

const ICON: Record<string, typeof Database> = { run_sql: Database, list_assignments: ListChecks, read_wiki: BookOpen, read_conversations: MessagesSquare, read_saved_queries: FileSearch, read_decks: Presentation, save_deck: Presentation, draft_email: Mail, save_note: FileText, set_reminder: Bell, list_reminders: Bell, cancel_reminder: Bell };
export const ARTIFACT = {
  deck: { label: 'Slide deck', icon: Presentation }, query: { label: 'Table and chart', icon: Table2 }, note: { label: 'Note', icon: FileText },
  draft: { label: 'Email draft', icon: Mail }, reminder: { label: 'Reminder', icon: Bell },
} as const;

/** One thing the assistant did. */
function Step({ s }: { s: AgentStepView }) {
  const Icon = ICON[s.tool] ?? Check;
  return (
    <li className="flex items-start gap-2 py-1 text-xs leading-snug">
      <span className={cx('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded', s.ok ? 'text-basil-600' : 'text-red-600')}>{s.ok ? <Icon size={13} /> : <X size={13} />}</span>
      <span className="min-w-0 flex-1"><span className={cx(!s.ok && 'text-red-700')}>{s.label}</span>{s.detail && <span className="text-muted"> · {s.detail}</span>}</span>
      {s.sql && <button type="button" className="shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold text-basil-700 hover:bg-basil-100" onClick={() => { useSim.setState({ sqlDraft: s.sql }); useSim.getState().openApp('sql'); }}>Open SQL</button>}
    </li>
  );
}
function Steps({ steps, live }: { steps: AgentStepView[]; live?: boolean }) {
  const [open, setOpen] = useState(false);
  if (!steps.length) return null;
  const failed = steps.filter((s) => !s.ok).length;
  if (live) return <ul className="mb-2 rounded-xl border border-line bg-white px-2.5 py-1">{steps.map((s, i) => <Step key={i} s={s} />)}</ul>;
  return (
    <div className="mb-2">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-muted hover:bg-black/5 hover:text-ink">
        {open ? 'Hide' : 'Show'} {steps.length} step{steps.length === 1 ? '' : 's'}{failed > 0 && `, ${failed} failed`}
      </button>
      {open && <ul className="mt-1 rounded-xl border border-line bg-white px-2.5 py-1">{steps.map((s, i) => <Step key={i} s={s} />)}</ul>}
    </div>
  );
}

/** What the assistant made, as cards that open in the Deck. The latest version of each one. */
function ArtifactCards({ steps }: { steps: AgentStepView[] }) {
  const made = new Map<string, NonNullable<AgentStepView['artifact']>>();
  for (const s of steps) if (s.ok && s.artifact) made.set(`${s.artifact.kind}:${s.artifact.id}`, s.artifact);
  if (!made.size) return null;
  return (
    <div className="mb-2 grid gap-1.5">
      {[...made.values()].map((a) => {
        const { label, icon: Icon } = ARTIFACT[a.kind];
        return (
          <button key={`${a.kind}:${a.id}`} type="button" onClick={() => useSim.getState().openDeck(a)} className="flex w-full items-center gap-3 rounded-xl border border-line bg-white p-2.5 text-left transition-colors hover:border-basil-500">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-basil-50 text-basil-700"><Icon size={17} /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{a.title}</span><span className="block text-[11px] text-muted">{label} · Open in your Deck</span></span>
          </button>
        );
      })}
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label="Copy the answer" title="Copy" className="rounded p-1 text-muted hover:bg-black/5 hover:text-ink"
      onClick={() => void navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }, () => {})}>
      {done ? <Check size={13} /> : <Copy size={13} />}
    </button>
  );
}

export default function Assistant() {
  const ai = useSim((s) => s.run!.ai);
  const reminders = useSim((s) => s.run!.reminders);
  const firstName = useSim((s) => s.user!.name.trim().split(/\s+/)[0]);
  const chat = useSim((s) => s.aiChat);
  const work = useSim((s) => s.aiWork);
  const prefill = useSim((s) => s.aiPrefill);
  const call = useSim((s) => s.call);
  const [text, setText] = useState('');
  const [pics, setPics] = useState<Picture[]>([]);
  const [note, setNote] = useState('');
  const [drag, setDrag] = useState(false);
  const [settings, setSettings] = useState(false);
  const [name, setName] = useState(ai.name);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const busy = !!work;
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [chat.length, work?.steps.length, busy]);
  // Another app asked for something to be put in the message box ("Ask Sage to change this").
  useEffect(() => { if (prefill != null) { setText(prefill); useSim.setState({ aiPrefill: null }); box.current?.focus(); } }, [prefill]);
  const pct = Math.min(100, (ai.tokensUsed / ai.budget) * 100);
  const doing = ai.mode === 'do';
  const openReminders = (reminders ?? []).filter((r) => r.status !== 'done').length;

  async function addImages(files: Blob[]) {
    setNote('');
    const room = MAX_IMAGES - pics.length;
    if (files.length > room) setNote(`Up to ${MAX_IMAGES} images per message.`);
    const added: Picture[] = [];
    for (const f of files.slice(0, Math.max(0, room))) {
      try { added.push(await toPicture(f)); } catch (e) { setNote(e instanceof Error ? e.message : 'That image could not be read.'); }
    }
    if (added.length) setPics((p) => [...p, ...added].slice(0, MAX_IMAGES));
  }
  const imagesIn = (list: DataTransferItemList | undefined) => [...(list ?? [])].filter((i) => i.kind === 'file' && i.type.startsWith('image/')).map((i) => i.getAsFile()).filter((f): f is File => !!f);
  function onPaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    const files = imagesIn(e.clipboardData?.items);
    if (files.length) { e.preventDefault(); void addImages(files); }
  }
  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault(); setDrag(false);
    const files = [...(e.dataTransfer?.files ?? [])].filter((f) => f.type.startsWith('image/'));
    if (files.length) void addImages(files);
  }

  function ask(e?: FormEvent) {
    e?.preventDefault();
    const q = text.trim() || (pics.length ? 'What do you see in this image?' : '');
    if (!q || busy) return;
    setText(''); setPics([]); setNote('');
    void askAssistant(q, pics);
  }
  /** Ask the last question again, replacing the last answer. */
  function retry() {
    const i = chat.length - 2, q = chat[i];
    if (busy || !q || q.role !== 'user') return;
    useSim.setState({ aiChat: chat.slice(0, i) });
    void askAssistant(q.text, (q.images ?? []).map((url) => ({ url, mediaType: 'image/jpeg', data: url.slice(url.indexOf(',') + 1) })));
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(); } };
  const save = (patch: Record<string, unknown>) => void call('ai.settings', patch).catch(() => {});
  const examples = doing
    ? ['What is on my plate right now, and what would you start with?', 'Check whether the weekend signup drop is real.', 'Remind me in an hour to check if Dana replied.']
    : ['What is on my plate right now, and what would you start with?', 'How should I approach net revenue for Q3?', 'Remind me in an hour to check if Dana replied.'];
  const icon = 'rounded p-1.5 text-muted hover:bg-black/5 hover:text-ink disabled:opacity-40';

  return (
    <div className="relative flex h-full flex-col" onDragOver={(e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); setDrag(true); } }} onDragLeave={() => setDrag(false)} onDrop={onDrop}>
      <div className="border-b border-line px-4 py-2">
        <div className="flex items-center gap-1">
          <div className="min-w-0 flex-1 truncate text-sm font-semibold">{ai.name} <span className="font-normal text-muted">· {doing ? 'does the work with you' : 'explains and guides'}</span></div>
          <button aria-label={`Reminders: ${openReminders} open`} title="Reminders" onClick={() => useSim.getState().openDeck({ kind: 'reminder', id: '' })} className={cx(icon, 'relative')}>
            <Bell size={15} />{openReminders > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-3.5 rounded-full bg-basil-600 px-1 text-center text-[9px] font-bold leading-[14px] text-white">{openReminders}</span>}
          </button>
          <button aria-label="New chat" title="New chat" disabled={busy || !chat.length} onClick={() => useSim.setState({ aiChat: [] })} className={icon}><SquarePen size={15} /></button>
          <button aria-label="Assistant settings" title="Settings" aria-expanded={settings} onClick={() => setSettings(!settings)} className={icon}><Settings2 size={15} /></button>
        </div>
        <div className="mt-1 flex items-center gap-2" title="Everything the assistant reads and does costs tokens from your budget for this level">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-line"><div className={cx('h-full rounded-full', pct > 85 ? 'bg-red-500' : pct > 60 ? 'bg-amber-500' : 'bg-basil-500')} style={{ width: `${pct}%` }} /></div>
          <span className="text-[11px] text-muted">{ai.tokensUsed.toLocaleString('en-US')} / {ai.budget.toLocaleString('en-US')} tokens</span>
        </div>
      </div>
      {settings && (
        <div className="space-y-3 border-b border-line bg-paper p-4 text-sm">
          <label className="block text-xs font-semibold">Name
            <input className="mt-1 w-full rounded-lg border border-line px-2.5 py-1.5 text-sm font-normal" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} onBlur={() => name.trim() && name !== ai.name && save({ name })} />
          </label>
          <div><div className="text-xs font-semibold">Tone</div><div className="mt-1 flex gap-1">{(['friendly', 'concise', 'formal'] as const).map((t) => <Btn key={t} small variant={ai.tone === t ? 'primary' : 'soft'} onClick={() => save({ tone: t })} className="capitalize">{t}</Btn>)}</div></div>
          <div><div className="text-xs font-semibold">How should it help?</div>
            <div className="mt-1 grid gap-1.5">
              <button disabled={busy} onClick={() => save({ mode: 'explain' })} className={cx('rounded-lg border p-2 text-left text-xs disabled:opacity-60', !doing ? 'border-basil-500 bg-basil-50' : 'border-line bg-white')}><b>Explain.</b> Guides you and teaches the approach. It builds decks, notes and drafts from your own findings, and you do the analysis.</button>
              <button disabled={busy} onClick={() => save({ mode: 'do' })} className={cx('rounded-lg border p-2 text-left text-xs disabled:opacity-60', doing ? 'border-basil-500 bg-basil-50' : 'border-line bg-white')}><b>Do.</b> Also does the analysis: runs and saves queries and builds the deck from them. Faster, and you own checking and sending it.</button>
            </div>
          </div>
        </div>
      )}
      <div className="scroll-thin min-h-0 flex-1 space-y-3 overflow-auto p-4">
        {!chat.length && !busy && (
          <div className="flex min-h-full flex-col justify-center py-4">
            <h2 className="text-center text-2xl font-semibold tracking-tight">How can I help, {firstName}?</h2>
            <p className="mx-auto mt-2 max-w-sm text-center text-xs leading-relaxed text-muted">{ai.name} reads your assignments, Wiki, chats, mail and the data. It builds decks, charts, notes, email drafts and reminders into your Deck. It never sends or submits anything for you, and it does not know what your colleagues know.</p>
            <div className="mx-auto mt-4 flex max-w-sm flex-col gap-1.5">
              {examples.map((x) => <button key={x} type="button" onClick={() => { setText(x); box.current?.focus(); }} className="rounded-xl border border-line bg-white px-3 py-2 text-left text-xs text-ink hover:border-basil-500">{x}</button>)}
            </div>
          </div>
        )}
        {chat.map((m: AiMessage, i) => m.role === 'user'
          ? (
            <div key={i} className="ml-auto max-w-[92%] rounded-2xl bg-basil-600 px-3.5 py-2 text-sm leading-relaxed text-white">
              {(m.images?.length || m.imageCount) ? <div className="mb-1.5 flex flex-wrap gap-1.5">{m.images?.length ? m.images.map((u, k) => <img key={k} src={u} alt={`Attached image ${k + 1}`} className="h-20 max-w-full rounded-lg bg-white object-cover" />) : <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[11px]">{m.imageCount} image{m.imageCount === 1 ? '' : 's'} attached</span>}</div> : null}
              <div className="whitespace-pre-wrap break-words">{m.text}</div>
            </div>
          ) : (
            <div key={i} className="max-w-[96%] text-sm leading-relaxed">
              <Steps steps={m.steps ?? []} />
              <ArtifactCards steps={m.steps ?? []} />
              <Markdown text={m.text} />
              <div className="mt-1 flex items-center gap-0.5">
                <CopyButton text={m.text} />
                {i === chat.length - 1 && !busy && chat[i - 1]?.role === 'user' && <button type="button" aria-label="Try again" title="Try again" onClick={retry} className="rounded p-1 text-muted hover:bg-black/5 hover:text-ink"><RotateCcw size={13} /></button>}
              </div>
            </div>
          ))}
        {work && (
          <div className="max-w-[96%] text-sm" aria-live="polite">
            <Steps steps={work.steps} live />
            <ArtifactCards steps={work.steps} />
            <div className="flex items-center gap-2 text-xs text-muted">
              <span>{ai.name} is working<span className="dots"><span>.</span><span>.</span><span>.</span></span></span>
              <button type="button" onClick={stopAssistant} className="ml-auto flex items-center gap-1 rounded-md border border-line bg-white px-2 py-0.5 font-semibold text-ink hover:bg-paper"><Square size={9} fill="currentColor" /> Stop</button>
            </div>
          </div>
        )}
        <div ref={end} />
      </div>
      <form onSubmit={ask} className="p-3 pt-0">
        <div className="rounded-2xl border border-line bg-white shadow-sm focus-within:border-basil-500">
          {pics.length > 0 && (
            <div className="flex flex-wrap gap-2 px-3 pt-3">
              {pics.map((p, k) => (
                <div key={k} className="relative">
                  <img src={p.url} alt={`Image ${k + 1} to send`} className="h-16 w-16 rounded-lg border border-line object-cover" />
                  <button type="button" aria-label={`Remove image ${k + 1}`} onClick={() => setPics(pics.filter((_p, j) => j !== k))} className="absolute -top-1.5 -right-1.5 rounded-full bg-ink p-0.5 text-white"><X size={10} /></button>
                </div>
              ))}
            </div>
          )}
          <textarea ref={box} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} onPaste={onPaste} rows={2} maxLength={6000} aria-label={`Ask ${ai.name}`} placeholder={`Ask ${ai.name}, or paste a screenshot…`} className="block w-full resize-none rounded-2xl bg-transparent px-3.5 pt-3 text-sm outline-none" />
          <div className="flex items-center gap-1 px-2 pb-2">
            <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { void addImages([...(e.target.files ?? [])]); e.target.value = ''; }} />
            <button type="button" aria-label="Attach an image" title="Attach an image" disabled={pics.length >= MAX_IMAGES} onClick={() => file.current?.click()} className={icon}><ImagePlus size={16} /></button>
            <button type="button" disabled={busy} title="Switch between Explain and Do" onClick={() => save({ mode: doing ? 'explain' : 'do' })} className="rounded-md px-2 py-1 text-[11px] font-semibold text-muted hover:bg-black/5 hover:text-ink disabled:opacity-40">Mode: {doing ? 'Do' : 'Explain'}</button>
            {note && <span className="min-w-0 flex-1 truncate text-[11px] text-red-700" role="alert">{note}</span>}
            <button type="submit" disabled={busy || (!text.trim() && !pics.length)} aria-label="Send" className="ml-auto flex h-8 w-8 items-center justify-center rounded-full bg-basil-600 text-white hover:bg-basil-700 disabled:opacity-40"><ArrowUp size={16} /></button>
          </div>
        </div>
      </form>
      {drag && <div className="pointer-events-none absolute inset-2 flex items-center justify-center rounded-2xl border-2 border-dashed border-basil-500 bg-basil-50/90 text-sm font-semibold text-basil-800">Drop the image to attach it</div>}
    </div>
  );
}
