// The browser's side of the AI assistant. The server makes one model call per step and runs the
// tools that touch the workspace. This file keeps the transcript of the question being worked on,
// runs the SQL the assistant asks for (the warehouse lives in the browser), and shows progress.
import type { Artifact, Deck, SavedQuery } from '../shared/types';
import { runQuery } from './duck';
import { useSim, type AgentStepView } from './store';

interface ToolResult { type: 'tool_result'; tool_use_id: string; content: string; is_error?: boolean }
/** Must match MAX_STEPS on the server. */
const MAX_STEPS = 24;
export const MAX_IMAGES = 3;
interface ClientCall { id: string; name: 'run_sql'; input: { sql: string; purpose: string; save_as?: string } }
interface StepRes { done: boolean; reply?: string; assistant?: unknown[]; results: ToolResult[]; clientCalls: ClientCall[]; steps: AgentStepView[]; decks: Deck[]; artifacts: Artifact[] }
type Turn = { role: 'user' | 'assistant'; content: unknown };
/** An image the student pasted, ready to send. */
export interface Picture { url: string; mediaType: string; data: string }

const RESULT_CHARS = 7000;
const PII_COLUMN = /^(first_name|last_name|email|phone)$/i;
const json = (v: unknown) => JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? Number(x) : x));

/** Shrinks a pasted or dropped image so it is quick to send: at most 1400px on the long side, JPEG. */
export async function toPicture(file: Blob): Promise<Picture> {
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => fail(new Error('That file is not an image I can read.')); i.src = src; });
    for (const [side, quality] of [[1400, 0.85], [1100, 0.7], [800, 0.6]] as const) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext('2d')!;
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      const url = c.toDataURL('image/jpeg', quality), data = url.slice(url.indexOf(',') + 1);
      if (data.length <= 600_000) return { url, mediaType: 'image/jpeg', data };
    }
    throw new Error('That image is too large to send.');
  } finally { URL.revokeObjectURL(src); }
}

