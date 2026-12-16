import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from 'recharts';
import { useSim } from '../../lib/client/store';
import { SKILL_BY_ID, SKILL_GROUPS, SKILLS } from '../../lib/content/skills';
import type { SkillScore } from '../../lib/shared/types';
import { cx, Empty } from '../ui';

export function SkillRadar({ skills, height = 300 }: { skills: SkillScore[]; height?: number }) {
  const data = skills.map((s) => ({ skill: SKILL_BY_ID[s.skill].short, score: s.score ?? 0 }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="#dfe5e0" />
        <PolarAngleAxis dataKey="skill" tick={{ fontSize: 10, fill: '#4b5850' }} />
        <PolarRadiusAxis domain={[0, 5]} tickCount={6} tick={false} axisLine={false} />
        <Radar dataKey="score" stroke="#237548" fill="#2f8f5b" fillOpacity={0.3} isAnimationActive={false} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
export function SkillBars({ skills }: { skills: SkillScore[] }) {
  return (
    <div className="space-y-4">
      {(Object.keys(SKILL_GROUPS) as (keyof typeof SKILL_GROUPS)[]).map((g) => (
        <div key={g}>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">{SKILL_GROUPS[g].name}</div>
          {SKILLS.filter((s) => s.group === g).map((def) => {
            const s = skills.find((x) => x.skill === def.id);
            return (
              <div key={def.id} className="flex items-center gap-2 py-0.5 text-xs">
                <span className="w-44 shrink-0 truncate" title={def.name}>{def.name}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-line"><div className={cx('h-full rounded-full', (s?.score ?? 0) >= 3.5 ? 'bg-basil-500' : (s?.score ?? 0) >= 2.5 ? 'bg-amber-500' : 'bg-red-500')} style={{ width: `${((s?.score ?? 0) / 5) * 100}%` }} /></div>
                <span className="w-8 text-right font-semibold">{s?.score?.toFixed(1) ?? '–'}</span>
                <span className="w-14 text-[10px] text-muted">{s?.confidence === 'none' || !s ? 'no data' : `${s.confidence} conf.`}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function Report() {
  const run = useSim((s) => s.run)!;
  const skills = useSim((s) => s.skills);
  const report = run.coach.at(-1);
  if (run.phase !== 'level_done') return <Empty title="Not yet">Your level summary appears here once you finish the level and close the feedback conversation with your manager.</Empty>;
  return (
    <div className="scroll-thin h-full overflow-auto p-6">
      <div className="text-xs font-semibold uppercase tracking-wider text-basil-600">Level {run.level} complete</div>
      <h2 className="text-2xl font-bold tracking-tight">How your first assignments went</h2>
      <p className="mt-1 text-sm text-muted">This is built from what you did: the decisions you made, how you worked with people, and what you delivered. Your mentor sees the same picture, with the evidence behind each score.</p>
      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-line p-3">{skills ? <SkillRadar skills={skills} /> : <div className="p-10 text-center text-sm text-muted">Loading…</div>}</div>
        <div>{skills && <SkillBars skills={skills} />}</div>
      </div>
      {report && (<><h3 className="mt-6 text-sm font-semibold">From your coach</h3><div className="mt-2 rounded-xl bg-paper p-4 text-sm leading-relaxed whitespace-pre-wrap">{report.body}</div></>)}
      <p className="mt-6 text-sm text-muted">Level 4 (working with other teams) opens next. Your manager's written feedback is in Mail.</p>
    </div>
  );
}
