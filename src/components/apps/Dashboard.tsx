import { useEffect, useState } from 'react';
import { runQuery, type QueryResult } from '../../lib/client/duck';
import { useSim } from '../../lib/client/store';
import { Btn, cx } from '../ui';
import { QuickChart } from './Chart';

// The company dashboard is deliberately "naive": it shows what the BI tool shows, straight from the
// warehouse, with no clean-up. Whatever is wrong in the data is wrong here too.
const TODAY = "DATE '2026-10-05'";
const Q = {
  kpis: (c: string) => `
    WITH o AS (SELECT o.*, (gross_amount - discount_amount - refund_amount) * fx.rate_to_ils AS net_ils
               FROM orders o JOIN fx_rates fx ON fx.currency = o.currency AND fx.month = date_trunc('month', o.order_ts)::DATE
               WHERE o.status <> 'cancelled' ${c})
    SELECT
      (SELECT SUM(net_ils) FROM o WHERE order_ts >= ${TODAY} - INTERVAL 30 DAY) AS revenue_30d,
      (SELECT SUM(net_ils) FROM o WHERE order_ts >= ${TODAY} - INTERVAL 60 DAY AND order_ts < ${TODAY} - INTERVAL 30 DAY) AS revenue_prev,
      (SELECT COUNT(*) FROM o WHERE order_ts >= ${TODAY} - INTERVAL 30 DAY) AS orders_30d,
      (SELECT COUNT(*) FROM o WHERE order_ts >= ${TODAY} - INTERVAL 60 DAY AND order_ts < ${TODAY} - INTERVAL 30 DAY) AS orders_prev,
      (SELECT COUNT(*) FROM subscriptions s JOIN customers cu USING (customer_id) WHERE s.status = 'active' ${c.replace(/o\.country/g, 'cu.country')}) AS active_subs,
      (SELECT SUM(signup_completed) FROM app_events_daily WHERE date >= ${TODAY} - INTERVAL 7 DAY) AS signups_7d,
      (SELECT SUM(signup_completed) FROM app_events_daily WHERE date >= ${TODAY} - INTERVAL 14 DAY AND date < ${TODAY} - INTERVAL 7 DAY) AS signups_prev`,
  revenue: (c: string, months: number) => `
    SELECT strftime(date_trunc('month', o.order_ts), '%Y-%m') AS month, ROUND(SUM((gross_amount - discount_amount - refund_amount) * fx.rate_to_ils)) AS net_revenue_ils
    FROM orders o JOIN fx_rates fx ON fx.currency = o.currency AND fx.month = date_trunc('month', o.order_ts)::DATE
    WHERE o.status <> 'cancelled' AND o.order_ts >= ${TODAY} - INTERVAL ${months} MONTH AND o.order_ts < DATE '2026-10-01' ${c}
    GROUP BY 1 ORDER BY 1`,
  orders: (c: string, months: number) => `
    SELECT strftime(date_trunc('month', o.order_ts), '%Y-%m') AS month, COUNT(*) FILTER (WHERE country = 'IL') AS israel, COUNT(*) FILTER (WHERE country = 'UK') AS uk
    FROM orders o WHERE o.status <> 'cancelled' AND o.order_ts >= ${TODAY} - INTERVAL ${months} MONTH AND o.order_ts < DATE '2026-10-01' ${c}
    GROUP BY 1 ORDER BY 1`,
  signups: `SELECT strftime(date, '%m-%d') AS day, SUM(signup_completed) AS tracked_signups FROM app_events_daily WHERE date >= ${TODAY} - INTERVAL 28 DAY GROUP BY date ORDER BY date`,
  plans: (c: string) => `SELECT s.plan, COUNT(*) AS active_subscribers FROM subscriptions s JOIN customers cu USING (customer_id) WHERE s.status = 'active' ${c.replace(/o\.country/g, 'cu.country')} GROUP BY 1 ORDER BY 1`,
};

