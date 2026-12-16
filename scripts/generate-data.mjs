// Deterministic generator for the fictional company "Basil" (meal-kit subscriptions).
// Writes Parquet tables to public/data/ (loaded by DuckDB-WASM in the browser)
// and the hidden ground truth to src/lib/content/truth.json (server-side only).
//
// Planted data traps (see PLAN.md 3.3):
//  T1 duplicate orders during the payment-provider dual-write window (Aug 8-21, 2026)
//  T2 mixed currencies (IL in ILS, UK in GBP)
//  T3 iOS 5.2 tracking bug: signup_completed not fired (Oct 3-4, 2026)
//  T4 seasonality (summer dip) -> QoQ misleading, YoY is the fair comparison
//  T6 PII columns in customers (email, phone)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DuckDBInstance } from '@duckdb/node-api';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'data');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'basil-data-'));
fs.mkdirSync(OUT, { recursive: true });

// ---------- PRNG ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261005);
const randInt = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
function weighted(obj) {
  let total = 0;
  for (const k in obj) total += obj[k];
  let r = rnd() * total;
  for (const k in obj) { r -= obj[k]; if (r <= 0) return k; }
  return Object.keys(obj)[0];
}
function poisson(lambda) {
  const L = Math.exp(-lambda); let k = 0, p = 1;
  do { k++; p *= rnd(); } while (p > L);
  return k - 1;
}

// ---------- Calendar ----------
const DAY = 86400000;
const START = Date.UTC(2024, 0, 1);
const END = Date.UTC(2026, 9, 4); // last full day of data; sim "today" is Oct 5, 2026
const N_DAYS = (END - START) / DAY + 1;
const di = (y, m, d) => (Date.UTC(y, m - 1, d) - START) / DAY;
const dStr = (i) => new Date(START + i * DAY).toISOString().slice(0, 10);
const month = (i) => new Date(START + i * DAY).getUTCMonth() + 1;
const year = (i) => new Date(START + i * DAY).getUTCFullYear();
const dow = (i) => new Date(START + i * DAY).getUTCDay(); // 0 = Sunday
const quarter = (i) => Math.floor((month(i) - 1) / 3) + 1;

const UK_LAUNCH = di(2026, 1, 12);
const PRICE_INCREASE = di(2026, 7, 1); // IL 2_meals: 219 -> 249
const SUMMERFRESH = [di(2026, 5, 10), di(2026, 6, 30)];
const DUP_WINDOW = [di(2026, 8, 8), di(2026, 8, 21)];
const IOS_52 = di(2026, 10, 3);

