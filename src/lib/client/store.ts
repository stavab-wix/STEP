import { create } from 'zustand';
import type { Artifact, Deck, Message, RunPublic, SavedQuery, SkillScore } from '../shared/types';
import { busy, rpc, RpcError } from './api';

export interface PublicUser { id: string; name: string; email: string; cohort: string; tester?: boolean }
export interface PublicStep { id: string; title: string; subtitle: string; wikiDocs: string[]; sections: { heading: string; body: string }[] }
export type AppId = 'huddle' | 'mail' | 'dashboard' | 'sql' | 'slides' | 'wiki' | 'directory' | 'tasks' | 'assistant' | 'clock' | 'report';
export interface Win { id: AppId; x: number; y: number; w: number; h: number; z: number; max: boolean }
export interface Toast { id: string; app: AppId; title: string; body: string; urgent?: boolean; channel?: string; open?: DeckItem }
/** Something kept in the Deck app. */
export interface DeckItem { kind: 'deck' | 'query' | 'note' | 'draft' | 'reminder'; id: string }
/** One thing the AI assistant did while answering, as shown to the student. */
export interface AgentStepView { tool: string; label: string; detail?: string; ok: boolean; sql?: string; artifact?: DeckItem & { title: string } }
export interface AiMessage { role: 'user' | 'assistant'; text: string; steps?: AgentStepView[]; /** data URLs of pasted images; kept in memory only */ images?: string[]; imageCount?: number }
export interface MailDraft { to: string[]; subject: string; body: string; submitFor?: string; thread?: string; attachments: { kind: 'query' | 'deck'; refId: string; name: string }[] }

interface Res { run?: RunPublic; messages?: Message[]; skills?: SkillScore[] }

interface State {
  status: 'loading' | 'anon' | 'ready' | 'error';
  error: string | null;
  user: PublicUser | null;
  run: RunPublic | null;
  onboarding: PublicStep[];
  messages: Message[];
  queries: SavedQuery[];
  decks: Deck[];
  skills: SkillScore[] | null;
  wins: Win[];
  toasts: Toast[];
  chatChannel: string;
  mailDraft: MailDraft | null;
  mailThread: string | null;
  wikiDoc: string;
  /** Notes and email drafts the assistant wrote. */
  artifacts: Artifact[];
  aiChat: AiMessage[];
  /** Text another app wants to put into the assistant's message box. */
  aiPrefill: string | null;
  /** The assistant is working on a question: what it has done so far. */
  aiWork: { steps: AgentStepView[] } | null;
  /** What the Deck app should show when it opens next. */
  deckOpen: DeckItem | null;
  typing: string | null;
  /** A chat message the student has sent and the server has not confirmed yet. Shown at once. */
  pendingChat: { channel: string; body: string; attachments: { kind: 'query' | 'deck'; refId: string; name: string }[]; afterSeq: number; simTs: number } | null;
  sqlDraft: string | null;

  boot(): Promise<void>;
  apply(res: Res, quiet?: boolean): void;
  call<T = Res>(method: string, params?: Record<string, unknown>): Promise<T>;
  poll(): Promise<void>;
  openApp(id: AppId): void;
  closeApp(id: AppId): void;
  focusApp(id: AppId): void;
  moveWin(id: AppId, patch: Partial<Win>): void;
  dismissToast(id: string): void;
  openChat(channel: string): void;
  compose(draft: Partial<MailDraft>): void;
  openDoc(id: string): void;
  openDeck(item: DeckItem): void;
  askAi(text: string): void;
  logEvent(type: string, payload?: Record<string, unknown>): void;
}

const SIZES: Record<AppId, [number, number]> = {
  huddle: [900, 600], mail: [940, 620], dashboard: [1000, 660], sql: [1080, 680], slides: [1040, 660], wiki: [900, 640],
  directory: [760, 560], tasks: [760, 580], assistant: [520, 660], clock: [460, 560], report: [820, 640],
};
const APP_OF = (m: Message): AppId => (m.kind === 'mail' ? 'mail' : 'huddle');