function Tile({ label, value, prev, note }: { label: string; value: number | null; prev?: number | null; note?: string }) {
  const delta = value != null && prev ? (value / prev - 1) * 100 : null;
  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className="mt-1 text-2xl font-bold tracking-tight">{value == null ? '…' : Math.round(value).toLocaleString('en-US')}</div>
      <div className="mt-0.5 text-xs">
        {delta != null && <span className={cx('font-semibold', delta < -10 ? 'text-red-700' : delta < 0 ? 'text-amber-700' : 'text-basil-700')}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}%</span>}
        <span className="text-muted"> {note}</span>
      </div>
    </div>
  );
}
function Card({ title, sub, res, x, ys, type }: { title: string; sub: string; res: QueryResult | null; x: string; ys: string[]; type: 'bar' | 'line' }) {
  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <div className="text-sm font-semibold">{title}</div>
      <div className="mb-2 text-xs text-muted">{sub}</div>
      {res ? <QuickChart columns={res.columns} rows={res.rows} x={x} ys={ys} type={type} height={200} /> : <div className="flex h-[200px] items-center justify-center text-xs text-muted">Loading…</div>}
    </div>
  );
}

export default function Dashboard() {
  const logEvent = useSim((s) => s.logEvent);
  const [country, setCountry] = useState<'all' | 'IL' | 'UK'>('all');
  const [months, setMonths] = useState(12);
  const [data, setData] = useState<Record<string, QueryResult | null>>({});
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const c = country === 'all' ? '' : `AND o.country = '${country}'`;
    setData({}); setErr(null);
    const jobs: [string, string][] = [['kpis', Q.kpis(c)], ['revenue', Q.revenue(c, months)], ['orders', Q.orders(c, months)], ['signups', Q.signups], ['plans', Q.plans(c)]];
    (async () => {
      for (const [k, q] of jobs) {
        try { const r = await runQuery(q); if (live) setData((d) => ({ ...d, [k]: r })); }
        catch (e) { if (live) setErr(e instanceof Error ? e.message : 'Query failed'); }
      }
    })();
    logEvent('dashboard_viewed', { country, months });
    return () => { live = false; };
  }, [country, months, logEvent]);

  const k = data.kpis?.rows[0] as (number | null)[] | undefined;
  return (
    <div className="scroll-thin h-full overflow-auto bg-paper p-5">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div><h2 className="text-lg font-semibold leading-tight">Basil company dashboard</h2><div className="text-xs text-muted">Data through Sunday, Oct 4, 2026 · amounts in ILS</div></div>
        <div className="flex-1" />
        <div className="flex gap-1">{(['all', 'IL', 'UK'] as const).map((c) => <Btn key={c} small variant={country === c ? 'primary' : 'soft'} onClick={() => setCountry(c)}>{c === 'all' ? 'All markets' : c === 'IL' ? 'Israel' : 'UK'}</Btn>)}</div>
        <div className="flex gap-1">{[12, 24, 36].map((m) => <Btn key={m} small variant={months === m ? 'primary' : 'soft'} onClick={() => setMonths(m)}>{m / 12}y</Btn>)}</div>
      </div>
      {err && <div role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">The dashboard could not load: {err}</div>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Net revenue · last 30 days" value={k?.[0] ?? null} prev={k?.[1]} note="vs previous 30 days" />
        <Tile label="Orders · last 30 days" value={k?.[2] ?? null} prev={k?.[3]} note="vs previous 30 days" />
        <Tile label="Active subscribers" value={k?.[4] ?? null} note="right now" />
        <Tile label="Signups (tracked) · last 7 days" value={k?.[5] ?? null} prev={k?.[6]} note="vs previous 7 days · all markets" />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Card title="Net revenue by month" sub="ILS, after discounts and refunds" res={data.revenue ?? null} x="month" ys={['net_revenue_ils']} type="line" />
        <Card title="Signups (tracked) by day" sub="Completed signups from app and web tracking, last 28 days, all markets" res={data.signups ?? null} x="day" ys={['tracked_signups']} type="bar" />
        <Card title="Orders by month and market" sub="Israel and UK" res={data.orders ?? null} x="month" ys={['israel', 'uk']} type="bar" />
        <Card title="Active subscribers by plan" sub="Current" res={data.plans ?? null} x="plan" ys={['active_subscribers']} type="bar" />
      </div>
    </div>
  );
}
