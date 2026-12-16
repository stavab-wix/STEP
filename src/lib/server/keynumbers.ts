// Hard skills are measured by numbers, not words (HARD_SKILLS.md section 3). A number the student
// hands in is compared with the truth of the assignment and with its fingerprints: the value each
// known mistake produces. No AI takes part in this.
import type { KeyNumberEntry, Unit } from '../shared/types';

/** One switch in a reference query: the fragment of the right path and the one of the wrong path. */
export interface Switch { right: string; wrong: string }
export interface Print { traps: string[]; value: number }
export interface KeyNumber {
  id: string; label: string; unit: Unit; currency?: string; period: string; segment: string;
  headline: boolean; skill: string;
  /** Reference query that returns one row with one number. `{{TR13}}` marks a switch. */
  sql: string;
  switches: Record<string, Switch>;
  /** Filled in by the truth run. */
  truth?: number;
  prints?: Print[];
}

/** Tolerance when a student's number is compared with the answer key: counts exact, money 0.5%, rates 0.3 points, other ratios 1.5%. */
export function matches(unit: Unit, value: number, target: number): boolean {
  if (!Number.isFinite(value) || !Number.isFinite(target)) return false;
  if (unit === 'count') return Math.round(value) === Math.round(target);
  if (unit === 'percent') return Math.abs(value - target) <= 0.3;
  const tol = unit === 'money' ? 0.005 : 0.015;
  return Math.abs(value - target) <= Math.max(Math.abs(target) * tol, unit === 'money' ? 0.5 : 0.005);
}

/** The gate for a trap: on its own it must move the number by 3% (1 point for a rate), or nobody could tell the mistake from the truth. */
export function movesEnough(unit: Unit, truth: number, wrong: number): boolean {
  if (!Number.isFinite(truth) || !Number.isFinite(wrong)) return false;
  if (unit === 'percent') return Math.abs(wrong - truth) >= 1;
  if (truth === 0) return wrong !== 0;
  return Math.abs(wrong - truth) / Math.abs(truth) >= 0.03;
}

/** "₪11,683,132", "44.8%", "1.2m" -> a number. null when nothing readable was typed. */
export function parseValue(raw: string): number | null {
  const s = String(raw ?? '').trim().toLowerCase().replace(/[,\s₪£$€%]|ils|gbp|nis/g, '');
  const m = /^(-?\d+(?:\.\d+)?)([kmb])?$/.exec(s);
  if (!m) return null;
  const n = Number(m[1]) * (m[2] === 'k' ? 1e3 : m[2] === 'm' ? 1e6 : m[2] === 'b' ? 1e9 : 1);
  return Number.isFinite(n) ? n : null;
}

export type Verdict =
  | { status: 'right'; value: number }
  | { status: 'trap'; value: number; traps: string[] }
  | { status: 'unknown'; value: number }
  | { status: 'missing' };

/** Where the student's number sits against the answer key. */
export function classify(kn: KeyNumber, entry: KeyNumberEntry | undefined): Verdict {
  const typed = entry ? parseValue(entry.value) : null;
  if (typed == null || kn.truth == null) return { status: 'missing' };
  // A rate typed as a fraction (0.448) is read as a percentage when that is what fits.
  const candidates = kn.unit === 'percent' && Math.abs(typed) <= 1 && Math.abs(kn.truth) > 1 ? [typed, typed * 100] : [typed];
  for (const v of candidates) if (matches(kn.unit, v, kn.truth)) return { status: 'right', value: v };
  const prints = [...(kn.prints ?? [])].sort((a, b) => a.traps.length - b.traps.length);
  for (const v of candidates) {
    const hit = prints.find((p) => matches(kn.unit, v, p.value));
    if (hit) return { status: 'trap', value: v, traps: hit.traps };
  }
  return { status: 'unknown', value: candidates.at(-1)! };
}

/** The query for one combination of switches. Bit i of `mask` puts switch i (ids sorted) on the wrong path. */
export function comboSql(kn: Pick<KeyNumber, 'sql' | 'switches'>, mask: number): string {
  const ids = Object.keys(kn.switches).sort();
  return ids.reduce((sql, id, i) => sql.split(`{{${id}}}`).join(mask & (1 << i) ? kn.switches[id].wrong : kn.switches[id].right), kn.sql);
}
export const comboTraps = (kn: Pick<KeyNumber, 'switches'>, mask: number) => Object.keys(kn.switches).sort().filter((_id, i) => mask & (1 << i));

export const fmtValue = (unit: Unit, v: number | undefined, currency?: string) =>
  v == null ? 'n/a' : unit === 'percent' ? `${Math.round(v * 10) / 10}%` : unit === 'money' ? `${currency === 'GBP' ? '£' : '₪'}${Math.round(v).toLocaleString('en-US')}` : unit === 'count' ? Math.round(v).toLocaleString('en-US') : String(Math.round(v * 100) / 100);
