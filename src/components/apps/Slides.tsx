import { Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSim } from '../../lib/client/store';
import type { Deck, QuerySnapshot, Slide } from '../../lib/shared/types';
import { Btn, cx } from '../ui';
import { QuickChart } from './Chart';

export function SlideView({ slide, index, data }: { slide: Slide; index: number; data?: QuerySnapshot | { columns: string[]; rows: unknown[][] } }) {
  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl border border-line bg-white p-[4%] shadow-sm">
      <div className="flex h-full flex-col">
        <div className="text-[clamp(14px,2.2vw,24px)] font-bold leading-tight tracking-tight">{slide.title || <span className="text-muted/50">Slide title</span>}</div>
        <div className={cx('mt-[2%] grid min-h-0 flex-1 gap-[3%]', slide.chart && data ? 'grid-cols-2' : 'grid-cols-1')}>
          <div className="overflow-hidden text-[clamp(10px,1.25vw,15px)] leading-relaxed whitespace-pre-wrap">{slide.body}</div>
          {slide.chart && data && <div className="min-h-0"><QuickChart columns={data.columns} rows={data.rows} x={slide.chart.x} ys={[slide.chart.y]} type={slide.chart.type} height={180} /></div>}
        </div>
        <div className="text-right text-[10px] text-muted">{index + 1}</div>
      </div>
    </div>
  );
}

/** One deck from the Deck app. The assistant builds decks; here the student reads and touches up the text. */
export function DeckEditor({ deck, onDeleted }: { deck: Deck; onDeleted: () => void }) {
  const decks = useSim((s) => s.decks);
  const queries = useSim((s) => s.queries);
  const aiName = useSim((s) => s.run!.ai.name);
  const { call, compose, askAi } = useSim.getState();
  const [idx, setIdx] = useState(0);
  const [state, setState] = useState<'saved' | 'saving' | 'error'>('saved');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => { setIdx(0); }, [deck.id]);

  const persist = (d: Deck) => {
    setState('saving');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { call('deck.save', { id: d.id, title: d.title, slides: d.slides }).then(() => setState('saved'), () => setState('error')); }, 700);
  };
  const update = (patch: Partial<Deck>) => {
    const next = { ...deck, ...patch };
    useSim.setState({ decks: decks.map((d) => (d.id === deck.id ? next : d)) });
    persist(next);
  };
  const at = Math.min(idx, deck.slides.length - 1);
  const setSlide = (patch: Partial<Slide>) => update({ slides: deck.slides.map((s, i) => (i === at ? { ...s, ...patch } : s)) });
  async function removeDeck() {
    if (!window.confirm(`Delete "${deck.title}"?`)) return;
    await call('deck.delete', { id: deck.id });
    useSim.setState({ decks: decks.filter((d) => d.id !== deck.id) });
    onDeleted();
  }
  const slide = deck.slides[at];
  const q = slide?.chart ? queries.find((x) => x.id === slide.chart!.queryId) : undefined;
  const field = 'w-full rounded-lg border border-line px-2.5 py-1.5 text-sm outline-none focus:border-basil-500';

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <input aria-label="Deck title" className={cx(field, 'max-w-xs font-semibold')} value={deck.title} maxLength={120} onChange={(e) => update({ title: e.target.value })} />
        <span className={cx('text-xs', state === 'error' ? 'text-red-700' : 'text-muted')}>{state === 'saving' ? 'Saving…' : state === 'error' ? 'Not saved' : 'Saved'}</span>
        <div className="flex-1" />
        <Btn small onClick={() => askAi(`In the deck "${deck.title}", `)}><Sparkles size={12} /> Ask {aiName} to change it</Btn>
        <Btn small variant="primary" onClick={() => compose({ subject: deck.title, attachments: [{ kind: 'deck', refId: deck.id, name: deck.title }] })}>Email this deck</Btn>
        <Btn small variant="danger" onClick={() => void removeDeck()} aria-label="Delete deck"><Trash2 size={12} /></Btn>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="scroll-thin flex w-36 shrink-0 flex-col gap-2 overflow-auto border-r border-line bg-paper p-2.5">
          {deck.slides.map((s, i) => (
            <button key={i} onClick={() => setIdx(i)} aria-current={i === at} className={cx('rounded-lg border bg-white p-2 text-left', i === at ? 'border-basil-500 ring-2 ring-basil-100' : 'border-line')}>
              <div className="text-[10px] text-muted">{i + 1}</div>
              <div className="line-clamp-2 text-[11px] font-semibold leading-tight">{s.title || 'Untitled slide'}</div>
            </button>
          ))}
        </div>
        <div className="scroll-thin min-w-0 flex-1 overflow-auto p-5">
          {slide && (
            <div className="grid gap-5 min-[1500px]:grid-cols-[1fr_280px]">
              <div>
                <SlideView slide={slide} index={at} data={q} />
                {slide.notes && <p className="mt-2 text-xs leading-relaxed whitespace-pre-wrap text-muted"><b>Speaker notes.</b> {slide.notes}</p>}
              </div>
              <div className="space-y-3">
                <p className="text-[11px] leading-relaxed text-muted">You can touch up the wording here. For new slides, charts or a different story, ask {aiName}.</p>
                <label className="block text-xs font-semibold">Title<input className={cx(field, 'mt-1 font-normal')} value={slide.title} maxLength={200} onChange={(e) => setSlide({ title: e.target.value })} /></label>
                <label className="block text-xs font-semibold">Text<textarea className={cx(field, 'mt-1 h-32 resize-none font-normal')} value={slide.body} maxLength={3000} onChange={(e) => setSlide({ body: e.target.value })} /></label>
                {slide.chart && q && (
                  <div className="rounded-xl border border-line p-3">
                    <div className="text-xs font-semibold">Chart · <span className="font-normal text-muted">{q.name}</span></div>
                    <div className="mt-2 grid grid-cols-3 gap-1.5 text-xs">
                      <label>X<select className={field} value={slide.chart.x} onChange={(e) => setSlide({ chart: { ...slide.chart!, x: e.target.value } })}>{q.columns.map((c) => <option key={c}>{c}</option>)}</select></label>
                      <label>Y<select className={field} value={slide.chart.y} onChange={(e) => setSlide({ chart: { ...slide.chart!, y: e.target.value } })}>{q.columns.map((c) => <option key={c}>{c}</option>)}</select></label>
                      <label>Type<select className={field} value={slide.chart.type} onChange={(e) => setSlide({ chart: { ...slide.chart!, type: e.target.value as 'bar' | 'line' } })}><option value="bar">Bar</option><option value="line">Line</option></select></label>
                    </div>
                  </div>
                )}
                {deck.slides.length > 1 && <Btn small variant="danger" onClick={() => { update({ slides: deck.slides.filter((_s, i) => i !== at) }); setIdx(Math.max(0, at - 1)); }}>Delete this slide</Btn>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