// ---------- Reference data ----------
const SEASON_IL = { 1: 1.15, 2: 1.0, 3: 1.1, 4: 1.15, 5: 1.0, 6: 0.95, 7: 0.82, 8: 0.82, 9: 1.2, 10: 1.15, 11: 1.0, 12: 0.95 };
const SEASON_UK = { 1: 1.2, 2: 1.05, 3: 1.0, 4: 1.0, 5: 1.0, 6: 0.95, 7: 0.88, 8: 0.88, 9: 1.1, 10: 1.05, 11: 1.0, 12: 0.9 };
const DOW_F = [1.05, 1.0, 1.0, 1.0, 0.95, 0.8, 0.7];
const CH_IL = { paid_social: 0.28, paid_search: 0.22, organic: 0.2, referral: 0.15, influencer: 0.05, affiliates: 0.1 };
const CH_UK = { paid_social: 0.4, paid_search: 0.3, organic: 0.1, referral: 0.05, influencer: 0.1, affiliates: 0.05 };
const PLATFORM = { ios: 0.46, android: 0.3, web: 0.24 };
const PLAN = { '2_meals': 0.35, '3_meals': 0.4, '4_meals': 0.25 };
const PRICE = { IL: { '2_meals': 219, '3_meals': 299, '4_meals': 369 }, UK: { '2_meals': 44, '3_meals': 59, '4_meals': 72 } };
const ADDON = { IL: [29, 49, 69], UK: [6, 9, 12] };
const CITIES = {
  IL: { 'Tel Aviv': 30, Jerusalem: 12, Haifa: 10, 'Rishon LeZion': 8, 'Petah Tikva': 8, 'Ramat Gan': 9, Herzliya: 7, 'Beer Sheva': 5, Netanya: 6, 'Kfar Saba': 5 },
  UK: { London: 55, Manchester: 14, Birmingham: 10, Leeds: 7, Bristol: 8, Brighton: 6 },
};
const FIRST = ['Noa', 'Yael', 'Tamar', 'Maya', 'Shira', 'Adi', 'Roni', 'Lior', 'Omer', 'Yoav', 'Itai', 'Daniel', 'Amit', 'Gal', 'Tal', 'Eitan', 'Ella', 'Mia', 'Emma', 'Olivia', 'Jack', 'Harry', 'George', 'Oliver', 'Sophie', 'Lily', 'Ben', 'Sam', 'Alex', 'Dana'];
const LAST = ['Cohen', 'Levi', 'Mizrahi', 'Peretz', 'Biton', 'Dahan', 'Friedman', 'Katz', 'Azulay', 'Shapiro', 'Golan', 'Segal', 'BenDavid', 'Avraham', 'Smith', 'Jones', 'Taylor', 'Brown', 'Wilson', 'Evans', 'Thomas', 'Roberts', 'Walker', 'Wright', 'Green', 'Hall', 'Clarke', 'Hughes', 'Shalom', 'Navon'];
const CH_HAZ = { paid_social: 1.3, paid_search: 1.0, organic: 0.8, referral: 0.6, influencer: 1.6, affiliates: 1.2 };
const PLAN_HAZ = { '2_meals': 1.15, '3_meals': 1.0, '4_meals': 0.85 };
const CAC = { IL: { paid_social: 160, paid_search: 190, influencer: 140, affiliates: 120 }, UK: { paid_social: 48, paid_search: 55, influencer: 45, affiliates: 40 } };
const PAID = new Set(['paid_social', 'paid_search', 'influencer', 'affiliates']);

// ---------- FX ----------
const fxRows = [];
const fxByMonth = {};
for (let y = 2024; y <= 2026; y++) for (let m = 1; m <= 12; m++) {
  if (y === 2026 && m > 10) continue;
  const key = `${y}-${String(m).padStart(2, '0')}-01`;
  const rate = +(4.62 + Math.sin((y * 12 + m) / 5) * 0.09).toFixed(4);
  fxByMonth[key] = rate;
  fxRows.push([key, 'GBP', rate], [key, 'ILS', 1]);
}

// ---------- Campaigns ----------
const campaigns = new Map(); // key -> {id, ...}
let campSeq = 500;
function campaignFor(country, channel, day) {
  let key, name, s, e;
  if (country === 'IL' && channel === 'influencer' && day >= SUMMERFRESH[0] && day <= SUMMERFRESH[1]) {
    key = 'SUMMERFRESH'; name = 'SummerFresh Influencers'; s = SUMMERFRESH[0]; e = SUMMERFRESH[1];
  } else if (country === 'UK' && channel === 'paid_social' && day <= di(2026, 2, 28)) {
    key = 'UKLAUNCH'; name = 'UK Launch Burst'; s = UK_LAUNCH; e = di(2026, 2, 28);
  } else {
    const y = year(day), q = quarter(day);
    key = `${country}-${channel}-${y}Q${q}`;
    const label = { paid_social: 'Paid Social', paid_search: 'Paid Search', influencer: 'Influencers', affiliates: 'Affiliates' }[channel];
    name = `${country} ${label} Q${q}-${y}`;
    s = Math.max(di(y, (q - 1) * 3 + 1, 1), country === 'UK' ? UK_LAUNCH : 0);
    e = Math.min(di(q === 4 ? y + 1 : y, q === 4 ? 1 : q * 3 + 1, 1) - 1, N_DAYS - 1);
  }
  if (!campaigns.has(key)) campaigns.set(key, { id: ++campSeq, name, country, channel, start: s, end: e, currency: country === 'IL' ? 'ILS' : 'GBP' });
  return campaigns.get(key);
}

