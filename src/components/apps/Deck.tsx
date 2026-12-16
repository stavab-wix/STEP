// The Deck: everything the AI assistant made for the student. Slide decks, saved tables and charts,
// notes, email drafts and reminders. Nothing is created by hand here: the student asks the assistant.
import { Bell, Check, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { PERSONA } from '../../lib/content/company';
import { TASK } from '../../lib/content/tasks';
import { useSim, type DeckItem } from '../../lib/client/store';
import { fmtSim } from '../../lib/shared/simtime';
import type { Artifact, Reminder, SavedQuery } from '../../lib/shared/types';
import { Markdown } from '../Markdown';
import { Btn, cx, DataTable, Pill } from '../ui';
import { ARTIFACT } from './Assistant';
import { QuickChart } from './Chart';
import { DeckEditor } from './Slides';

function Head({ title, meta, children }: { title: string; meta: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
      <div className="min-w-0 flex-1"><h2 className="truncate text-base font-semibold">{title}</h2><div className="text-xs text-muted">{meta}</div></div>
      {children}
    </div>
  );
}

function QueryView({ q, onDeleted }: { q: SavedQuery; onDeleted: () => void }) {
  const { call, compose, askAi, openApp } = useSim.getState();
  const aiName = useSim((s) => s.run!.ai.name);
  const numeric = q.columns.filter((_c, i) => q.rows.length > 0 && q.rows.every((r) => r[i] == null || typeof r[i] === 'number'));
  const x = q.columns.find((c) => !numeric.includes(c)) ?? q.columns[0], y = numeric.find((c) => c !== x);
  async function remove() {
    if (!window.confirm(`Delete "${q.name}"? Charts that use it will lose their data.`)) return;
    await call('query.delete', { id: q.id });
    useSim.setState({ queries: useSim.getState().queries.filter((k) => k.id !== q.id) });
    onDeleted();
  }
  return (
    <div className="flex h-full min-w-0 flex-col">
      <Head title={q.name} meta={`Table and chart · ${q.rowCount.toLocaleString('en-US')} row${q.rowCount === 1 ? '' : 's'} · ${fmtSim(q.createdSim)}`}>
        <Btn small onClick={() => askAi(`About the saved table "${q.name}": `)}><Sparkles size={12} /> Ask {aiName}</Btn>
        <Btn small onClick={() => { useSim.setState({ sqlDraft: q.sql }); openApp('sql'); }}>Open the SQL</Btn>
        <Btn small variant="primary" onClick={() => compose({ subject: q.name, attachments: [{ kind: 'query', refId: q.id, name: q.name }] })}>Email this table</Btn>
        <Btn small variant="danger" onClick={() => void remove()} aria-label="Delete table"><Trash2 size={12} /></Btn>
      </Head>
      <div className="scroll-thin min-h-0 flex-1 space-y-4 overflow-auto p-5">
        {y && q.rows.length > 1 && q.rows.length <= 60 && <div className="rounded-xl border border-line p-3"><QuickChart columns={q.columns} rows={q.rows} x={x} ys={[y]} type="bar" height={220} /></div>}
        <div className="overflow-auto rounded-xl border border-line"><DataTable columns={q.columns} rows={q.rows} max={100} /></div>
      </div>
    </div>
  );
}

function NoteView({ a, onDeleted }: { a: Artifact; onDeleted: () => void }) {
  const { call, askAi } = useSim.getState();
  const aiName = useSim((s) => s.run!.ai.name);
  const [copied, setCopied] = useState(false);
  async function remove() {
    if (!window.confirm(`Delete "${a.title}"?`)) return;
    await call('artifact.delete', { id: a.id });
    useSim.setState({ artifacts: useSim.getState().artifacts.filter((k) => k.id !== a.id) });
    onDeleted();
  }
  const draft = a.kind === 'draft' ? a.draft : undefined;
  function openInMail() {
    const s = useSim.getState();
    const attachments = (draft?.attachments ?? []).filter((r) => (r.kind === 'deck' ? s.decks : s.queries).some((k) => k.id === r.refId));
    s.compose({ to: draft?.to ?? [], subject: a.title, body: a.body, submitFor: draft?.submitFor, attachments });
  }
  return (
    <div className="flex h-full min-w-0 flex-col">
      <Head title={a.title} meta={`${ARTIFACT[a.kind].label} · ${fmtSim(a.updatedSim)}${draft ? ' · not sent' : ''}`}>
        <Btn small onClick={() => askAi(`About the ${draft ? 'email draft' : 'note'} "${a.title}": `)}><Sparkles size={12} /> Ask {aiName}</Btn>
        {draft
          ? <Btn small variant="primary" onClick={openInMail}>Open in Mail</Btn>
          : <Btn small onClick={() => void navigator.clipboard?.writeText(a.body).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }, () => {})}>{copied ? 'Copied' : 'Copy'}</Btn>}
        <Btn small variant="danger" onClick={() => void remove()} aria-label="Delete"><Trash2 size={12} /></Btn>
      </Head>
      <div className="scroll-thin min-h-0 flex-1 overflow-auto p-5">
        {draft && (
          <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl bg-paper p-3 text-xs">
            <dt className="text-muted">To</dt><dd>{draft.to.map((t) => PERSONA[t]?.name ?? t).join(', ')}</dd>
            <dt className="text-muted">Subject</dt><dd>{a.title}</dd>
            {draft.attachments.length > 0 && <><dt className="text-muted">Attached</dt><dd>{draft.attachments.map((r) => r.name).join(', ')}</dd></>}
            {draft.submitFor && <><dt className="text-muted">Hands in</dt><dd>{TASK[draft.submitFor]?.title ?? draft.submitFor}</dd></>}
          </dl>
        )}
        <div className="max-w-2xl text-sm leading-relaxed">{draft ? <div className="whitespace-pre-wrap break-words">{a.body}</div> : <Markdown text={a.body} />}</div>
        {draft && <p className="mt-4 text-xs text-muted">This draft has not been sent. Open it in Mail to check it, edit it and send it yourself.</p>}
      </div>
    </div>
  );
}

