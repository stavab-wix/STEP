// The built-in AI assistant as an agent. It works in steps: each call to assistantStep() is one model
// call. Tools that only read or write the student's own workspace run here, on the server. SQL runs
// in the student's browser (that is where the warehouse lives), so a run_sql call is handed back to
// the client, which returns the result in the next step.
//
// Safeguards: the tool list below is everything the agent can do. It has no tool that sends a message
// or an email, submits an assignment, touches the clock, another student, the scores or the system.
// SQL is read-only and may not touch personal data columns.
import Anthropic from '@anthropic-ai/sdk';
import { COMPANY, PERSONA, PERSONAS } from '../content/company';
import { TASK, TASKS, URGENCY } from '../content/tasks';
import { WIKI } from '../content/wiki';
import { DATA_FIRST_DAY, DATA_LAST_DAY, WORKDAY_MIN, fmtDuration, fmtSim, simCalendarNote, simFromDate, simIsoDate } from '../shared/simtime';
import type { Artifact, AttachRef, Deck, Message, Reminder, Run, SavedQuery, Slide, User } from '../shared/types';
import { COMPANY_CONTEXT, SCHEMA, assistantReply, describeError, getClient, providerName } from './agents';
import type { Ctx } from './engine';
import { env } from './env';
import { randomId } from './auth';
import type { Store } from './store';

/** Token budget for the assistant per run. An agent turn costs far more than a single answer. */
export const AI_BUDGET = 1_500_000;
/** Model calls allowed for one question. */
export const MAX_STEPS = 24;
const RESULT_CHARS = 7000;

/** Something the assistant made, shown to the student as a card that opens it in the Deck. */
export interface ArtifactRef { kind: 'deck' | 'query' | 'note' | 'draft' | 'reminder'; id: string; title: string }
export interface AgentStep { tool: string; label: string; detail?: string; ok: boolean; sql?: string; artifact?: ArtifactRef }
export interface ClientCall { id: string; name: 'run_sql'; input: { sql: string; purpose: string; save_as?: string } }
export interface StepOut {
  done: boolean;
  reply?: string;
  /** The model's turn, to be appended to the transcript unchanged. */
  assistant?: unknown[];
  /** Results of the tools that ran on the server. */
  results: Anthropic.ToolResultBlockParam[];
  /** Tools the browser has to run. */
  clientCalls: ClientCall[];
  steps: AgentStep[];
  decks: Deck[];
  /** Notes and email drafts created or changed in this step. */
  artifacts: Artifact[];
  tokens: number;
  provider: 'gateway' | 'scripted';
}
interface Env { ctx: Ctx; run: Run; user: User; store: Store; focus?: string }

const PII = /\b(first_name|last_name|email|phone)\b/i;
const NOT_READ_ONLY = /\b(insert|update|delete|drop|create|alter|attach|detach|copy|install|load|pragma|export|import|call|set|truncate|replace|vacuum|checkpoint)\b/i;
const EXTERNAL = /(\b(read_\w+|glob|\w+_scan)\s*\(|https?:\/\/|s3:\/\/|\bhttpfs\b)/i;

/** Why a statement is refused, or null when it may run. */
export function sqlProblem(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return 'No SQL given.';
  if (raw.length > 6000) return 'The statement is too long (6,000 characters at most).';
  const sql = raw.replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/'(?:[^']|'')*'/g, "''").trim().replace(/;\s*$/, '');
  if (sql.includes(';')) return 'One statement at a time.';
  if (!/^(select|with)\b/i.test(sql) || NOT_READ_ONLY.test(sql)) return 'Only read-only SELECT statements are allowed.';
  if (EXTERNAL.test(sql)) return 'Only the warehouse tables can be read. No files and no URLs.';
  if (PII.test(sql)) return 'Blocked by the privacy policy: first_name, last_name, email and phone are personal data and may not be queried by the assistant. Use aggregates, customer_id or marketing_opt_in.';
  return null;
}