// ---------- Customers ----------
const customers = [];
let custSeq = 10000;
function addCustomer(day, country, channel, summerFresh = false) {
  const first = pick(FIRST), last = pick(LAST);
  const id = ++custSeq;
  const camp = PAID.has(channel) ? campaignFor(country, channel, day) : null;
  customers.push({
    id, day, country, city: weighted(CITIES[country]), channel, platform: weighted(PLATFORM), plan: weighted(PLAN),
    campaignId: camp ? camp.id : '', summerFresh,
    first, last, email: `${first}.${last}${id}@example.com`.toLowerCase(),
    phone: country === 'IL' ? `+972-5${randInt(0, 8)}-${randInt(1000000, 9999999)}` : `+44-7${randInt(100, 999)}-${randInt(100000, 999999)}`,
    birthYear: randInt(1962, 2004), optIn: rnd() < 0.62,
  });
}
for (let d = 0; d < N_DAYS; d++) {
  const m = month(d), w = DOW_F[dow(d)];
  // The last two days are generated without noise so the tracking-bug drop (T3) is clearly visible.
  const draw = (lambda) => (d >= IOS_52 ? Math.round(lambda) : poisson(lambda));
  const nIL = draw((9 + 6 * (d / N_DAYS)) * SEASON_IL[m] * w);
  for (let i = 0; i < nIL; i++) addCustomer(d, 'IL', weighted(CH_IL));
  if (d >= SUMMERFRESH[0] && d <= SUMMERFRESH[1]) {
    const n = poisson(8 * w);
    for (let i = 0; i < n; i++) addCustomer(d, 'IL', 'influencer', true);
  }
  if (d >= UK_LAUNCH) {
    const t = (d - UK_LAUNCH) / (N_DAYS - UK_LAUNCH);
    const nUK = draw((5 + 7 * t) * SEASON_UK[m] * w);
    for (let i = 0; i < nUK; i++) addCustomer(d, 'UK', weighted(CH_UK));
  }
}

