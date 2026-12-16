import { SKILLS } from '../content/skills';
import type { Evidence, SkillScore } from '../shared/types';

/** Weighted average of the evidence per skill, mapped to a 1-5 scale, with a confidence level. */
export function computeSkills(evidence: Evidence[]): SkillScore[] {
  return SKILLS.map((s) => {
    const ev = evidence.filter((e) => e.skill === s.id);
    const w = ev.reduce((a, e) => a + e.weight, 0);
    if (!ev.length || w === 0) return { skill: s.id, score: null, confidence: 'none', evidenceCount: 0 };
    const avg = ev.reduce((a, e) => a + e.score * e.weight, 0) / w;
    return {
      skill: s.id, score: Math.round((1 + 4 * avg) * 10) / 10,
      confidence: w >= 6 ? 'high' : w >= 3 ? 'medium' : 'low', evidenceCount: ev.length,
    };
  });
}
