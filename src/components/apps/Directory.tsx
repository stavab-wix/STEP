import { ChevronDown, Mail, MessageSquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSim } from '../../lib/client/store';
import { BIO_LABELS, PERSONAS } from '../../lib/content/company';
import { Avatar, Btn, cx, Pill } from '../ui';

export default function Directory() {
  const { openChat, compose, logEvent } = useSim.getState();
  useEffect(() => { logEvent('directory_viewed'); }, [logEvent]);
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (id: string) => { if (open !== id) logEvent('profile_viewed', { personId: id }); setOpen(open === id ? null : id); };
  const teams = [...new Set(PERSONAS.map((p) => p.team))];
  return (
    <div className="scroll-thin h-full overflow-auto p-5">
      {teams.map((team) => (
        <section key={team} className="mb-6">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{team}</h2>
          <div className="grid items-start gap-3 sm:grid-cols-2">
            {PERSONAS.filter((p) => p.team === team).map((p) => (
              <div key={p.id} className="flex gap-3 rounded-xl border border-line p-3">
                <Avatar id={p.id} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold">{p.name}{!p.active && <Pill>Away this week</Pill>}</div>
                  <div className="text-xs text-muted">{p.role}</div>
                  <p className="mt-1 text-xs leading-relaxed">{p.about}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Btn small onClick={() => openChat(`dm:${p.id}`)}><MessageSquare size={12} /> Message</Btn>
                    <Btn small onClick={() => compose({ to: [p.id] })}><Mail size={12} /> Email</Btn>
                    <Btn small onClick={() => toggle(p.id)} aria-expanded={open === p.id}>About {p.first} <ChevronDown size={12} className={cx('transition-transform', open === p.id && 'rotate-180')} /></Btn>
                  </div>
                  {open === p.id && (
                    <dl className="rise-in mt-3 space-y-2 border-t border-line pt-3 text-xs leading-relaxed">
                      {BIO_LABELS.map(([key, label]) => (
                        <div key={key}><dt className="font-semibold uppercase tracking-wider text-muted" style={{ fontSize: 10 }}>{label}</dt><dd>{p.bio[key]}</dd></div>
                      ))}
                    </dl>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