// ---------- Subscriptions + orders ----------
const REASONS = { price: 0.2, delivery_issues: 0.12, food_quality: 0.15, too_much_food: 0.17, lifestyle_change: 0.14, switched_competitor: 0.1, promo_ended: 0.05, other: 0.07 };
const subs = [];
const orders = []; // {cust, day, sec, country, currency, gross, discount, refund, status, provider}
const baseHaz = (m) => (m === 0 ? 0.2 : m === 1 ? 0.14 : m === 2 ? 0.1 : 0.075);
const skipProb = (d, country) => {
  const m = month(d);
  if (m === 7 || m === 8) return country === 'IL' ? 0.34 : 0.3;
  if (m === 9 || m === 10 || m === 4) return 0.16;
  return 0.22;
};
let subSeq = 70000;
for (const c of customers) {
  let week = 0, endDay = null, reason = '';
  const mine = [];
  for (;;) {
    const d = c.day + 7 * week;
    if (d >= N_DAYS) break;
    if (week >= 1) {
      let h = baseHaz(Math.floor(week / 4.345)) * CH_HAZ[c.channel] * PLAN_HAZ[c.plan] * (c.country === 'UK' ? 1.25 : 1);
      const priceHit = c.country === 'IL' && c.plan === '2_meals' && d >= PRICE_INCREASE;
      if (c.summerFresh) h *= 1.9;
      if (priceHit) h *= 1.7;
      h = Math.min(h, 0.6);
      if (rnd() < 1 - Math.pow(1 - h, 1 / 4.345)) {
        endDay = d - randInt(0, 6);
        const w = { ...REASONS };
        if (c.country === 'UK') w.delivery_issues *= 3;
        if (priceHit) w.price *= 4;
        if (c.channel === 'influencer') w.promo_ended *= c.summerFresh ? 9 : 4;
        reason = weighted(w);
        break;
      }
    }
    if (week === 0 || rnd() > skipProb(d, c.country)) {
      let price = PRICE[c.country][c.plan];
      if (c.country === 'IL' && c.plan === '2_meals' && d >= PRICE_INCREASE) price = 249;
      const gross = price + (rnd() < 0.2 ? pick(ADDON[c.country]) : 0);
      let disc = 0;
      if (week === 0) disc = 0.5; else if (week === 1 && PAID.has(c.channel)) disc = 0.25; else if (rnd() < 0.06) disc = 0.1;
      const discount = Math.round(gross * disc * 100) / 100;
      let status = 'completed', refund = 0;
      if (week > 0 && rnd() < 0.012) status = 'cancelled';
      else {
        const pRef = c.country === 'UK' ? (d >= di(2026, 6, 1) ? 0.09 : 0.06) : 0.025;
        if (rnd() < pRef) {
          if (rnd() < 0.4) { refund = gross - discount; status = 'refunded'; }
          else refund = Math.round((gross - discount) * (0.2 + rnd() * 0.3) * 100) / 100;
        }
      }
      mine.push({ cust: c.id, day: d, sec: randInt(7 * 3600, 22 * 3600), country: c.country, currency: c.country === 'IL' ? 'ILS' : 'GBP', gross, discount, refund, status, provider: d > DUP_WINDOW[1] ? 'NovaPay' : 'PayFlow', dup: false });
    }
    week++;
  }
  let status = endDay === null ? 'active' : 'cancelled';
  if (endDay === null && week > 12 && rnd() < 0.05) {
    status = 'paused';
    const cutoff = N_DAYS - 7 * randInt(5, 8);
    while (mine.length && mine[mine.length - 1].day >= cutoff) mine.pop();
  }
  c.endDay = endDay;
  subs.push([++subSeq, c.id, c.plan, dStr(c.day), endDay === null ? '' : dStr(endDay), status, reason]);
  for (const o of mine) orders.push(o);
}

