// DuckDB-WASM in the browser: loads the Parquet files once and runs the student's SQL locally.
import * as duckdb from '@duckdb/duckdb-wasm';
import { pinSqlClock } from '../shared/simtime';

export interface TableInfo { name: string; rows: number; columns: { name: string; type: string }[] }
export interface QueryResult { columns: string[]; rows: unknown[][]; rowCount: number; ms: number }

let ready: Promise<{ db: duckdb.AsyncDuckDB; tables: TableInfo[] }> | null = null;

async function init() {
  const manifest = (await (await fetch('/data/manifest.json')).json()) as { tables: TableInfo[] };
  const bundle = await duckdb.selectBundle(duckdb.getJsDelivrBundles());
  const workerUrl = URL.createObjectURL(new Blob([`importScripts("${bundle.mainWorker}");`], { type: 'text/javascript' }));
  const db = new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING), new Worker(workerUrl));
  await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
  URL.revokeObjectURL(workerUrl);
  await db.open({ query: { castBigIntToDouble: true, castDecimalToDouble: true } });
  const conn = await db.connect();
  await Promise.all(manifest.tables.map(async (t) => {
    const buf = new Uint8Array(await (await fetch(`/data/${t.name}.parquet`)).arrayBuffer());
    await db.registerFileBuffer(`${t.name}.parquet`, buf);
  }));
  for (const t of manifest.tables) await conn.query(`CREATE TABLE ${t.name} AS SELECT * FROM parquet_scan('${t.name}.parquet')`);
  await conn.close();
  return { db, tables: manifest.tables };
}
export function loadDuck() {
  ready ??= init().catch((e) => { ready = null; throw e; });
  return ready;
}
export const tables = async () => (await loadDuck()).tables;

const pad = (n: number) => String(n).padStart(2, '0');
const fmtDate = (ms: number, time: boolean) => {
  const d = new Date(ms);
  const day = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  return time ? `${day} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}` : day;
};
// Arrow type ids: 7 Decimal, 8 Date, 10 Timestamp
function convert(v: unknown, typeId: number, scale: number): unknown {
  if (v == null) return null;
  if (typeId === 8) return fmtDate(Number(v), false);
  if (typeId === 10) return fmtDate(v instanceof Date ? v.getTime() : Number(v), true);
  if (typeof v === 'bigint') return Number(v);
  if (typeId === 7 && typeof v === 'object') return Number(String(v)) / 10 ** scale;
  if (typeof v === 'number') return Math.round(v * 1e6) / 1e6;
  if (v instanceof Date) return fmtDate(v.getTime(), true);
  if (typeof v === 'object') return JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? Number(x) : x));
  return v;
}

export const MAX_RESULT_ROWS = 2000;
/** `clockMin` (the simulation clock) makes date functions such as current_date follow the simulation. */
export async function runQuery(sql: string, clockMin?: number): Promise<QueryResult> {
  if (clockMin != null) sql = pinSqlClock(sql, clockMin);
  const { db } = await loadDuck();
  const conn = await db.connect();
  const t0 = performance.now();
  try {
    const res = await conn.query(sql);
    const fields = res.schema.fields;
    const columns = fields.map((f) => f.name);
    const vectors = fields.map((_f, i) => res.getChildAt(i));
    const n = Math.min(res.numRows, MAX_RESULT_ROWS);
    const rows: unknown[][] = [];
    for (let r = 0; r < n; r++) rows.push(fields.map((f, i) => convert(vectors[i]?.get(r), f.type.typeId, (f.type as { scale?: number }).scale ?? 0)));
    return { columns, rows, rowCount: res.numRows, ms: Math.round(performance.now() - t0) };
  } finally { await conn.close(); }
}