function Reminders({ list, focus }: { list: Reminder[]; focus?: string }) {
  const { call, askAi } = useSim.getState();
  const aiName = useSim((s) => s.run!.ai.name);
  const rank = { due: 0, pending: 1, done: 2 } as const;
  const sorted = [...list].sort((a, b) => rank[a.status] - rank[b.status] || a.dueSim - b.dueSim);
  return (
    <div className="flex h-full min-w-0 flex-col">
      <Head title="Reminders" meta="They follow your workspace clock and pop up when their time comes.">
        <Btn small variant="primary" onClick={() => askAi('Remind me ')}><Sparkles size={12} /> Ask {aiName} for a reminder</Btn>
      </Head>
      <div className="scroll-thin min-h-0 flex-1 space-y-2 overflow-auto p-5">
        {!sorted.length && <p className="text-sm text-muted">No reminders yet. Ask {aiName}, for example: "Remind me tomorrow at 10:00 to follow up with Dana."</p>}
        {sorted.map((r) => (
          <div key={r.id} className={cx('flex items-start gap-3 rounded-xl border p-3', r.status === 'due' ? 'border-amber-400 bg-amber-50' : 'border-line bg-white', r.id === focus && 'ring-2 ring-basil-200', r.status === 'done' && 'opacity-60')}>
            <Bell size={15} className={cx('mt-0.5 shrink-0', r.status === 'due' ? 'text-amber-600' : 'text-muted')} />
            <div className="min-w-0 flex-1">
              <div className={cx('text-sm break-words', r.status === 'done' && 'line-through')}>{r.text}</div>
              <div className="mt-1 flex items-center gap-2 text-xs text-muted"><span>{fmtSim(r.dueSim)}</span><Pill tone={r.status === 'due' ? 'amber' : r.status === 'done' ? 'green' : 'gray'}>{r.status === 'due' ? 'Due now' : r.status === 'done' ? 'Done' : 'Waiting'}</Pill></div>
            </div>
            {r.status !== 'done' && <Btn small onClick={() => void call('reminder.update', { id: r.id, action: 'done' }).catch(() => {})}><Check size={12} /> Done</Btn>}
            <Btn small variant="danger" aria-label="Delete reminder" onClick={() => void call('reminder.update', { id: r.id, action: 'delete' }).catch(() => {})}><Trash2 size={12} /></Btn>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DeckApp() {
  const decks = useSim((s) => s.decks);
  const allQueries = useSim((s) => s.queries);
  const artifacts = useSim((s) => s.artifacts);
  const run = useSim((s) => s.run)!;
  const wanted = useSim((s) => s.deckOpen);
  const { askAi } = useSim.getState();
  const [sel, setSel] = useState<DeckItem | null>(null);
  useEffect(() => { if (wanted) { setSel(wanted); useSim.setState({ deckOpen: null }); } }, [wanted]);

  const reminders = run.reminders ?? [];
  const queries = allQueries.filter((q) => q.by === 'assistant');
  const newest = <T,>(list: T[], at: (x: T) => number) => [...list].sort((a, b) => at(b) - at(a));
  const groups: { kind: DeckItem['kind']; title: string; items: { id: string; title: string; meta: string }[] }[] = [
    { kind: 'deck', title: 'Slide decks', items: newest(decks, (d) => d.updatedSim).map((d) => ({ id: d.id, title: d.title, meta: `${d.slides.length} slide${d.slides.length === 1 ? '' : 's'}` })) },
    { kind: 'query', title: 'Tables and charts', items: newest(queries, (q) => q.createdSim).map((q) => ({ id: q.id, title: q.name, meta: `${q.rowCount.toLocaleString('en-US')} rows` })) },
    { kind: 'note', title: 'Notes', items: newest(artifacts.filter((a) => a.kind === 'note'), (a) => a.updatedSim).map((a) => ({ id: a.id, title: a.title, meta: fmtSim(a.updatedSim) })) },
    { kind: 'draft', title: 'Email drafts', items: newest(artifacts.filter((a) => a.kind === 'draft'), (a) => a.updatedSim).map((a) => ({ id: a.id, title: a.title, meta: `To ${(a.draft?.to ?? []).map((t) => PERSONA[t]?.first ?? t).join(', ')}` })) },
  ];
  const total = groups.reduce((n, g) => n + g.items.length, 0) + reminders.length;
  const first = groups.find((g) => g.items.length);
  const cur: DeckItem | null = sel ?? (first ? { kind: first.kind, id: first.items[0].id } : reminders.length ? { kind: 'reminder', id: '' } : null);
  const back = () => setSel(null);

  if (!total && cur?.kind !== 'reminder') return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-basil-50 text-basil-700"><Sparkles size={22} /></span>
      <h2 className="text-lg font-semibold">Your Deck is empty</h2>
      <p className="max-w-sm text-sm leading-relaxed text-muted">Everything {run.ai.name} makes for you is kept here: slide decks, tables and charts, notes, email drafts and reminders. You do not build them by hand. Ask for what you need.</p>
      <Btn variant="primary" onClick={() => askAi('')}><Sparkles size={14} /> Ask {run.ai.name}</Btn>
    </div>
  );

  let view: ReactNode = null;
  if (cur?.kind === 'deck') { const d = decks.find((x) => x.id === cur.id); view = d ? <DeckEditor deck={d} onDeleted={back} /> : null; }
  else if (cur?.kind === 'query') { const q = allQueries.find((x) => x.id === cur.id); view = q ? <QueryView q={q} onDeleted={back} /> : null; }
  else if (cur?.kind === 'note' || cur?.kind === 'draft') { const a = artifacts.find((x) => x.id === cur.id); view = a ? <NoteView a={a} onDeleted={back} /> : null; }
  else if (cur?.kind === 'reminder') view = <Reminders list={reminders} focus={cur.id} />;
  const dueCount = reminders.filter((r) => r.status === 'due').length, openCount = reminders.filter((r) => r.status !== 'done').length;

  return (
    <div className="flex h-full">
      <aside className="scroll-thin flex w-56 shrink-0 flex-col gap-3 overflow-auto border-r border-line bg-paper p-3">
        {groups.filter((g) => g.items.length).map((g) => {
          const Icon = ARTIFACT[g.kind].icon;
          return (
            <div key={g.kind}>
              <div className="mb-1 px-1 text-[10px] font-semibold tracking-wider text-muted uppercase">{g.title}</div>
              {g.items.map((it) => {
                const on = cur?.kind === g.kind && cur.id === it.id;
                return (
                  <button key={it.id} onClick={() => setSel({ kind: g.kind, id: it.id })} aria-current={on} className={cx('mb-1 flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left', on ? 'bg-white shadow-sm ring-1 ring-basil-500' : 'hover:bg-white')}>
                    <Icon size={14} className="mt-0.5 shrink-0 text-basil-700" />
                    <span className="min-w-0"><span className="block truncate text-xs font-semibold">{it.title}</span><span className="block truncate text-[11px] text-muted">{it.meta}</span></span>
                  </button>
                );
              })}
            </div>
          );
        })}
        <div>
          <div className="mb-1 px-1 text-[10px] font-semibold tracking-wider text-muted uppercase">Reminders</div>
          <button onClick={() => setSel({ kind: 'reminder', id: '' })} aria-current={cur?.kind === 'reminder'} className={cx('flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left', cur?.kind === 'reminder' ? 'bg-white shadow-sm ring-1 ring-basil-500' : 'hover:bg-white')}>
            <Bell size={14} className="shrink-0 text-basil-700" />
            <span className="flex-1 text-xs font-semibold">{openCount ? `${openCount} open` : 'None set'}</span>
            {dueCount > 0 && <Pill tone="amber">{dueCount} due</Pill>}
          </button>
        </div>
        <div className="flex-1" />
        <Btn small variant="primary" onClick={() => askAi('')}><Sparkles size={12} /> Ask {run.ai.name} to make something</Btn>
      </aside>
      <div className="min-w-0 flex-1">{view ?? <div className="flex h-full items-center justify-center p-8 text-sm text-muted">Pick something on the left.</div>}</div>
    </div>
  );
}