// T1: duplicates during dual-write window
const dups = [];
for (const o of orders) {
  if (o.day >= DUP_WINDOW[0] && o.day <= DUP_WINDOW[1] && o.status !== 'cancelled' && rnd() < 0.4) {
    dups.push({ ...o, sec: o.sec + randInt(20, 110), provider: 'NovaPay', refund: 0, status: 'completed', dup: true });
  }
}
for (const d of dups) orders.push(d);
orders.sort((a, b) => a.day - b.day || a.sec - b.sec);
const ts = (o) => {
  const h = Math.floor(o.sec / 3600), m = Math.floor((o.sec % 3600) / 60), s = o.sec % 60;
  return `${dStr(o.day)} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};
orders.forEach((o, i) => { o.id = 100001 + i; });

// ---------- Support tickets ----------
const tickets = [];
let tSeq = 300000;
const SUBJ = {
  delivery: ['Late delivery', 'Missing items', 'Damaged box', 'Box not delivered'],
  quality: ['Ingredients not fresh', 'Wrong recipe card', 'Portion too small'],
  billing: ['Refund request', 'Unexpected charge', 'Promo code not applied'],
  account: ['Change plan', 'Login problem', 'Pause subscription'],
  other: ['General question', 'Feedback', 'Allergy information'],
};
for (const o of orders) {
  const inDup = o.day >= DUP_WINDOW[0] && o.day <= DUP_WINDOW[1];
  let p = 0.045;
  if (o.country === 'UK') p = 0.08;
  if (o.dup) p = 0.3;
  if (rnd() >= p) continue;
  const w = { delivery: 0.33, quality: 0.2, billing: 0.2, account: 0.12, other: 0.15 };
  if (o.country === 'UK') w.delivery *= 2.4;
  let cat = weighted(w), subject;
  if (o.dup) { cat = 'billing'; subject = 'Charged twice'; }
  else subject = pick(SUBJ[cat]);
  if (!o.dup && inDup && cat === 'billing' && rnd() < 0.3) subject = 'Charged twice';
  let csat = '';
  if (rnd() < 0.6) {
    const base = cat === 'delivery' ? 2.6 : subject === 'Charged twice' ? 2.2 : 3.6;
    csat = Math.max(1, Math.min(5, Math.round(base + (rnd() - 0.5) * 3)));
  }
  const d = Math.min(o.day + randInt(0, 3), N_DAYS - 1);
  tickets.push([++tSeq, o.cust, `${dStr(d)} ${String(randInt(8, 21)).padStart(2, '0')}:${String(randInt(0, 59)).padStart(2, '0')}:00`, cat, subject, csat]);
}

// ---------- Marketing spend ----------
const spendMap = new Map(); // day|campId -> count
for (const c of customers) if (c.campaignId) {
  const k = `${c.day}|${c.campaignId}`;
  spendMap.set(k, (spendMap.get(k) || 0) + 1);
}
const campById = new Map([...campaigns.values()].map((c) => [c.id, c]));
const spendRows = [];
for (const [k, n] of spendMap) {
  const [d, id] = k.split('|').map(Number);
  const camp = campById.get(id);
  const cac = camp.name === 'SummerFresh Influencers' ? 90 : CAC[camp.country][camp.channel];
  spendRows.push([dStr(d), id, camp.channel, Math.round(n * cac * (0.8 + rnd() * 0.4) * 100) / 100, camp.currency]);
}
spendRows.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));

// ---------- App events (tracking) ----------
const signupsByDayPlat = new Map();
for (const c of customers) {
  const k = `${c.day}|${c.platform}`;
  signupsByDayPlat.set(k, (signupsByDayPlat.get(k) || 0) + 1);
}
const iosVer = (d) => (d < di(2024, 9, 10) ? '4.8' : d < di(2025, 8, 20) ? '5.0' : '5.1');
const andVer = (d) => (d < di(2024, 9, 24) ? '4.8' : d < di(2025, 9, 3) ? '5.0' : '5.1');
const events = [];
for (let d = 0; d < N_DAYS; d++) {
  for (const plat of ['ios', 'android', 'web']) {
    const truth = signupsByDayPlat.get(`${d}|${plat}`) || 0;
    const started = Math.round((truth + 0.5) / (0.3 + rnd() * 0.05));
    const sessions = Math.round(started * (13 + rnd() * 3));
    const tracked = Math.max(0, truth - (rnd() < 0.15 ? 1 : 0));
    if (plat === 'ios' && d >= IOS_52) {
      const share = d === IOS_52 ? 0.7 : 0.85;
      // T3: v5.2 shipped a new analytics SDK and stopped firing signup_completed
      events.push([dStr(d), plat, '5.2', Math.round(sessions * share), Math.round(started * share), Math.round(tracked * share * 0.04)]);
      events.push([dStr(d), plat, '5.1', Math.round(sessions * (1 - share)), Math.round(started * (1 - share)), Math.round(tracked * (1 - share))]);
    } else {
      events.push([dStr(d), plat, plat === 'ios' ? iosVer(d) : plat === 'android' ? andVer(d) : 'web', sessions, started, tracked]);
    }
  }
}

// ---------- Write CSV -> Parquet ----------
const esc = (v) => (typeof v === 'string' && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
function writeCsv(name, header, rows) {
  const out = [header.join(',')];
  for (const r of rows) out.push(r.map(esc).join(','));
  fs.writeFileSync(path.join(TMP, `${name}.csv`), out.join('\n') + '\n');
}
writeCsv('customers', ['customer_id', 'first_name', 'last_name', 'email', 'phone', 'birth_year', 'signup_date', 'country', 'city', 'acquisition_channel', 'acquisition_campaign_id', 'signup_platform', 'marketing_opt_in'],
  customers.map((c) => [c.id, c.first, c.last, c.email, c.phone, c.birthYear, dStr(c.day), c.country, c.city, c.channel, c.campaignId, c.platform, c.optIn]));
writeCsv('subscriptions', ['subscription_id', 'customer_id', 'plan', 'start_date', 'end_date', 'status', 'cancel_reason'], subs);
writeCsv('orders', ['order_id', 'customer_id', 'order_ts', 'country', 'currency', 'gross_amount', 'discount_amount', 'refund_amount', 'status', 'payment_provider'],
  orders.map((o) => [o.id, o.cust, ts(o), o.country, o.currency, o.gross, o.discount, o.refund, o.status, o.provider]));
writeCsv('marketing_campaigns', ['campaign_id', 'name', 'country', 'channel', 'start_date', 'end_date', 'currency'],
  [...campaigns.values()].sort((a, b) => a.id - b.id).map((c) => [c.id, c.name, c.country, c.channel, dStr(c.start), dStr(c.end), c.currency]));
writeCsv('marketing_spend', ['date', 'campaign_id', 'channel', 'spend', 'currency'], spendRows);
writeCsv('app_events_daily', ['date', 'platform', 'app_version', 'sessions', 'signup_started', 'signup_completed'], events);
writeCsv('support_tickets', ['ticket_id', 'customer_id', 'created_at', 'category', 'subject', 'csat'], tickets);
writeCsv('fx_rates', ['month', 'currency', 'rate_to_ils'], fxRows);
writeCsv('dup_ids', ['id'], orders.filter((o) => o.dup).map((o) => [o.id]));

const TABLES = ['customers', 'subscriptions', 'orders', 'marketing_campaigns', 'marketing_spend', 'app_events_daily', 'support_tickets', 'fx_rates'];
const inst = await DuckDBInstance.create(':memory:');
const conn = await inst.connect();
const q = async (sql) => {
  const r = await conn.runAndReadAll(sql);
  return r.getRowObjects().map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === 'bigint' ? Number(v) : v && typeof v === 'object' && 'toString' in v && !(v instanceof Date) ? String(v) : v])));
};
const manifest = { generatedFor: '2026-10-05', tables: [] };
for (const t of [...TABLES, 'dup_ids']) {
  const p = path.join(TMP, `${t}.csv`).replace(/'/g, "''");
  await conn.run(`CREATE TABLE ${t} AS SELECT * FROM read_csv('${p}', header=true, sample_size=-1)`);
  if (t === 'dup_ids') continue;
  const file = path.join(OUT, `${t}.parquet`);
  await conn.run(`COPY ${t} TO '${file.replace(/'/g, "''")}' (FORMAT PARQUET, COMPRESSION ZSTD)`);
  const cols = await q(`SELECT column_name AS name, data_type AS type FROM information_schema.columns WHERE table_name='${t}' ORDER BY ordinal_position`);
  const [{ n }] = await q(`SELECT count(*) AS n FROM ${t}`);
  manifest.tables.push({ name: t, rows: n, bytes: fs.statSync(file).size, columns: cols });
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));

