import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const compact = (v: number) => (Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : Math.abs(v) >= 1e3 ? `${(v / 1e3).toFixed(Math.abs(v) >= 1e4 ? 0 : 1)}K` : String(Math.round(v * 100) / 100));
export const SERIES = ['#237548', '#2b6cb0', '#b7791f', '#9b2c6f', '#4a5568'];

export function QuickChart({ columns, rows, x, ys, type, height = 240 }: { columns: string[]; rows: unknown[][]; x: string; ys: string[]; type: 'bar' | 'line'; height?: number }) {
  const xi = columns.indexOf(x);
  const yi = ys.map((y) => columns.indexOf(y)).filter((i) => i >= 0);
  if (xi < 0 || !yi.length) return <div className="flex items-center justify-center text-xs text-muted" style={{ height }}>Choose the columns to plot.</div>;
  const data = rows.slice(0, 400).map((r) => ({ x: String(r[xi] ?? ''), ...Object.fromEntries(yi.map((i) => [columns[i], typeof r[i] === 'number' ? r[i] : Number(r[i]) || 0])) }));
  const common = { data, margin: { top: 8, right: 12, bottom: 0, left: 0 } };
  const axes = (<>
    <CartesianGrid stroke="#e3e8e4" vertical={false} />
    <XAxis dataKey="x" tick={{ fontSize: 10, fill: '#66736b' }} tickLine={false} axisLine={{ stroke: '#cfd6d1' }} minTickGap={24} />
    <YAxis tick={{ fontSize: 10, fill: '#66736b' }} tickLine={false} axisLine={false} tickFormatter={compact} width={44} />
    <Tooltip formatter={(v) => (typeof v === 'number' ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(v))} contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e3e8e4' }} />
  </>);
  return (
    <ResponsiveContainer width="100%" height={height}>
      {type === 'line'
        ? <LineChart {...common}>{axes}{yi.map((i, k) => <Line key={columns[i]} dataKey={columns[i]} stroke={SERIES[k % SERIES.length]} strokeWidth={2} dot={data.length < 40} isAnimationActive={false} />)}</LineChart>
        : <BarChart {...common}>{axes}{yi.map((i, k) => <Bar key={columns[i]} dataKey={columns[i]} fill={SERIES[k % SERIES.length]} radius={[3, 3, 0, 0]} isAnimationActive={false} />)}</BarChart>}
    </ResponsiveContainer>
  );
}