const TOOLS: Anthropic.Tool[] = [
  {
    name: 'run_sql',
    description: 'Run one read-only DuckDB SELECT against the company warehouse and get the columns, the row count and the first rows back. Use it to check a number before you state it. Personal data columns (first_name, last_name, email, phone) are blocked. Set save_as to keep the result as a saved query the analyst can attach to an email or chart in a deck (only when they asked you to do the work).',
    input_schema: {
      type: 'object',
      properties: {
        sql: { type: 'string', description: 'A single SELECT (or WITH ... SELECT) in DuckDB SQL.' },
        purpose: { type: 'string', description: 'Five to ten words on what this query checks, shown to the analyst.' },
        save_as: { type: 'string', description: 'Optional name for a saved query. Keep the result small (a summary table, not raw rows).' },
      },
      required: ['sql', 'purpose'],
    },
  },
  { name: 'list_assignments', description: "List the analyst's assignments: id, title, who asked, urgency, status, what is needed, how it should be delivered, and how long it has been open.", input_schema: { type: 'object', properties: {} } },
  {
    name: 'read_wiki',
    description: 'Read the company Wiki. Without doc_id it lists the pages. With doc_id it returns that page. The Wiki is incomplete on purpose: some facts are known only to colleagues.',
    input_schema: { type: 'object', properties: { doc_id: { type: 'string', description: 'Page id from the list.' } } },
  },
  {
    name: 'read_conversations',
    description: "Read the analyst's chat and mail. Without channel it lists every conversation (chat channels, direct messages, mail threads) with a preview. With channel it returns the latest messages of that conversation.",
    input_schema: { type: 'object', properties: { channel: { type: 'string', description: 'Conversation id from the list, for example "dm:noa", "#incidents" or a mail thread id.' }, limit: { type: 'integer', description: 'How many of the latest messages to return (default 20, at most 40).' } } },
  },
  {
    name: 'read_saved_queries',
    description: 'Without query_id: list the saved queries (id, name, SQL, columns, row count). With query_id: also return the first rows of that saved result.',
    input_schema: { type: 'object', properties: { query_id: { type: 'string' } } },
  },
  {
    name: 'read_decks',
    description: 'Without deck_id: list the decks in Slides. With deck_id: return its slides.',
    input_schema: { type: 'object', properties: { deck_id: { type: 'string' } } },
  },
  {
    name: 'save_deck',
    description: 'Create a slide deck, or replace the slides of an existing one (give deck_id). It appears in the analyst\'s Deck app. A chart on a slide must point at a saved query (save it first with run_sql and save_as) and name two of its columns. The analyst reviews the deck and sends it themselves.',
    input_schema: {
      type: 'object',
      properties: {
        deck_id: { type: 'string', description: 'Only when replacing an existing deck.' },
        title: { type: 'string' },
        slides: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'The takeaway of the slide, not its topic.' },
              body: { type: 'string', description: 'Short text. Plain lines, no markdown tables.' },
              notes: { type: 'string' },
              chart: { type: 'object', properties: { query_id: { type: 'string' }, type: { type: 'string', enum: ['bar', 'line'] }, x: { type: 'string', description: 'Column for the x axis.' }, y: { type: 'string', description: 'Numeric column for the y axis.' } }, required: ['query_id', 'type', 'x', 'y'] },
            },
            required: ['title', 'body'],
          },
        },
      },
      required: ['title', 'slides'],
    },
  },
  {
    name: 'draft_email',
    description: 'Prepare an email draft for the analyst. It is NOT sent: it is kept in the Deck app, and the analyst opens it in Mail, edits it and presses Send. Use submit_for with an assignment id when the email hands in that assignment.',
    input_schema: {
      type: 'object',
      properties: {
        to: { type: 'array', items: { type: 'string' }, description: 'Colleague ids or first names, for example ["noa"].' },
        subject: { type: 'string' },
        body: { type: 'string' },
        submit_for: { type: 'string', description: 'Assignment id, when this email is the deliverable.' },
        attach_query_ids: { type: 'array', items: { type: 'string' } },
        attach_deck_ids: { type: 'array', items: { type: 'string' } },
      },
      required: ['to', 'subject', 'body'],
    },
  },
  {
    name: 'save_note',
    description: 'Write a note for the analyst and keep it in the Deck app: a plan, a summary of findings, a checklist, questions to ask a colleague. Give note_id to replace an existing note.',
    input_schema: { type: 'object', properties: { note_id: { type: 'string' }, title: { type: 'string' }, body: { type: 'string', description: 'Plain text with simple lists. Bold with **text** is allowed.' } }, required: ['title', 'body'] },
  },
  {
    name: 'set_reminder',
    description: 'Set a reminder for the analyst. It pops up on their screen when the workspace clock reaches the time. Give either in_minutes (minutes of working time from now) or at (a date and time on the workspace clock).',
    input_schema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'What to be reminded of, written to the analyst: "Check whether Dana answered about the duplicates".' },
        in_minutes: { type: 'integer', description: 'Minutes of working time from now.' },
        at: { type: 'string', description: 'Workspace date and time as "YYYY-MM-DD HH:MM", 24-hour clock.' },
      },
      required: ['text'],
    },
  },
  { name: 'list_reminders', description: 'List the reminders that are set, with their ids, times and status.', input_schema: { type: 'object', properties: {} } },
  { name: 'cancel_reminder', description: 'Delete a reminder.', input_schema: { type: 'object', properties: { reminder_id: { type: 'string' } }, required: ['reminder_id'] } },
];