// ---------- Ground truth (server-side only) ----------
const num = (v) => (v == null ? 0 : Number(v));
const periods = { q3_2026: ['2026-07-01', '2026-10-01'], q2_2026: ['2026-04-01', '2026-07-01'], q3_2025: ['2025-07-01', '2025-10-01'] };
const truth = { periods: {}, duplicates: {}, signups: {}, churn: {} };
for (const [name, [a, b]] of Object.entries(periods)) {
  const rows = await q(`
    SELECT o.country, (o.order_id IN (SELECT id FROM dup_ids)) AS is_dup, (o.status='cancelled') AS is_cancelled,
           count(*) AS n, sum(gross_amount) AS gross, sum(discount_amount) AS disc, sum(refund_amount) AS refund,
           sum(gross_amount*fx.rate_to_ils) AS gross_ils, sum(discount_amount*fx.rate_to_ils) AS disc_ils, sum(refund_amount*fx.rate_to_ils) AS refund_ils
    FROM orders o JOIN fx_rates fx ON fx.currency=o.currency AND fx.month=date_trunc('month', o.order_ts)::DATE
    WHERE o.order_ts >= '${a}' AND o.order_ts < '${b}' GROUP BY ALL`);
  // Every combination of analyst mistakes, so the evaluator can tell which one was made.
  const variants = {};
  for (const dup of [0, 1]) for (const fx of [1, 0]) for (const canc of [0, 1]) for (const basis of ['net', 'after_discount', 'gross']) {
    let rev = 0, n = 0;
    for (const r of rows) {
      if (r.is_dup && !dup) continue;
      if (r.is_cancelled && !canc) continue;
      const g = num(fx ? r.gross_ils : r.gross), d = num(fx ? r.disc_ils : r.disc), f = num(fx ? r.refund_ils : r.refund);
      rev += basis === 'gross' ? g : basis === 'after_discount' ? g - d : g - d - f;
      n += r.n;
    }
    variants[`dup${dup}_fx${fx}_canc${canc}_${basis}`] = { revenue: Math.round(rev), orders: n };
  }
  const correct = variants.dup0_fx1_canc0_net;
  const byCountry = {};
  for (const r of rows) {
    if (r.is_dup || r.is_cancelled) continue;
    const c = (byCountry[r.country] ||= { revenue_ils: 0, orders: 0 });
    c.revenue_ils += num(r.gross_ils) - num(r.disc_ils) - num(r.refund_ils); c.orders += r.n;
  }
  for (const c of Object.values(byCountry)) c.revenue_ils = Math.round(c.revenue_ils);
  const [subsAt] = await q(`SELECT
      count(*) FILTER (WHERE start_date < '${b}' AND (end_date IS NULL OR end_date >= '${b}')) AS active_end,
      count(*) FILTER (WHERE start_date < '${a}' AND (end_date IS NULL OR end_date >= '${a}')) AS active_start,
      count(*) FILTER (WHERE end_date >= '${a}' AND end_date < '${b}') AS cancelled,
      count(*) FILTER (WHERE start_date >= '${a}' AND start_date < '${b}') AS new_subs
    FROM subscriptions`);
  truth.periods[name] = {
    from: a, to: b, revenue_net_ils: correct.revenue, orders: correct.orders, aov_ils: Math.round((correct.revenue / correct.orders) * 100) / 100,
    by_country: byCountry, active_subs_end: subsAt.active_end, active_subs_start: subsAt.active_start, cancellations: subsAt.cancelled, new_subs: subsAt.new_subs,
    churn_rate: Math.round((subsAt.cancelled / subsAt.active_start) * 10000) / 10000, variants,
  };
}
const [dupInfo] = await q(`SELECT count(*) AS n, min(order_ts)::VARCHAR AS first_ts, max(order_ts)::VARCHAR AS last_ts FROM orders WHERE order_id IN (SELECT id FROM dup_ids)`);
truth.duplicates = { count: dupInfo.n, from: '2026-08-08', to: '2026-08-21', inflation_pct: Math.round((truth.periods.q3_2026.variants.dup1_fx1_canc0_net.revenue / truth.periods.q3_2026.revenue_net_ils - 1) * 1000) / 10 };
truth.signups.daily = await q(`
  WITH t AS (SELECT signup_date AS d, count(*) AS actual FROM customers WHERE signup_date >= '2026-09-19' GROUP BY 1),
       e AS (SELECT date AS d, sum(signup_completed) AS tracked, sum(signup_started) AS started FROM app_events_daily WHERE date >= '2026-09-19' GROUP BY 1)
  SELECT strftime(t.d, '%Y-%m-%d') AS date, actual, tracked, started FROM t JOIN e USING (d) ORDER BY 1`);
{
  const by = Object.fromEntries(truth.signups.daily.map((r) => [r.date, r]));
  const sum = (ds, k) => ds.reduce((a, d) => a + by[d][k], 0);
  const cur = ['2026-10-03', '2026-10-04'], prev = ['2026-09-26', '2026-09-27'];
  truth.signups.weekend = {
    tracked_now: sum(cur, 'tracked'), tracked_prev: sum(prev, 'tracked'), actual_now: sum(cur, 'actual'), actual_prev: sum(prev, 'actual'),
    tracked_drop_pct: Math.round((1 - sum(cur, 'tracked') / sum(prev, 'tracked')) * 100),
  };
}
const q3 = periods.q3_2026;
const churnBy = async (dim) => q(`
  SELECT ${dim} AS segment,
         count(*) FILTER (WHERE s.start_date < '${q3[0]}' AND (s.end_date IS NULL OR s.end_date >= '${q3[0]}')) AS active_start,
         count(*) FILTER (WHERE s.end_date >= '${q3[0]}' AND s.end_date < '${q3[1]}' AND s.start_date < '${q3[0]}') AS churned
  FROM subscriptions s JOIN customers c USING (customer_id) GROUP BY 1 ORDER BY 1`);
