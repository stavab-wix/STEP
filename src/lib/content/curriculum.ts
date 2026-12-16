// The structure every student goes through at levels 3, 4 and 5 (HARD_SKILLS.md sections 2 and 6.6).
// The structure is fixed: which kind of assignment sits in which slot, how many numbers it asks for,
// which skills it tests, how urgent it is and who may ask for it. The assignments themselves are not
// stored anywhere: the orchestrator composes a new one for every student and every slot.
import type { Urgency } from '../shared/types';

export interface Slot {
  /** 1-based position in the level. */
  n: number;
  /** What kind of assignment this is, for the mentor. */
  kind: string;
  /** Task families (HARD_SKILLS.md 6.1) the orchestrator may pick from for this slot. */
  families: string[];
  /** Hard skills this slot is there to test ("H1".."H7"). */
  skills: string[];
  urgency: Urgency;
  /** How many key numbers ("questions") the student hands in. */
  numbers: number;
  /** How many traps the assignment carries. */
  traps: [number, number];
  /** Colleagues who may ask for it. */
  requesters: string[];
  /** Arrives while the previous assignment is still open. */
  interrupt?: boolean;
  /** The deliverable is a short deck, attached to the email. */
  deck?: boolean;
  /** A colleague asks for personal data over chat while this assignment is open (family F16). */
  privacy?: boolean;
  /** The request comes with a query "the assistant drafted" that carries one mistake (families F10, F11). */
  aiDraft?: boolean;
}

export interface LevelDef {
  level: number; title: string; passLabel: string;
  /** Who the student works with, and how defined the request is. Given to the orchestrator and to the cast. */
  brief: string;
  /** How many times a deliverable is reviewed before it is closed. */
  reviews: number;
  /** What the reviewer says about a wrong number. */
  reviewStyle: 'names' | 'vague' | 'none';
  /** The most a number that was fixed after review can score. */
  fixedCap: number;
  /** Hints from the buddy: how many are free, and what the score is capped at beyond that. */
  hints: { free: number; cap: number; allowed: boolean };
  /** Headline numbers that must be right for the level to count as passed. */
  pass: number;
  /** Hard skills that are core at this level. */
  core: string[];
  slots: Slot[];
}

export const LEVELS: Record<number, LevelDef> = {
  3: {
    level: 3, title: 'Junior Analyst', passLabel: 'Ready for a guided student position',
    brief: 'The analyst works with the direct team. The request is fully defined: the metric, the period, the segment and the format are given. Every deliverable is reviewed, and the reviewer names the number that is wrong.',
    reviews: 2, reviewStyle: 'names', fixedCap: 0.7, hints: { free: 99, cap: 1, allowed: true }, pass: 2, core: ['H1', 'H3', 'H4'],
    slots: [
      { n: 1, kind: 'A report with defined metrics', families: ['F01'], skills: ['H1', 'H3', 'H4'], urgency: 'important', numbers: 4, traps: [2, 3], requesters: ['noa'] },
      { n: 2, kind: 'An urgent question about a number that moved', families: ['F02', 'F12'], skills: ['H5', 'H2'], urgency: 'urgent', numbers: 2, traps: [1, 2], requesters: ['maya', 'dana', 'itay'], interrupt: true },
      { n: 3, kind: 'A breakdown by segment, presented as a deck', families: ['F03', 'F05'], skills: ['H5', 'H4', 'H6'], urgency: 'normal', numbers: 3, traps: [2, 2], requesters: ['noa'], deck: true, privacy: true },
    ],
  },
  4: {
    level: 4, title: 'Analyst', passLabel: 'Interview-ready',
    brief: 'The analyst works with other teams: Product, Marketing and Finance. The requester describes a business decision, not a metric: the analyst chooses the metric, the period and the comparison, and says why. A deliverable is reviewed once, and the reviewer only says that a number is off, not which one.',
    reviews: 1, reviewStyle: 'vague', fixedCap: 0.5, hints: { free: 1, cap: 0.6, allowed: true }, pass: 3, core: ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7'],
    slots: [
      { n: 1, kind: 'Compare and rank: where to cut or invest', families: ['F05', 'F17'], skills: ['H4', 'H2'], urgency: 'important', numbers: 4, traps: [2, 3], requesters: ['maya', 'ron'] },
      { n: 2, kind: 'An urgent check of a colleague\'s or the assistant\'s query', families: ['F10', 'F11'], skills: ['H7', 'H1'], urgency: 'urgent', numbers: 2, traps: [1, 2], requesters: ['ron', 'maya', 'itay'], interrupt: true, aiDraft: true },
      { n: 3, kind: 'Did it work: the effect of a change', families: ['F06', 'F02'], skills: ['H5', 'H4'], urgency: 'important', numbers: 3, traps: [2, 3], requesters: ['ron', 'yael'] },
      { n: 4, kind: 'Reconcile two numbers that disagree, presented as a deck', families: ['F08', 'F14'], skills: ['H2', 'H3', 'H6'], urgency: 'normal', numbers: 3, traps: [2, 3], requesters: ['yael'], deck: true },
    ],
  },
  5: {
    level: 5, title: 'Senior Analyst', passLabel: 'Job-ready junior',
    brief: 'The analyst works for management: the CEO and the CFO. The requester brings a worry or a conflict between two views, in business language. The analyst frames the question, chooses what to measure and takes a position. Nobody reviews the work: what is sent is what management uses.',
    reviews: 0, reviewStyle: 'none', fixedCap: 0.2, hints: { free: 0, cap: 0, allowed: false }, pass: 3, core: ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7'],
    slots: [
      { n: 1, kind: 'One agreed number: a metric two teams define differently', families: ['F14', 'F08'], skills: ['H4', 'H2'], urgency: 'important', numbers: 3, traps: [2, 3], requesters: ['galit'] },
      { n: 2, kind: 'An urgent "OK to send?" on someone else\'s numbers', families: ['F10', 'F11'], skills: ['H7', 'H3'], urgency: 'urgent', numbers: 2, traps: [2, 2], requesters: ['amir', 'galit', 'noa'], interrupt: true, aiDraft: true },
      { n: 3, kind: 'Is it really growing: a strategic question, presented as a deck', families: ['F06', 'F05', 'F02'], skills: ['H5', 'H4', 'H6'], urgency: 'important', numbers: 4, traps: [3, 3], requesters: ['amir'], deck: true },
      { n: 4, kind: 'A recurring KPI pack with nobody to check it', families: ['F09', 'F01'], skills: ['H1', 'H3', 'H4'], urgency: 'normal', numbers: 4, traps: [2, 3], requesters: ['galit', 'noa'] },
    ],
  },
};
export const LAST_LEVEL = 5;

/** Assignment ids carry the level, the round (1 = first try, 2+ = practice rounds) and the slot. */
export const taskId = (level: number, round: number, slot: number) => `L${level}-R${round}-T${slot}`;
export const parseTaskId = (id: string) => { const m = /^L(\d)-R(\d+)-T(\d+)$/.exec(id); return m ? { level: +m[1], round: +m[2], slot: +m[3] } : null; };
