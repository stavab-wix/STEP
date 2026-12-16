import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { PERSONA } from '../lib/content/company';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function Avatar({ id, size = 32, me }: { id: string; size?: number; me?: string }) {
  const p = PERSONA[id];
  const label = id === 'me' ? (me ?? 'Me') : (p?.name ?? id);
  const initials = label.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white select-none" aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.38, background: id === 'me' ? '#3a4a42' : (p?.color ?? '#78857d') }}>
      {initials}
    </span>
  );
}
export const nameOf = (id: string, me = 'You') => (id === 'me' ? me : (PERSONA[id]?.name ?? id));

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'soft' | 'danger'; small?: boolean };
export function Btn({ variant = 'soft', small, className, ...rest }: BtnProps) {
  return (
    <button {...rest} className={cx(
      'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors disabled:opacity-50',
      small ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 text-sm',
      variant === 'primary' && 'bg-basil-600 text-white hover:bg-basil-700',
      variant === 'soft' && 'bg-white text-ink border border-line hover:bg-paper',
      variant === 'ghost' && 'text-muted hover:bg-black/5 hover:text-ink',
      variant === 'danger' && 'bg-white text-red-700 border border-red-200 hover:bg-red-50',
      className)} />
  );
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 p-8 text-center">
      <div className="text-sm font-semibold">{title}</div>
      {children && <div className="max-w-sm text-sm text-muted">{children}</div>}
    </div>
  );
}
export function Pill({ tone = 'gray', children }: { tone?: 'gray' | 'green' | 'amber' | 'red' | 'blue'; children: ReactNode }) {
  const tones = { gray: 'bg-black/5 text-muted', green: 'bg-basil-100 text-basil-700', amber: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-700', blue: 'bg-sky-100 text-sky-800' };
  return <span className={cx('inline-flex shrink-0 items-center self-start rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap', tones[tone])}>{children}</span>;
}
export const fmtNum = (v: unknown) => (typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString('en-US') : v.toLocaleString('en-US', { maximumFractionDigits: 4 })) : v == null ? '' : String(v));

export function DataTable({ columns, rows, max = 200 }: { columns: string[]; rows: unknown[][]; max?: number }) {
  return (
    <table className="w-full border-collapse text-xs">
      <thead className="sticky top-0 bg-paper">
        <tr>{columns.map((c) => <th key={c} className="border-b border-line px-2.5 py-1.5 text-left font-semibold whitespace-nowrap">{c}</th>)}</tr>
      </thead>
      <tbody>
        {rows.slice(0, max).map((r, i) => (
          <tr key={i} className="odd:bg-white even:bg-paper/60">
            {r.map((v, j) => <td key={j} className={cx('border-b border-line/60 px-2.5 py-1 whitespace-nowrap font-mono', typeof v === 'number' && 'text-right')}>{v == null ? <span className="text-muted/60">null</span> : fmtNum(v)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