const rate = (rows) => rows.map((r) => ({ ...r, churn_rate: r.active_start ? Math.round((r.churned / r.active_start) * 1000) / 1000 : null }));
truth.churn.by_channel = rate(await churnBy('c.acquisition_channel'));
truth.churn.by_plan = rate(await churnBy("c.country || ' ' || s.plan"));
truth.churn.by_country = rate(await churnBy('c.country'));
truth.churn.reasons_q3 = await q(`SELECT cancel_reason AS reason, count(*) AS n FROM subscriptions WHERE end_date >= '${q3[0]}' AND end_date < '${q3[1]}' GROUP BY 1 ORDER BY 2 DESC`);
truth.churn.summerfresh = (await q(`
  SELECT count(*) AS cohort, count(*) FILTER (WHERE s.end_date IS NOT NULL) AS churned FROM subscriptions s JOIN customers c USING (customer_id)
  WHERE c.acquisition_campaign_id = ${campaigns.get('SUMMERFRESH').id}`))[0];
truth.churn.summerfresh_campaign_id = campaigns.get('SUMMERFRESH').id;
fs.writeFileSync(path.join(ROOT, 'src', 'lib', 'content', 'truth.json'), JSON.stringify(truth, null, 2));
fs.rmSync(TMP, { recursive: true, force: true });

