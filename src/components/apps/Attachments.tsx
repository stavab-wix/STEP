import { Paperclip, Presentation, Table2, X } from 'lucide-react';
import { useState } from 'react';
import { useSim } from '../../lib/client/store';
import type { Attachment, DeckSnapshot, QuerySnapshot } from '../../lib/shared/types';
import { Btn, DataTable } from '../ui';
import { SlideView } from './Slides';

export type Ref = { kind: 'query' | 'deck'; refId: string; name: string };

export function AttachmentPicker({ value, onChange }: { value: Ref[]; onChange: (v: Ref[]) => void }) {
  const queries = useSim((s) => s.queries);
  const decks = useSim((s) => s.decks);
  const [open, setOpen] = useState(false);
  const has = (id: string) => value.some((v) => v.refId === id);
  const add = (r: Ref) => { if (!has(r.refId) && value.length < 5) onChange([...value, r]); setOpen(false); };
  return (
    <div className="relative flex flex-wrap items-center gap-1.5">
      <Btn small type="button" onClick={() => setOpen(!open)} aria-expanded={open}><Paperclip size={12} /> Attach</Btn>
      {value.map((v) => (
        <span key={v.refId} className="inline-flex items-center gap-1 rounded-full bg-basil-50 px-2 py-0.5 text-xs text-basil-900">
          {v.kind === 'deck' ? <Presentation size={11} /> : <Table2 size={11} />}{v.name}
          <button type="button" aria-label={`Remove ${v.name}`} onClick={() => onChange(value.filter((x) => x.refId !== v.refId))}><X size={11} /></button>
        </span>
      ))}
      {open && (
        <div className="scroll-thin absolute bottom-full left-0 z-10 mb-1 max-h-64 w-72 overflow-auto rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-black/10">
          {!queries.length && !decks.length && <div className="p-3 text-xs text-muted">Nothing to attach yet. Save a query result in the SQL Workbench, or ask the AI assistant to build a deck.</div>}
          {decks.length > 0 && <div className="px-2 pt-1 text-[10px] font-semibold uppercase text-muted">Decks</div>}
          {decks.map((d) => <button type="button" key={d.id} disabled={has(d.id)} onClick={() => add({ kind: 'deck', refId: d.id, name: d.title })} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-paper disabled:opacity-40"><Presentation size={12} />{d.title}</button>)}
          {queries.length > 0 && <div className="px-2 pt-1 text-[10px] font-semibold uppercase text-muted">Saved query results</div>}
          {queries.map((q) => <button type="button" key={q.id} disabled={has(q.id)} onClick={() => add({ kind: 'query', refId: q.id, name: q.name })} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-paper disabled:opacity-40"><Table2 size={12} />{q.name}</button>)}
        </div>
      )}
    </div>
  );
}

export function AttachmentChips({ items }: { items?: Attachment[] }) {
  const [open, setOpen] = useState<Attachment | null>(null);
  if (!items?.length) return null;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {items.map((a) => (
        <button key={a.refId} onClick={() => setOpen(a)} className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2 py-1 text-xs text-ink hover:bg-paper">
          {a.kind === 'deck' ? <Presentation size={12} /> : <Table2 size={12} />}{a.name}
        </button>
      ))}
      {open && (
        <div className="fixed inset-0 z-[9800] flex items-center justify-center bg-black/50 p-6" onClick={() => setOpen(null)}>
          <div role="dialog" aria-label={open.name} className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white text-ink shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5 text-sm font-semibold">{open.name}<Btn small onClick={() => setOpen(null)}>Close</Btn></div>
            <div className="scroll-thin overflow-auto p-4">
              {open.kind === 'query' ? (() => {
                const s = open.snapshot as QuerySnapshot;
                return (<><pre className="mb-3 overflow-auto rounded-lg bg-paper p-3 text-xs">{s.sql}</pre><DataTable columns={s.columns} rows={s.rows} /><div className="mt-2 text-xs text-muted">{s.rowCount.toLocaleString('en-US')} rows</div></>);
              })() : (() => {
                const d = open.snapshot as DeckSnapshot;
                return <div className="space-y-4">{d.slides.map((sl, i) => <SlideView key={i} slide={sl} index={i} data={sl.chart ? d.charts?.[sl.chart.queryId] : undefined} />)}</div>;
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