async function runSql(call: ClientCall): Promise<{ result: ToolResult; step: AgentStepView }> {
  const { sql, purpose, save_as } = call.input;
  const { run, logEvent } = useSim.getState();
  const done = (content: string, step: Partial<AgentStepView>, is_error = false) => ({
    result: { type: 'tool_result' as const, tool_use_id: call.id, content, ...(is_error ? { is_error } : {}) },
    step: { tool: 'run_sql', label: purpose, ok: !is_error, sql, ...step },
  });
  try {
    const res = await runQuery(sql, run?.sim.clockMin);
    const blocked = res.columns.filter((c) => PII_COLUMN.test(c));
    if (blocked.length) {
      logEvent('query_run', { sql, by: 'assistant', error: 'blocked: personal data' });
      return done(`Blocked by the privacy policy: the result contains personal data (${blocked.join(', ')}). Select only the columns you need, and use aggregates or customer_id.`, { detail: 'Blocked: personal data' }, true);
    }
    logEvent('query_run', { sql, by: 'assistant', rowCount: res.rowCount, ms: res.ms });
    let saved: SavedQuery | null = null, saveNote = '';
    if (save_as) {
      try {
        saved = (await useSim.getState().call<{ query: SavedQuery }>('query.save', { name: save_as, sql, columns: res.columns, rows: res.rows.slice(0, 200), rowCount: res.rowCount, by: 'assistant' })).query;
        useSim.setState({ queries: [...useSim.getState().queries, saved] });
      } catch (e) { saveNote = `The result could not be saved: ${e instanceof Error ? e.message : 'unknown error'}`; }
    }
    // Send back as many rows as fit.
    let n = Math.min(res.rows.length, 40), content = '';
    for (; n >= 0; n = n > 4 ? Math.floor(n / 2) : n - 1) {
      content = json({ columns: res.columns, row_count: res.rowCount, rows: res.rows.slice(0, n), ...(n < res.rowCount ? { note: `Only the first ${n} of ${res.rowCount} rows are shown.` } : {}), ...(saved ? { saved_query_id: saved.id, saved_as: saved.name } : {}), ...(saveNote ? { save_error: saveNote } : {}) });
      if (content.length <= RESULT_CHARS) break;
    }
    return done(content, { detail: `${res.rowCount.toLocaleString('en-US')} row${res.rowCount === 1 ? '' : 's'}${saved ? ` · saved as "${saved.name}"` : ''}`, ...(saved ? { artifact: { kind: 'query' as const, id: saved.id, title: saved.name } } : {}) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Query failed';
    logEvent('query_run', { sql, by: 'assistant', error: msg.slice(0, 300) });
    return done(`SQL error: ${msg.slice(0, 1500)}`, { detail: msg.split('\n')[0].slice(0, 120) }, true);
  }
}

let stopRequested = false;
export const stopAssistant = () => { stopRequested = true; };

/** Works on one question until the assistant answers, fails or is stopped. */
export async function askAssistant(question: string, pictures: Picture[] = []) {
  const s0 = useSim.getState();
  if (s0.aiWork) return;
  stopRequested = false;
  // Earlier questions travel as plain text, with a note on what the assistant did then.
  const turns: Turn[] = s0.aiChat.slice(-12).map((m) => ({
    role: m.role,
    content: m.role === 'assistant'
      ? (m.steps?.length ? `${m.text}\n\n(What I did for that answer: ${m.steps.filter((x) => x.ok).map((x) => x.label + (x.detail ? ` [${x.detail}]` : '') + (x.artifact ? ` [${x.artifact.kind} id ${x.artifact.id}]` : '')).join('; ')})` : m.text)
      : (m.images?.length || m.imageCount ? `${m.text}\n\n(I attached ${m.images?.length ?? m.imageCount} image(s) to this message. They are no longer shown.)` : m.text),
  }));
  turns.push({ role: 'user', content: pictures.length ? [...pictures.map((p) => ({ type: 'image', source: { type: 'base64', media_type: p.mediaType, data: p.data } })), { type: 'text', text: question }] : question });
  const steps: AgentStepView[] = [];
  const show = () => useSim.setState({ aiWork: { steps: [...steps] } });
  useSim.setState({ aiChat: [...s0.aiChat, { role: 'user', text: question, ...(pictures.length ? { images: pictures.map((p) => p.url) } : {}) }] });
  show();
  const finish = (text: string) => useSim.setState({ aiWork: null, aiChat: [...useSim.getState().aiChat, { role: 'assistant', text, steps: [...steps] }] });

  try {
    for (let i = 0; ; i++) {
      const res = await useSim.getState().call<StepRes>('ai.step', { messages: turns, first: i === 0, ...(i === 0 ? { question, images: pictures.length } : {}) });
      steps.push(...res.steps);
      const st = useSim.getState();
      if (res.decks?.length) { const ids = new Set(res.decks.map((d) => d.id)); useSim.setState({ decks: [...st.decks.filter((d) => !ids.has(d.id)), ...res.decks] }); }
      if (res.artifacts?.length) { const ids = new Set(res.artifacts.map((a) => a.id)); useSim.setState({ artifacts: [...st.artifacts.filter((a) => !ids.has(a.id)), ...res.artifacts] }); }
      show();
      if (res.done) return finish(res.reply ?? '');
      turns.push({ role: 'assistant', content: res.assistant });
      const results: unknown[] = [...res.results];
      for (const c of res.clientCalls) {
        const out = await runSql(c);
        results.push(out.result);
        steps.push(out.step);
        show();
      }
      // Tell the assistant when it is running out of rounds, so it wraps up instead of being cut off.
      const left = MAX_STEPS - 1 - (i + 1);
      if (left <= 3) results.push({ type: 'text', text: left > 0 ? `(Workspace note: ${left} round${left === 1 ? '' : 's'} of actions left for this question. Finish what was asked for now.)` : '(Workspace note: no actions left for this question. Answer now with what you have, and say what is left to do.)' });
      turns.push({ role: 'user', content: results });
      if (stopRequested) return finish('Stopped. What I did so far is listed above. Ask again to continue.');
    }
  } catch (e) {
    finish(`Sorry, that did not work: ${e instanceof Error ? e.message : 'unknown error'}`);
  }
}
