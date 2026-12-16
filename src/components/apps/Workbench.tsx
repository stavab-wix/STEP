import { sql } from '@codemirror/lang-sql';
import { keymap } from '@codemirror/view';
import CodeMirror from '@uiw/react-codemirror';
import { ChevronDown, ChevronRight, Download, Play, Save, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { loadDuck, MAX_RESULT_ROWS, runQuery, type QueryResult, type TableInfo } from '../../lib/client/duck';
import { useSim } from '../../lib/client/store';
import type { SavedQuery } from '../../lib/shared/types';
import { Btn, cx, DataTable } from '../ui';
import { QuickChart } from './Chart';

const STARTER = `-- DuckDB SQL. Run with the button or Cmd/Ctrl + Enter.\nSELECT *\nFROM orders\nLIMIT 20;`;

export default function Workbench() {
  const queries = useSim((s) => s.queries);
  const draft = useSim((s) => s.sqlDraft);
  const { call, logEvent } = useSim.getState();
  const [schema, setSchema] = useState<TableInfo[] | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>('orders');
  const [code, setCode] = useState(() => localStorage.getItem('step.sql') ?? STARTER);
  const [res, setRes] = useState<QueryResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState<'table' | 'chart'>('table');
  const [chart, setChart] = useState<{ x: string; y: string; type: 'bar' | 'line' }>({ x: '', y: '', type: 'bar' });
  const [saveName, setSaveName] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const codeRef = useRef(code);
  codeRef.current = code;

  useEffect(() => { loadDuck().then((d) => setSchema(d.tables)).catch((e) => setLoadErr(e instanceof Error ? e.message : 'Could not load the warehouse')); }, []);
  useEffect(() => { localStorage.setItem('step.sql', code); }, [code]);
  useEffect(() => { if (draft != null) { setCode(draft); useSim.setState({ sqlDraft: null }); } }, [draft]);

  const run = useRef(async () => {});
  run.current = async () => {
    const text = codeRef.current.trim();
    if (!text || running) return;
    setRunning(true); setErr(null); setNote(null);
    try {
      const r = await runQuery(text, useSim.getState().run?.sim.clockMin);
      setRes(r); setTab('table');
      const num = r.columns.find((_c, i) => typeof r.rows[0]?.[i] === 'number' && i > 0) ?? r.columns[1] ?? '';
      setChart((c) => ({ ...c, x: r.columns[0] ?? '', y: num }));
      logEvent('query_run', { sql: text, rowCount: r.rowCount, ms: r.ms, columns: r.columns.join(',').slice(0, 300) });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setErr(msg); setRes(null);
      logEvent('query_run', { sql: text, error: msg.slice(0, 300) });
    }
    setRunning(false);
  };
  const extensions = useMemo(() => [sql(), keymap.of([{ key: 'Mod-Enter', run: () => { void run.current(); return true; } }])], []);

  async function save() {
    if (!res || !saveName?.trim()) return;
    try {
      const out = await call<{ query: SavedQuery }>('query.save', { name: saveName.trim(), sql: code, columns: res.columns, rows: res.rows.slice(0, 200), rowCount: res.rowCount });
      useSim.setState({ queries: [...useSim.getState().queries, out.query] });
      setNote(`Saved as "${out.query.name}". You can attach it to a message or use it in a slide.`); setSaveName(null);
    } catch (e) { setNote(e instanceof Error ? e.message : 'Could not save'); }
  }
  async function remove(id: string) {
    await call('query.delete', { id });
    useSim.setState({ queries: useSim.getState().queries.filter((q) => q.id !== id) });
  }
  function exportCsv() {
    if (!res) return;
    const esc = (v: unknown) => (v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
    const csv = [res.columns.map(esc).join(','), ...res.rows.map((r) => r.map(esc).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'query-result.csv'; a.click();
    URL.revokeObjectURL(a.href);
    logEvent('csv_exported', { rowCount: res.rowCount, columns: res.columns.join(',').slice(0, 300) });
  }

  return (
    <div className="flex h-full text-sm">
      <aside className="scroll-thin w-56 shrink-0 overflow-auto border-r border-line bg-paper p-2.5">
        <div className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">Warehouse</div>
        {loadErr && <div className="rounded-lg bg-red-50 p-2 text-xs text-red-700">Could not load the warehouse: {loadErr}</div>}
        {!schema && !loadErr && <div className="p-2 text-xs text-muted">Loading tables…</div>}
        {schema?.map((t) => (
          <div key={t.name}>
            <button onClick={() => setOpen(open === t.name ? null : t.name)} aria-expanded={open === t.name} className="flex w-full items-center gap-1 rounded-md px-1 py-1 text-left hover:bg-black/5">
              {open === t.name ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              <span className="min-w-0 flex-1 truncate font-mono text-xs font-semibold">{t.name}</span>
              <span className="text-[10px] text-muted">{t.rows.toLocaleString('en-US')}</span>
            </button>
            {open === t.name && <ul className="mb-1 ml-4">{t.columns.map((c) => <li key={c.name} className="flex justify-between gap-2 py-0.5 font-mono text-[11px]"><span className="truncate">{c.name}</span><span className="shrink-0 text-muted">{c.type.toLowerCase()}</span></li>)}</ul>}
          </div>
        ))}
        <div className="mt-4 px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">Saved results</div>
        {!queries.length && <div className="px-1 text-xs text-muted">Run a query and save its result to attach it to emails and slides.</div>}
        {queries.map((q) => (
          <div key={q.id} className="group flex items-center gap-1 rounded-md px-1 py-1 hover:bg-black/5">
            <button className="min-w-0 flex-1 truncate text-left text-xs" title="Load this query into the editor" onClick={() => setCode(q.sql)}>{q.name}</button>
            <button aria-label={`Delete ${q.name}`} onClick={() => void remove(q.id)} className="text-muted opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-red-700"><Trash2 size={12} /></button>
          </div>
        ))}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="h-[38%] min-h-32 overflow-auto border-b border-line">
          <CodeMirror value={code} onChange={setCode} extensions={extensions} height="100%" style={{ height: '100%', fontSize: 13 }} basicSetup={{ foldGutter: false, highlightActiveLine: false }} aria-label="SQL editor" />
        </div>
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-paper px-3 py-1.5">
          <Btn small variant="primary" onClick={() => void run.current()} disabled={running || !schema}><Play size={12} /> {running ? 'Running…' : 'Run'}</Btn>
          {res && <span className="text-xs text-muted">{res.rowCount.toLocaleString('en-US')} rows · {res.ms} ms{res.rowCount > MAX_RESULT_ROWS ? ` · showing the first ${MAX_RESULT_ROWS.toLocaleString('en-US')}` : ''}</span>}
          <div className="flex-1" />
          {res && (<>
            <div className="flex rounded-lg border border-line bg-white p-0.5 text-xs">
              {(['table', 'chart'] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={cx('rounded-md px-2 py-0.5 capitalize', tab === t && 'bg-basil-100 font-semibold text-basil-900')}>{t}</button>)}
            </div>
            <Btn small onClick={() => setSaveName(saveName == null ? '' : null)}><Save size={12} /> Save result</Btn>
            <Btn small onClick={exportCsv}><Download size={12} /> CSV</Btn>
          </>)}
        </div>
        {saveName != null && (
          <form className="flex items-center gap-2 border-b border-line px-3 py-2" onSubmit={(e) => { e.preventDefault(); void save(); }}>
            <input autoFocus value={saveName} onChange={(e) => setSaveName(e.target.value)} maxLength={80} placeholder="Name this result, e.g. Q3 revenue by month" className="min-w-0 flex-1 rounded-lg border border-line px-2.5 py-1 text-sm" />
            <Btn small variant="primary" type="submit" disabled={!saveName.trim()}>Save</Btn>
          </form>
        )}
        {note && <div className="border-b border-line bg-basil-50 px-3 py-1.5 text-xs text-basil-900">{note}</div>}
        <div className="scroll-thin min-h-0 flex-1 overflow-auto">
          {err && <pre role="alert" className="m-3 rounded-lg bg-red-50 p-3 text-xs whitespace-pre-wrap text-red-800">{err}</pre>}
          {!res && !err && <div className="p-6 text-sm text-muted">Results appear here. The tables are described in the Wiki under “Data dictionary”.</div>}
          {res && tab === 'table' && <DataTable columns={res.columns} rows={res.rows} max={500} />}
          {res && tab === 'chart' && (
            <div className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                <label>X <select className="rounded border border-line px-1 py-0.5" value={chart.x} onChange={(e) => setChart({ ...chart, x: e.target.value })}>{res.columns.map((c) => <option key={c}>{c}</option>)}</select></label>
                <label>Y <select className="rounded border border-line px-1 py-0.5" value={chart.y} onChange={(e) => setChart({ ...chart, y: e.target.value })}>{res.columns.map((c) => <option key={c}>{c}</option>)}</select></label>
                <label>Type <select className="rounded border border-line px-1 py-0.5" value={chart.type} onChange={(e) => setChart({ ...chart, type: e.target.value as 'bar' | 'line' })}><option value="bar">Bar</option><option value="line">Line</option></select></label>
              </div>
              <QuickChart columns={res.columns} rows={res.rows} x={chart.x} ys={[chart.y]} type={chart.type} height={300} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