export const useSim = create<State>((set, get) => ({
  status: 'loading', error: null, user: null, run: null, onboarding: [], messages: [], queries: [], decks: [], artifacts: [], skills: null,
  wins: [], toasts: [], chatChannel: 'dm:noa', mailDraft: null, mailThread: null, wikiDoc: 'company-overview', aiChat: [], aiPrefill: null, aiWork: null, deckOpen: null, typing: null, pendingChat: null, sqlDraft: null,

  async boot() {
    try {
      const res = await rpc<Res & { user: PublicUser | null; onboarding?: PublicStep[]; queries?: SavedQuery[]; decks?: Deck[]; artifacts?: Artifact[] }>('bootstrap');
      if (!res.user) { set({ status: 'anon', user: null, run: null }); return; }
      set({ user: res.user, onboarding: res.onboarding ?? [], queries: res.queries ?? [], decks: res.decks ?? [], artifacts: res.artifacts ?? [], messages: [], wins: [], toasts: [], skills: null, aiChat: [], aiWork: null });
      get().apply(res, true);
      set({ aiChat: loadChat(res.run?.id) });
      set({ status: 'ready' });
    } catch (e) {
      set({ status: 'error', error: e instanceof Error ? e.message : 'Could not load' });
    }
  },

  apply(res, quiet = false) {
    const patch: Partial<State> = {};
    if (res.run) {
      patch.run = res.run;
      // A reminder that has just come due pops up.
      const before = new Map((get().run?.reminders ?? []).map((r) => [r.id, r.status]));
      const due = quiet ? [] : (res.run.reminders ?? []).filter((r) => r.status === 'due' && before.get(r.id) === 'pending');
      if (due.length) patch.toasts = [...get().toasts, ...due.map((r): Toast => ({ id: `rem-${r.id}`, app: 'slides', title: `Reminder from ${res.run!.ai.name}`, body: r.text, urgent: true, open: { kind: 'reminder', id: r.id } }))].slice(-4);
    }
    if (res.skills) patch.skills = res.skills;
    if (res.messages?.length) {
      const byId = new Map(get().messages.map((m) => [m.id, m]));
      const fresh: Message[] = [];
      for (const m of res.messages) { if (!byId.has(m.id) && m.from !== 'me') fresh.push(m); byId.set(m.id, m); }
      patch.messages = [...byId.values()].sort((a, b) => a.seq - b.seq);
      if (!quiet && fresh.length) {
        const { wins, chatChannel, mailThread } = get();
        const top = [...wins].sort((a, b) => b.z - a.z)[0]?.id;
        const toasts = fresh.filter((m) => !(top === APP_OF(m) && (m.kind === 'chat' ? chatChannel === m.channel : mailThread === m.channel))).map((m): Toast => ({
          id: m.id, app: APP_OF(m), urgent: m.urgent, channel: m.channel,
          title: m.kind === 'mail' ? `Mail · ${m.subject ?? ''}` : m.channel.startsWith('#') ? m.channel : 'Huddle',
          body: m.body.slice(0, 140),
        }));
        if (toasts.length) patch.toasts = [...(patch.toasts ?? get().toasts), ...toasts].slice(-4);
      }
    }
    set(patch);
  },

  async call<T = Res>(method: string, params: Record<string, unknown> = {}) {
    try {
      const res = await rpc<T>(method, params);
      get().apply(res as Res);
      return res;
    } catch (e) {
      if (e instanceof RpcError && e.status === 401) set({ status: 'anon', user: null });
      throw e;
    }
  },

  async poll() {
    const { status, messages } = get();
    if (status !== 'ready' || busy() || document.hidden) return;
    try { await get().call('sync', { cursor: messages.at(-1)?.seq ?? 0 }); } catch { /* next poll retries */ }
  },

  openApp(id) {
    const { wins } = get();
    const z = Math.max(0, ...wins.map((w) => w.z)) + 1;
    if (wins.some((w) => w.id === id)) { set({ wins: wins.map((w) => (w.id === id ? { ...w, z } : w)) }); return; }
    const [w0, h0] = SIZES[id];
    const vw = window.innerWidth - 84, vh = window.innerHeight - 44;
    const w = Math.min(w0, vw - 24), h = Math.min(h0, vh - 24);
    const n = wins.length;
    set({ wins: [...wins, { id, w, h, z, max: vw < 900, x: Math.max(12, Math.min((vw - w) / 2 + ((n % 5) - 2) * 28, vw - w - 12)), y: Math.max(12, Math.min((vh - h) / 2 + ((n % 5) - 2) * 22, vh - h - 12)) }] });
    get().logEvent('app_opened', { app: id });
  },
  closeApp(id) { set({ wins: get().wins.filter((w) => w.id !== id) }); },
  focusApp(id) {
    const { wins } = get();
    const top = Math.max(0, ...wins.map((w) => w.z));
    const me = wins.find((w) => w.id === id);
    if (me && me.z !== top) set({ wins: wins.map((w) => (w.id === id ? { ...w, z: top + 1 } : w)) });
  },
  moveWin(id, patch) { set({ wins: get().wins.map((w) => (w.id === id ? { ...w, ...patch } : w)) }); },
  dismissToast(id) { set({ toasts: get().toasts.filter((t) => t.id !== id) }); },
  openChat(channel) { set({ chatChannel: channel }); get().openApp('huddle'); },
  compose(draft) { set({ mailDraft: { to: [], subject: '', body: '', attachments: [], ...draft } }); get().openApp('mail'); },
  openDoc(id) { set({ wikiDoc: id }); get().openApp('wiki'); },
  openDeck(item) { set({ deckOpen: item }); get().openApp('slides'); },
  askAi(text) { set({ aiPrefill: text }); get().openApp('assistant'); },
  logEvent(type, payload = {}) { void get().call('event', { type, payload }).catch(() => {}); },
}));

// The assistant conversation survives a reload: it is kept in this browser, per run, without images.
const chatKey = (runId: string) => `step.ai.${runId}`;
function loadChat(runId?: string): AiMessage[] {
  if (!runId) return [];
  try { const v = JSON.parse(localStorage.getItem(chatKey(runId)) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
useSim.subscribe((s, prev) => {
  if (s.aiChat === prev.aiChat || !s.run) return;
  try { localStorage.setItem(chatKey(s.run.id), JSON.stringify(s.aiChat.slice(-60).map(({ images, ...m }) => ({ ...m, ...(images?.length ? { imageCount: images.length } : {}) })))); } catch { /* storage full or blocked */ }
});

export const unreadIn = (messages: Message[], read: Record<string, number>, channel: string) =>
  messages.filter((m) => m.channel === channel && m.from !== 'me' && m.seq > (read[channel] ?? 0)).length;