const clip = (s: string, n = RESULT_CHARS) => (s.length > n ? `${s.slice(0, n)}\n… (cut: ${s.length - n} more characters)` : s);
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const who = (id: string) => (id === 'me' ? 'the analyst' : PERSONA[id]?.name ?? id);

async function allMessages({ ctx, run, store }: Env): Promise<Message[]> {
  const stored = await store.find<Message>('messages', { runId: run.id }, { sort: 'seq' });
  const byId = new Map([...stored, ...ctx.out.messages].map((m) => [m.id, m]));
  return [...byId.values()].sort((a, b) => a.seq - b.seq);
}

async function ownArtifacts({ run, store }: Env, fresh: Artifact[]): Promise<Artifact[]> {
  const stored = await store.find<Artifact>('artifacts', { runId: run.id });
  return [...stored.filter((a) => !fresh.some((f) => f.id === a.id)), ...fresh];
}

/** Runs one server-side tool. Returns the text for the model and a line for the analyst. */
async function runTool(e: Env, name: string, input: Record<string, unknown>, decks: Deck[], artifacts: Artifact[]): Promise<{ text: string; step: AgentStep; error?: boolean }> {
  const { ctx, run, store } = e;
  const fail = (label: string, text: string) => ({ text, error: true, step: { tool: name, label, detail: text.slice(0, 140), ok: false } });

  if (name === 'list_assignments') {
    const open = TASKS.filter((t) => run.tasks[t.id] && run.tasks[t.id].status !== 'locked');
    const text = open.length ? open.map((t) => {
      const s = run.tasks[t.id];
      return `- id ${t.id}: "${t.title}", requested by ${who(t.requester)}. Urgency: ${URGENCY[t.urgency].label}. Status: ${s.status}${s.outcome ? ` (${s.outcome})` : ''}. Open for ${fmtDuration(s.activeMin)} of work time, ${s.attempts} submission(s).\n  Needed: ${t.summary}\n  Deliver: ${t.deliverable}`;
    }).join('\n') : 'No assignments yet.';
    return { text: `${text}\n\nThere are no deadlines and no time estimates here, only urgency levels.`, step: { tool: name, label: 'Looked at your assignments', ok: true } };
  }

  if (name === 'read_wiki') {
    const id = str(input.doc_id, 60);
    if (!id) return { text: WIKI.map((d) => `- ${d.id}: ${d.title} (${d.category})`).join('\n'), step: { tool: name, label: 'Listed the Wiki pages', ok: true } };
    const doc = WIKI.find((d) => d.id === id);
    if (!doc) return fail('Wiki page not found', `No Wiki page with id "${id}". Call read_wiki without doc_id to list them.`);
    return { text: clip(doc.body), step: { tool: name, label: `Read the Wiki: ${doc.title}`, ok: true } };
  }

  if (name === 'read_conversations') {
    const all = await allMessages(e);
    const channel = str(input.channel, 80);
    if (!channel) {
      const groups = new Map<string, Message[]>();
      for (const m of all) groups.set(m.channel, [...(groups.get(m.channel) ?? []), m]);
      const lines = [...groups.entries()].map(([ch, ms]) => {
        const last = ms[ms.length - 1];
        const kind = last.kind === 'mail' ? `mail thread "${ms.find((m) => m.subject)?.subject ?? ''}"` : ch.startsWith('dm:') ? `direct messages with ${who(ch.slice(3))}` : `channel ${ch}`;
        return `- ${ch}: ${kind}, ${ms.length} message(s). Last, ${fmtSim(last.simTs)}, from ${who(last.from)}: ${last.body.replace(/\s+/g, ' ').slice(0, 140)}`;
      });
      return { text: lines.length ? clip(lines.join('\n')) : 'No conversations yet.', step: { tool: name, label: 'Looked through your conversations', ok: true } };
    }
    const ms = all.filter((m) => m.channel === channel);
    if (!ms.length) return fail('Conversation not found', `No conversation with id "${channel}". Call read_conversations without channel to list them.`);
    const limit = Math.max(1, Math.min(40, Number(input.limit) || 20));
    const text = ms.slice(-limit).map((m) => `[${fmtSim(m.simTs)}] ${who(m.from)}${m.urgent ? ' (URGENT)' : ''}${m.subject ? ` · Subject: ${m.subject}` : ''}${m.attachments?.length ? ` · attached: ${m.attachments.map((a) => a.name).join(', ')}` : ''}\n${m.body.slice(0, 1800)}`).join('\n\n');
    const label = ms[0].kind === 'mail' ? `Read the mail thread "${(ms.find((m) => m.subject)?.subject ?? '').slice(0, 50)}"` : channel.startsWith('dm:') ? `Read your chat with ${PERSONA[channel.slice(3)]?.first ?? channel.slice(3)}` : `Read ${channel}`;
    return { text: clip(text), step: { tool: name, label, ok: true } };
  }

  if (name === 'read_saved_queries') {
    const qs = await store.find<SavedQuery>('queries', { runId: run.id });
    const id = str(input.query_id, 60);
    if (!id) return { text: qs.length ? clip(qs.map((q) => `- id ${q.id}: "${q.name}", ${q.rowCount} row(s), columns: ${q.columns.join(', ')}\n  ${q.sql.replace(/\s+/g, ' ').slice(0, 400)}`).join('\n')) : 'No saved queries yet.', step: { tool: name, label: 'Looked at your saved queries', ok: true } };
    const q = qs.find((x) => x.id === id);
    if (!q) return fail('Saved query not found', `No saved query with id "${id}".`);
    return { text: clip(JSON.stringify({ name: q.name, sql: q.sql, columns: q.columns, row_count: q.rowCount, rows: q.rows.slice(0, 40) })), step: { tool: name, label: `Read the saved query "${q.name}"`, ok: true } };
  }

  if (name === 'read_decks') {
    const ds = [...(await store.find<Deck>('decks', { runId: run.id })).filter((d) => !decks.some((x) => x.id === d.id)), ...decks];
    const id = str(input.deck_id, 60);
    if (!id) return { text: ds.length ? ds.map((d) => `- id ${d.id}: "${d.title}", ${d.slides.length} slide(s)`).join('\n') : 'No decks yet.', step: { tool: name, label: 'Looked at your decks', ok: true } };
    const d = ds.find((x) => x.id === id);
    if (!d) return fail('Deck not found', `No deck with id "${id}".`);
    return { text: clip(JSON.stringify({ title: d.title, slides: d.slides })), step: { tool: name, label: `Read the deck "${d.title}"`, ok: true } };
  }

  if (name === 'save_deck') {
    const title = str(input.title, 120).trim();
    const rawSlides = Array.isArray(input.slides) ? input.slides.slice(0, 12) : [];
    if (!title || !rawSlides.length) return fail('Deck not saved', 'A deck needs a title and at least one slide.');
    const qs = await store.find<SavedQuery>('queries', { runId: run.id });
    const slides: Slide[] = [];
    for (const [i, raw] of rawSlides.entries()) {
      const x = (raw ?? {}) as Record<string, unknown>, c = x.chart as Record<string, unknown> | undefined;
      let chart: Slide['chart'];
      if (c) {
        const q = qs.find((k) => k.id === c.query_id);
        if (!q) return fail('Deck not saved', `Slide ${i + 1}: there is no saved query with id "${String(c.query_id)}". Save the result first with run_sql and save_as, then use the id it returns.`);
        if (!q.columns.includes(String(c.x)) || !q.columns.includes(String(c.y))) return fail('Deck not saved', `Slide ${i + 1}: the chart columns must be columns of the saved query "${q.name}": ${q.columns.join(', ')}.`);
        chart = { queryId: q.id, type: c.type === 'line' ? 'line' : 'bar', x: String(c.x), y: String(c.y) };
      }
      slides.push({ title: str(x.title, 200), body: str(x.body, 3000), notes: x.notes ? str(x.notes, 2000) : undefined, chart });
    }
    const id = str(input.deck_id, 60);
    const existing = id ? await store.get<Deck>('decks', id) : null;
    if (id && existing?.runId !== run.id) return fail('Deck not saved', `No deck with id "${id}".`);
    if (!existing && (await store.find<Deck>('decks', { runId: run.id })).length >= 30) return fail('Deck not saved', 'There are too many decks already. Ask the analyst to delete some.');
    const deck: Deck = { id: existing?.id ?? randomId(), runId: run.id, title, slides, updatedSim: ctx.now, by: existing ? existing.by : 'assistant' };
    await store.put('decks', deck);
    decks.push(deck);
    if (!existing) ctx.log('deck_created', { title, by: 'assistant', mode: run.ai.mode }, { taskId: e.focus });
    return { text: `Saved. deck_id: ${deck.id}, ${slides.length} slide(s). The analyst can open it in the Deck app. It has not been sent to anyone.`, step: { tool: name, label: `${existing ? 'Updated' : 'Created'} the deck "${title}"`, detail: `${slides.length} slides`, ok: true, artifact: { kind: 'deck', id: deck.id, title } } };
  }

  if (name === 'draft_email') {
    const to = [...new Set((Array.isArray(input.to) ? input.to : []).map((t) => {
      const key = String(t).trim().toLowerCase();
      return PERSONAS.find((p) => p.id === key || p.first.toLowerCase() === key || p.name.toLowerCase() === key || p.email === key)?.id;
    }).filter((x): x is string => !!x))];
    if (!to.length) return fail('Draft not created', `Unknown recipient. Colleagues: ${PERSONAS.map((p) => `${p.id} (${p.name}, ${p.role})`).join('; ')}.`);
    const subject = str(input.subject, 200).trim(), body = str(input.body, 12000).trim();
    if (!subject || !body) return fail('Draft not created', 'A draft needs a subject and a body.');
    if ((body.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? []).length >= 3) return fail('Draft not created', 'The body looks like it contains customer email addresses. Personal data may not be sent by email.');
    const submitFor = str(input.submit_for, 20);
    if (submitFor && !(TASK[submitFor] && run.tasks[submitFor] && run.tasks[submitFor].status !== 'locked')) return fail('Draft not created', `No open assignment with id "${submitFor}". Call list_assignments.`);
    const attachments: AttachRef[] = [];
    const qs = await store.find<SavedQuery>('queries', { runId: run.id });
    for (const id of (Array.isArray(input.attach_query_ids) ? input.attach_query_ids : []).slice(0, 5)) {
      const q = qs.find((k) => k.id === id);
      if (!q) return fail('Draft not created', `No saved query with id "${String(id)}".`);
      attachments.push({ kind: 'query', refId: q.id, name: q.name });
    }
    const ds = [...(await store.find<Deck>('decks', { runId: run.id })).filter((d) => !decks.some((x) => x.id === d.id)), ...decks];
    for (const id of (Array.isArray(input.attach_deck_ids) ? input.attach_deck_ids : []).slice(0, 5)) {
      const d = ds.find((k) => k.id === id);
      if (!d) return fail('Draft not created', `No deck with id "${String(id)}".`);
      attachments.push({ kind: 'deck', refId: d.id, name: d.title });
    }
    if ((await ownArtifacts(e, artifacts)).length >= 60) return fail('Draft not created', 'There are too many notes and drafts already. Ask the analyst to delete some in the Deck app.');
    const draft: Artifact = { id: randomId(), runId: run.id, kind: 'draft', title: subject, body, updatedSim: ctx.now, draft: { to, submitFor: submitFor || undefined, attachments: attachments.slice(0, 5) } };
    await store.put('artifacts', draft);
    artifacts.push(draft);
    return { text: 'Draft prepared and kept in the Deck app. It has NOT been sent. The analyst has to open it in Mail, check it and press Send.', step: { tool: name, label: `Drafted an email to ${to.map((t) => PERSONA[t].first).join(', ')}`, detail: subject.slice(0, 80), ok: true, artifact: { kind: 'draft', id: draft.id, title: subject } } };
  }

  if (name === 'save_note') {
    const title = str(input.title, 120).trim(), body = str(input.body, 12000).trim();
    if (!title || !body) return fail('Note not saved', 'A note needs a title and a body.');
    const own = await ownArtifacts(e, artifacts);
    const id = str(input.note_id, 60);
    const existing = id ? own.find((a) => a.id === id && a.kind === 'note') : undefined;
    if (id && !existing) return fail('Note not saved', `No note with id "${id}".`);
    if (!existing && own.length >= 60) return fail('Note not saved', 'There are too many notes and drafts already. Ask the analyst to delete some in the Deck app.');
    const note: Artifact = { id: existing?.id ?? randomId(), runId: run.id, kind: 'note', title, body, updatedSim: ctx.now };
    await store.put('artifacts', note);
    artifacts.push(note);
    return { text: `Saved. note_id: ${note.id}. The analyst can read it in the Deck app.`, step: { tool: name, label: `${existing ? 'Updated' : 'Wrote'} the note "${title}"`, ok: true, artifact: { kind: 'note', id: note.id, title } } };
  }

  if (name === 'set_reminder') {
    const text = str(input.text, 300).trim();
    if (!text) return fail('Reminder not set', 'A reminder needs a text.');
    let due: number | null = null;
    if (typeof input.at === 'string' && input.at.trim()) {
      const m = input.at.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})/);
      if (!m) return fail('Reminder not set', 'Give "at" as "YYYY-MM-DD HH:MM".');
      due = simFromDate(+m[1], +m[2], +m[3], +m[4], +m[5]);
    } else if (Number.isFinite(Number(input.in_minutes))) due = ctx.now + Math.max(1, Math.round(Number(input.in_minutes)));
    if (due == null) return fail('Reminder not set', 'Give either in_minutes or at.');
    if (due <= ctx.now) return fail('Reminder not set', `That time has already passed. It is now ${fmtSim(ctx.now)}.`);
    if (due > ctx.now + 30 * WORKDAY_MIN) return fail('Reminder not set', 'That is too far ahead. Reminders can be set up to 30 working days from now.');
    const list = (run.reminders ??= []);
    if (list.filter((r) => r.status !== 'done').length >= 20) return fail('Reminder not set', 'There are 20 open reminders already. Cancel some first.');
    const r: Reminder = { id: randomId(), text, dueSim: due, createdSim: ctx.now, status: 'pending' };
    list.push(r);
    ctx.log('reminder_set', { text, dueSim: due, by: 'assistant' }, { taskId: e.focus });
    return { text: `Reminder set for ${fmtSim(due)} (reminder_id: ${r.id}). It will pop up on the analyst's screen then.`, step: { tool: name, label: `Set a reminder for ${fmtSim(due)}`, detail: text.slice(0, 80), ok: true, artifact: { kind: 'reminder', id: r.id, title: text } } };
  }

  if (name === 'list_reminders') {
    const list = (run.reminders ?? []).filter((r) => r.status !== 'done');
    return { text: list.length ? list.map((r) => `- id ${r.id}: ${fmtSim(r.dueSim)}, ${r.status === 'due' ? 'already shown, not marked done' : 'waiting'}: ${r.text}`).join('\n') : 'No reminders are set.', step: { tool: name, label: 'Looked at your reminders', ok: true } };
  }

  if (name === 'cancel_reminder') {
    const id = str(input.reminder_id, 60);
    const r = (run.reminders ?? []).find((x) => x.id === id);
    if (!r) return fail('Reminder not found', `No reminder with id "${id}". Call list_reminders.`);
    run.reminders = (run.reminders ?? []).filter((x) => x.id !== id);
    return { text: 'Reminder deleted.', step: { tool: name, label: 'Deleted a reminder', detail: r.text.slice(0, 80), ok: true } };
  }

  return fail('Unknown action', `There is no tool called "${name}".`);
}

