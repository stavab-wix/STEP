// Simulation clock: counts *working* minutes since Monday 2026-10-05 09:00.
// A work day is 09:00-18:00 (540 min). Weekends (Fri/Sat, Israeli work week) are skipped.
export const WORKDAY_MIN = 540;
const EPOCH = Date.UTC(2026, 9, 5);
const DAY = 86400000;

export function simParts(clockMin: number) {
  const day = Math.floor(clockMin / WORKDAY_MIN);
  const minOfDay = Math.floor(clockMin % WORKDAY_MIN);
  let d = EPOCH, left = day;
  while (left > 0) {
    d += DAY;
    const dow = new Date(d).getUTCDay();
    if (dow !== 5 && dow !== 6) left--;
  }
  const h = 9 + Math.floor(minOfDay / 60), m = minOfDay % 60;
  return { day, date: new Date(d), h, m };
}

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');

export function fmtSimTime(clockMin: number) {
  const p = simParts(clockMin);
  return `${pad(p.h)}:${pad(p.m)}`;
}
export function fmtSimDate(clockMin: number) {
  const p = simParts(clockMin);
  return `${DOW[p.date.getUTCDay()]}, ${MON[p.date.getUTCMonth()]} ${p.date.getUTCDate()}`;
}
export function fmtSim(clockMin: number) {
  return `${fmtSimDate(clockMin)} · ${fmtSimTime(clockMin)}`;
}
/** Clock value for a given work-day index (0 = Mon Oct 5) and time of day. */
export function simAt(day: number, h: number, m = 0) {
  return day * WORKDAY_MIN + (h - 9) * 60 + m;
}
/**
 * Clock value for a calendar date and time, or null when the date is before the simulation starts.
 * Times outside working hours move to the next working moment (the clock only counts 09:00-18:00,
 * Sunday to Thursday).
 */
export function simFromDate(year: number, month: number, dayOfMonth: number, h: number, m = 0): number | null {
  let target = Date.UTC(year, month - 1, dayOfMonth);
  if (!Number.isFinite(target) || target < EPOCH || target > EPOCH + 400 * DAY) return null;
  const off = (t: number) => { const dow = new Date(t).getUTCDay(); return dow === 5 || dow === 6; };
  if (h >= 18) { target += DAY; h = 9; m = 0; }
  if (h < 9) { h = 9; m = 0; }
  if (off(target)) { h = 9; m = 0; }
  while (off(target)) target += DAY;
  let day = 0;
  for (let d = EPOCH; d < target; d += DAY) if (!off(d + DAY)) day++;
  return simAt(day, h, m);
}
export function fmtDuration(min: number) {
  const m = Math.max(0, Math.round(min));
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${pad(m % 60)}m`;
}

// ---- "Today" inside the simulation ----
/** The warehouse covers these dates and nothing later, whatever the simulation clock says. */
export const DATA_FIRST_DAY = '2024-01-01';
export const DATA_LAST_DAY = '2026-10-04';
const DOW_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-10-05" */
export function simIsoDate(clockMin: number) {
  const d = simParts(clockMin).date;
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
/** "Monday, October 5, 2026, 09:12" */
export function fmtSimLong(clockMin: number) {
  const p = simParts(clockMin);
  return `${DOW_LONG[p.date.getUTCDay()]}, ${MON_LONG[p.date.getUTCMonth()]} ${p.date.getUTCDate()}, ${p.date.getUTCFullYear()}, ${pad(p.h)}:${pad(p.m)}`;
}
/** One paragraph that pins an LLM to the simulation's calendar instead of the real one. */
export function simCalendarNote(clockMin: number) {
  const d = simParts(clockMin).date, y = d.getUTCFullYear(), q = Math.floor(d.getUTCMonth() / 3) + 1;
  const prevQ = q === 1 ? 4 : q - 1, prevY = q === 1 ? y - 1 : y;
  const span = (qq: number) => `${MON_LONG[(qq - 1) * 3]} to ${MON_LONG[(qq - 1) * 3 + 2]}`;
  return `Today is ${fmtSimLong(clockMin)}. This is the only current date: disregard any other date you were given or believe, and never mention a different one. `
    + `The current quarter is Q${q} ${y} (${span(q)}), the last completed quarter is Q${prevQ} ${prevY} (${span(prevQ)}), this year is ${y} and last year is ${y - 1}. Nothing after today has happened yet.`;
}

const SQL_NOW = /('(?:[^']|'')*'|"(?:[^"]|"")*"|--[^\n]*|\/\*[\s\S]*?\*\/)|\b(current_date|current_timestamp|localtimestamp|current_localtimestamp|today|now|get_current_timestamp|transaction_timestamp)\b(\s*\(\s*\))?/gi;
const NEEDS_PARENS = new Set(['today', 'now', 'get_current_timestamp', 'transaction_timestamp']);
/**
 * Make "today" in a student's SQL follow the simulation clock: the database engine runs in the browser
 * and would otherwise answer with the real date. Text inside quotes and comments is left alone.
 */
export function pinSqlClock(sql: string, clockMin: number) {
  const day = simIsoDate(clockMin);
  return sql.replace(SQL_NOW, (match, quoted: string | undefined, fn: string | undefined, parens: string | undefined) => {
    if (quoted || !fn) return match;
    const name = fn.toLowerCase();
    if (NEEDS_PARENS.has(name) && !parens) return match;
    return name === 'current_date' || name === 'today' ? `DATE '${day}'` : `TIMESTAMP '${day} ${fmtSimTime(clockMin)}:00'`;
  });
}
