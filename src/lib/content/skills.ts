import type { SkillId } from '../shared/types';

export interface SkillDef { id: SkillId; group: 'cognitive' | 'interpersonal' | 'personal' | 'technical'; name: string; he: string; short: string }

export const SKILL_GROUPS = {
  cognitive: { name: 'Cognitive skills', he: 'מיומנויות קוגניטיביות' },
  interpersonal: { name: 'Interpersonal skills', he: 'מיומנויות בין אישיות' },
  personal: { name: 'Personal skills', he: 'מיומנויות אישיות' },
  technical: { name: 'Technical skills', he: 'מיומנויות טכניות' },
} as const;

export const SKILLS: SkillDef[] = [
  { id: 'critical_thinking', group: 'cognitive', name: 'Critical thinking', he: 'חשיבה ביקורתית', short: 'Critical' },
  { id: 'analytical_thinking', group: 'cognitive', name: 'Analytical thinking', he: 'חשיבה אנליטית', short: 'Analytical' },
  { id: 'creative_thinking', group: 'cognitive', name: 'Creative thinking', he: 'חשיבה יצירתית', short: 'Creative' },
  { id: 'problem_solving', group: 'cognitive', name: 'Problem solving', he: 'פתרון בעיות', short: 'Problem solving' },
  { id: 'attention_to_detail', group: 'cognitive', name: 'Attention to detail & accuracy', he: 'ירידה לפרטים ודיוק', short: 'Accuracy' },
  { id: 'teamwork', group: 'interpersonal', name: 'Teamwork', he: 'עבודת צוות', short: 'Teamwork' },
  { id: 'communication', group: 'interpersonal', name: 'Interpersonal communication', he: 'תקשורת בין אישית', short: 'Communication' },
  { id: 'presentation', group: 'interpersonal', name: 'Presentation', he: 'פרזנטציה', short: 'Presentation' },
  { id: 'multidisciplinary', group: 'interpersonal', name: 'Multidisciplinary work', he: 'רב תחומיות', short: 'Cross-functional' },
  { id: 'self_learning', group: 'personal', name: 'Self-learning', he: 'למידה עצמית', short: 'Self-learning' },
  { id: 'professionalism', group: 'personal', name: 'Professionalism, ownership & work ethic', he: 'מקצועיות / אוונרשיפ / מוסר עבודה', short: 'Ownership' },
  { id: 'fast_paced', group: 'personal', name: 'Fast, dynamic environment', he: 'סביבה מהירה ודינמית', short: 'Fast-paced' },
  // The seven hard skills of HARD_SKILLS.md. Their evidence comes from numbers checked against an answer key.
  { id: 'h1_sql', group: 'technical', name: 'SQL retrieval and analysis', he: 'שליפה וניתוח ב-SQL', short: 'SQL' },
  { id: 'h2_modeling', group: 'technical', name: 'Data modeling and warehouse work', he: 'מידול נתונים ועבודה עם מחסן נתונים', short: 'Modeling' },
  { id: 'h3_quality', group: 'technical', name: 'Data quality (cleaning and QA)', he: 'איכות נתונים (ניקוי ובקרה)', short: 'Data quality' },
  { id: 'h4_metrics', group: 'technical', name: 'Business metrics and monetization', he: 'מדדים עסקיים ומונטיזציה', short: 'Metrics' },
  { id: 'h5_rootcause', group: 'technical', name: 'Root-cause and anomaly investigation', he: 'חקירת שורש הבעיה וחריגות', short: 'Root cause' },
  { id: 'h6_viz', group: 'technical', name: 'Visualization, BI and dashboards', he: 'ויזואליזציה, BI ודשבורדים', short: 'Visualization' },
  { id: 'h7_ai', group: 'technical', name: 'AI tools and automation', he: 'כלי AI ואוטומציה', short: 'AI tools' },
];
export const HARD_SKILLS = SKILLS.filter((s) => s.group === 'technical');
/** "H1".."H7", as the expert's files name them. */
export const HARD_CODE: Record<string, SkillId> = { H1: 'h1_sql', H2: 'h2_modeling', H3: 'h3_quality', H4: 'h4_metrics', H5: 'h5_rootcause', H6: 'h6_viz', H7: 'h7_ai' };
export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s])) as Record<SkillId, SkillDef>;