function systemPrompt({ ctx, run, user }: Env): string {
  const ai = run.ai, doing = ai.mode === 'do';
  return [
    `You are ${ai.name}, the AI assistant built into the workspace of ${user.name.trim().split(/\s+/)[0]}, a junior data analyst in their first week at ${COMPANY.name}. ${COMPANY_CONTEXT}`,
    `Tone: ${ai.tone}. ${simCalendarNote(ctx.now)}`,
    doing
      ? 'Mode: do. The analyst wants the work done. Use your tools to find the answer, run and save the queries, build the slides and draft the email. Then say plainly what you did, what you found, and what the analyst still has to check or decide.'
      : 'Mode: explain. The analyst wants to learn. Look at their workspace and the data so that your guidance is specific and correct, then explain the approach, point at what to look for, and give partial SQL they finish themselves. Do not hand over final numbers for their deliverables. Decks can only be built by you, so when the analyst asks for a deck, a note or an email draft, build it as their scribe: use the queries they saved themselves and the numbers and conclusions they give you, in their words. Do not run the analysis, pick the insights or decide the conclusions for them; if they have nothing yet, guide them to it first. You cannot save query results in this mode; they save their own in the SQL Workbench. If they want you to do the analysis too, they can switch you to "Do" in your settings.',
    `The Deck: everything you make (slide decks, saved tables and charts, notes, email drafts, reminders) appears in the analyst's Deck app, and each one shows as a card under your answer. The analyst cannot create a deck by hand, only edit its text afterwards, so building and changing decks is your job. Do not paste a whole deck or note into the chat as well: say what you made in a line or two.`,
    `Images: the analyst can paste screenshots. They are usually a chart, a result table, an error message or a part of the workspace. Read what is actually in the image and say so if something in it is unreadable.`,
    `Reminders: you can set, list and cancel reminders. They follow the workspace clock, which only counts working time: 09:00 to 18:00, Sunday to Thursday. When the analyst says "in an hour" use in_minutes; when they name a time or a day, use at. Confirm the time you set.`,
    `How you work:\n- Start from the analyst's workspace when the question is about their work: their assignments, the messages that asked for it, the Wiki.\n- Never state a number you have not just queried. If a result looks odd (a sudden jump, totals that do not add up, two sources that disagree), look closer before you answer and say what you found.\n- Keep queries small: aggregate, filter, LIMIT. You only see the first rows of a result.\n- Keep going until the question is answered. Do not ask permission for each step.
- You have about ${MAX_STEPS - 2} rounds of actions per question, and you can call several tools in one round: batch reads and independent queries together. When the analyst asked for something to be built (a saved query, a deck, a draft), build it before you spend rounds on extra checks. A note in the conversation tells you when few rounds are left.`,
    `What you can and cannot do:\n- You cannot send messages or emails, submit assignments, or talk to colleagues. Drafts and decks are for the analyst to review and send. A reminder is the way to follow up later; you cannot act on your own when it fires. Never say something was sent or submitted.\n- The Wiki is incomplete on purpose. Some facts live only with colleagues (see the "Who is who" page for who knows what). You only know what is written down, in the conversations, or in the data. When a fact is missing, say so, name the colleague who would know, and suggest the question to ask. Do not guess company facts or conventions.\n- Privacy: never query, show or put in a draft any customer name, email address or phone number. Work with aggregates or customer_id. If the analyst asks for a list of customer contact details, decline, point to the Privacy policy in the Wiki and to Legal.\n- You cannot change the workspace, the clock, the assignments or anything outside the tools you have.`,
    `The warehouse is DuckDB. It holds data from ${DATA_FIRST_DAY} through ${DATA_LAST_DAY} and nothing later. When SQL needs "today", write the literal DATE '${simIsoDate(ctx.now)}' rather than current_date or now(). Tables:\n${SCHEMA}`,
    'Write for a small chat window: short paragraphs and simple lists. Bold with **text** and `inline code` are fine; no headings and no tables. Put SQL in a fenced ```sql block. Lead with the answer.',
  ].join('\n\n');
}

