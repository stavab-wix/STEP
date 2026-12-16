// Shared types (client + server). Keep this file free of runtime dependencies.

export type SkillId =
  | 'critical_thinking' | 'analytical_thinking' | 'creative_thinking' | 'problem_solving' | 'attention_to_detail'
  | 'teamwork' | 'communication' | 'presentation' | 'multidisciplinary'
  | 'self_learning' | 'professionalism' | 'fast_paced'
  | HardSkillId;
/** The seven hard (technical) skills of the content expert's spec (HARD_SKILLS.md, section 1). */
export type HardSkillId = 'h1_sql' | 'h2_modeling' | 'h3_quality' | 'h4_metrics' | 'h5_rootcause' | 'h6_viz' | 'h7_ai';

export interface User {
  id: string; email: string; name: string; cohort: string;
  pinHash: string; salt: string; createdAt: number; consentAt: number;
  /** Signed up with a tester code: may close tasks without doing them. */
  tester?: boolean;
}

export type TaskStatus = 'locked' | 'active' | 'submitted' | 'revision' | 'done';
export type Urgency = 'normal' | 'important' | 'urgent';
export interface TaskState {
  status: TaskStatus; startedSim?: number; doneSim?: number;
  /** Work minutes this task has been open. Every open task counts, also when several are open at once. */
  activeMin: number;
  /** Real milliseconds this task has been open with the student present (not paused, tab open). */
  realMs?: number;
  /** Work minutes during which at least one other task was open as well. */
  parallelMin?: number;
  attempts: number; outcome?: string;
  /** Legacy fields of runs created before urgency levels replaced deadlines. */
  deadlineSim?: number; missedDeadline?: boolean;
}

export interface ScheduledAction { id: string; dueSim: number; type: string; data?: Record<string, unknown> }

export interface DecisionRecord {
  id: string; title: string; choice: string; choiceLabel: string; freeText?: string;
  askedSim: number; decidedSim: number; kind: 'explicit' | 'implicit';
  context?: Record<string, unknown>;
}

export interface AiSettings { name: string; tone: 'friendly' | 'concise' | 'formal'; mode: 'explain' | 'do'; tokensUsed: number; budget: number }

export interface CoachReport { id: string; simTs: number; title: string; body: string; taskId?: string }

export interface Run {
  id: string; userId: string; status: 'active' | 'resigned' | 'completed';
  contentVersion: string; createdAt: number; runNumber: number;
  phase: 'onboarding' | 'sim' | 'level_done';
  level: number;
  onboarding: { step: number; answers: Record<string, { answer: number; correct: boolean }> };
  sim: { clockMin: number; lastTickReal: number; paused?: boolean };
  tasks: Record<string, TaskState>;
  flags: Record<string, unknown>;
  scheduled: ScheduledAction[];
  decisions: DecisionRecord[];
  ai: AiSettings;
  coach: CoachReport[];
  read: Record<string, number>;
  seq: number;
  counters: Record<string, number>;
  /** 'gen': the assignments of this run are composed by the orchestrator. Absent: the fixed Level 3 script. */
  engine?: 'gen';
  /** Generated assignments as the student sees them. The answer keys live in the plan, on the server only. */
  assignments?: Assignment[];
  /** Where the orchestrator stands with the assignments of the current level. */
  orch?: OrchState;
  /** How each finished level ended. */
  results?: LevelResult[];
  /** Reminders the AI assistant set for the student. They follow the simulation clock. */
  reminders?: Reminder[];
}
export type Unit = 'count' | 'money' | 'percent' | 'ratio';
/** One number the student has to hand in with a deliverable (the key-numbers block). */
export interface KeyNumberDef { id: string; label: string; unit: Unit; currency?: string; period: string; segment: string }
export interface Assignment {
  id: string; level: number; round: number; slot: number; family: string;
  title: string; requester: string; urgency: Urgency; summary: string; deliverable: string;
  keyNumbers: KeyNumberDef[]; needsDeck: boolean;
}
export interface OrchState { level: number; round: number; status: 'planning' | 'ready' | 'failed'; ready: number; total: number; rev: number; note?: string }
export interface LevelResult { level: number; round: number; outcome: 'promote' | 'practice'; label: string; headlineRight: number; tasks: number; hardScore: number | null; decidedSim: number }
/** What the student typed into the key-numbers block. */
export interface KeyNumberEntry { id: string; value: string; source?: string }
export interface Reminder { id: string; text: string; dueSim: number; createdSim: number; status: 'pending' | 'due' | 'done' }

/** What the browser is allowed to see: no flags, no scheduled actions. */
export type RunPublic = Omit<Run, 'flags' | 'scheduled'> & { speed: number; pendingDecisions: string[]; canSkip: boolean; agents: 'gateway' | 'scripted' };

export interface Attachment {
  kind: 'query' | 'deck';
  refId: string; name: string;
  /** Snapshot taken at send time so later edits don't change what was sent. */
  snapshot: QuerySnapshot | DeckSnapshot;
}
export interface QuerySnapshot { sql: string; columns: string[]; rows: unknown[][]; rowCount: number }
export interface Slide { title: string; body: string; chart?: { queryId: string; type: 'bar' | 'line'; x: string; y: string }; notes?: string }
export interface DeckSnapshot { title: string; slides: Slide[]; charts?: Record<string, QuerySnapshot> }

export interface DecisionPrompt { id: string; options: { id: string; label: string }[]; allowFreeText?: boolean; answered?: string }

export interface Message {
  id: string; runId: string; seq: number;
  kind: 'chat' | 'mail';
  /** chat: "dm:<personaId>" or "#channel". mail: thread id. */
  channel: string;
  from: string; // persona id, or "me"
  to?: string[]; // mail recipients (persona ids or "me")
  subject?: string;
  body: string;
  attachments?: Attachment[];
  decision?: DecisionPrompt;
  submitFor?: string;
  urgent?: boolean;
  simTs: number; realTs: number;
}

export interface SimEvent {
  id: string; runId: string; userId: string;
  tsReal: number; tsSim: number; level: number; taskId?: string;
  actor: string; type: string; payload: Record<string, unknown>; skillTags?: SkillId[];
}

export interface Evidence {
  id: string; runId: string; userId: string; skill: SkillId;
  score: number; weight: number; explanation: string;
  taskId?: string; tsSim: number; source: 'rule' | 'llm' | 'quiz' | 'sample' | 'assisted'; key?: string;
}

export interface SavedQuery { id: string; runId: string; name: string; sql: string; columns: string[]; rows: unknown[][]; rowCount: number; createdSim: number; by?: 'assistant' }
export interface Deck { id: string; runId: string; title: string; slides: Slide[]; updatedSim: number; by?: 'assistant' }
export type AttachRef = { kind: 'query' | 'deck'; refId: string; name: string };
/** Things the AI assistant wrote that are neither a deck nor a saved query: notes and email drafts. */
export interface Artifact {
  id: string; runId: string; kind: 'note' | 'draft'; title: string; body: string; updatedSim: number;
  draft?: { to: string[]; submitFor?: string; attachments: AttachRef[] };
}

export interface Deliverable {
  id: string; runId: string; userId: string; taskId: string; attempt: number;
  messageId: string; submittedSim: number; text: string; attachments: Attachment[];
  evaluation?: Record<string, unknown>;
  keyNumbers?: KeyNumberEntry[];
}

export interface MentorNote { id: string; userId: string; body: string; createdAt: number }

export interface SkillScore { skill: SkillId; score: number | null; confidence: 'none' | 'low' | 'medium' | 'high'; evidenceCount: number }