const p3 = truth.periods.q3_2026, p2 = truth.periods.q2_2026, py = truth.periods.q3_2025;
console.log('tables:', manifest.tables.map((t) => `${t.name}=${t.rows} (${(t.bytes / 1e6).toFixed(2)}MB)`).join(', '));
console.log(`Q3-26 net revenue ILS ${p3.revenue_net_ils} | orders ${p3.orders} | AOV ${p3.aov_ils} | active ${p3.active_subs_end} | churn ${p3.churn_rate}`);
console.log(`Q2-26 ${p2.revenue_net_ils} (QoQ ${((p3.revenue_net_ils / p2.revenue_net_ils - 1) * 100).toFixed(1)}%) | Q3-25 ${py.revenue_net_ils} (YoY ${((p3.revenue_net_ils / py.revenue_net_ils - 1) * 100).toFixed(1)}%)`);
console.log('duplicates:', truth.duplicates, '| no-fx error:', ((p3.variants.dup0_fx0_canc0_net.revenue / p3.revenue_net_ils - 1) * 100).toFixed(1) + '%');
console.log('signups weekend:', truth.signups.weekend);
console.log('churn by channel:', truth.churn.by_channel.map((r) => `${r.segment}:${r.churn_rate}`).join(' '));
console.log('churn by plan:', truth.churn.by_plan.map((r) => `${r.segment}:${r.churn_rate}`).join(' '));
console.log('reasons:', truth.churn.reasons_q3.map((r) => `${r.reason}:${r.n}`).join(' '), '| summerfresh', truth.churn.summerfresh);