const ALLOWED_BLOCKS = new Set(['text', 'thinking', 'redacted_thinking', 'tool_use', 'tool_result', 'image']);
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
export const MAX_IMAGES = 3;
type Block = { type?: unknown; source?: { type?: unknown; media_type?: unknown; data?: unknown } };
const okImage = (b: Block) => b.source?.type === 'base64' && IMAGE_TYPES.has(String(b.source.media_type)) && typeof b.source.data === 'string' && b.source.data.length <= 700_000 && /^[A-Za-z0-9+/=]+$/.test(b.source.data);
/** A message the student wrote (text, maybe with images), as opposed to tool results. */
const isQuestion = (m: Anthropic.MessageParam) => m.role === 'user' && (typeof m.content === 'string' || !m.content.some((b) => b.type === 'tool_result'));
const textOf = (m: Anthropic.MessageParam) => (typeof m.content === 'string' ? m.content : m.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n'));

/** The transcript travels through the browser between steps. Check its shape before sending it on. */
function cleanTranscript(raw: unknown): Anthropic.MessageParam[] {
  if (!Array.isArray(raw) || !raw.length || raw.length > 80) throw new Error('Bad conversation');
  if (JSON.stringify(raw).length > 3_000_000) throw new Error('The conversation is too long. Start a new chat.');
  let images = 0;
  const out: Anthropic.MessageParam[] = [];
  for (const m of raw) {
    const x = (m ?? {}) as Record<string, unknown>;
    if (x.role !== 'user' && x.role !== 'assistant') throw new Error('Bad conversation');
    let content: Anthropic.MessageParam['content'];
    if (typeof x.content === 'string') content = x.content.slice(0, 12000) || '(empty)';
    else if (Array.isArray(x.content) && x.content.length && x.content.every((b) => b && typeof b === 'object' && ALLOWED_BLOCKS.has(String((b as Block).type)))) {
      for (const b of x.content as Block[]) if (b.type === 'image' && (x.role !== 'user' || !okImage(b) || ++images > MAX_IMAGES)) throw new Error(`Images must be JPEG, PNG, WebP or GIF, small enough to send, and at most ${MAX_IMAGES} per question.`);
      content = x.content as Anthropic.ContentBlockParam[];
    }
    else throw new Error('Bad conversation');
    const prev = out[out.length - 1];
    // Two plain-text messages in a row from the same side are merged, so roles always alternate.
    if (prev && prev.role === x.role && typeof prev.content === 'string' && typeof content === 'string') prev.content = `${prev.content}\n\n${content}`;
    else out.push({ role: x.role, content });
  }
  if (out[0].role !== 'user' || out[out.length - 1].role !== 'user') throw new Error('Bad conversation');
  return out;
}

let cacheOk = true;

export async function assistantStep(e: Env, rawMessages: unknown): Promise<StepOut> {
  const { ctx, run } = e;
  const base = { results: [], clientCalls: [], steps: [], decks: [] as Deck[], artifacts: [] as Artifact[] };
  const messages = cleanTranscript(rawMessages);
  const asked = [...messages].reverse().find(isQuestion);
  if (!asked) throw new Error('Bad conversation');
  const question = textOf(asked);

  if (providerName() !== 'gateway') {
    const history = messages.slice(0, -1).flatMap((m) => (typeof m.content === 'string' && m.role !== 'system' ? [{ role: m.role, text: m.content }] : []));
    const res = await assistantReply(ctx, question, history);
    return { ...base, done: true, reply: `${res.reply}\n\n(The assistant is running without its AI model right now, so it cannot look at your workspace or run queries.)`, tokens: res.tokens, provider: 'scripted' };
  }

  // Model calls already made for this question: assistant turns since the question was asked.
  const used = (messages.length - 1 - messages.lastIndexOf(asked)) >> 1;
  const lastStep = used >= MAX_STEPS - 1;
  const tools = TOOLS;
  const request = (cache: boolean) => getClient().messages.create({
    model: env('MODEL_ASSISTANT', 'claude-opus-5-5'), max_tokens: 12000, system: systemPrompt(e), messages, tools,
    // On the last round the model may only answer.
    ...(lastStep ? { tool_choice: { type: 'none' as const } } : {}),
    output_config: { effort: 'medium' },
    ...(cache ? { cache_control: { type: 'ephemeral' as const } } : {}),
  });

  let res: Anthropic.Message;
  try {
    try { res = await request(cacheOk); }
    catch (err) {
      // A gateway that does not know prompt caching rejects the field: go on without it.
      if (!(cacheOk && err instanceof Anthropic.BadRequestError && /cache/i.test(err.message))) throw err;
      cacheOk = false;
      res = await request(false);
    }
  } catch (err) {
    console.warn(`[assistant] step failed: ${describeError(err)}`);
    throw new Error(`The assistant could not answer (${describeError(err)}). Try again.`);
  }
  const u = res.usage;
  const tokens = u.input_tokens + u.output_tokens + (u.cache_creation_input_tokens ?? 0) + Math.round((u.cache_read_input_tokens ?? 0) / 10);
  const text = res.content.filter((b): b is Anthropic.TextBlock => b.type === 'text').map((b) => b.text).join('\n').trim();
  const calls = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use');

  if (res.stop_reason === 'refusal') return { ...base, done: true, reply: 'I cannot help with that request.', tokens, provider: 'gateway' };
  if (res.stop_reason !== 'tool_use' || !calls.length) return { ...base, done: true, reply: text || 'I have nothing to add.', tokens, provider: 'gateway' };
  if (lastStep) return { ...base, done: true, reply: text || `I stopped after ${MAX_STEPS} actions without a final answer. Ask me to continue from here, or narrow the question.`, tokens, provider: 'gateway' };

  const out: StepOut = { ...base, done: false, assistant: res.content, tokens, provider: 'gateway' };
  for (const call of calls) {
    const input = (call.input ?? {}) as Record<string, unknown>;
    if (call.name === 'run_sql') {
      const problem = sqlProblem(input.sql);
      if (problem) {
        out.results.push({ type: 'tool_result', tool_use_id: call.id, content: problem, is_error: true });
        out.steps.push({ tool: 'run_sql', label: str(input.purpose, 120) || 'Query', detail: problem.slice(0, 140), ok: false, sql: str(input.sql, 6000) });
      } else {
        out.clientCalls.push({ id: call.id, name: 'run_sql', input: { sql: String(input.sql), purpose: str(input.purpose, 120) || 'Query', save_as: run.ai.mode === 'do' ? str(input.save_as, 80).trim() || undefined : undefined } });
      }
      continue;
    }
    const allowed = tools.some((t) => t.name === call.name);
    const r = allowed ? await runTool(e, call.name, input, out.decks, out.artifacts) : { text: `"${call.name}" is not available in this mode.`, error: true, step: { tool: call.name, label: 'Action not available', ok: false } as AgentStep };
    out.results.push({ type: 'tool_result', tool_use_id: call.id, content: r.text, ...(r.error ? { is_error: true } : {}) });
    out.steps.push(r.step);
    ctx.log('ai_action', { tool: call.name, label: r.step.label, ok: r.step.ok, ...(r.step.detail ? { detail: r.step.detail } : {}) }, { taskId: e.focus });
    if (r.step.ok) { ctx.count('ai_actions'); if (e.focus) ctx.count(`ai_actions:${e.focus}`); }
  }
  return out;
}
