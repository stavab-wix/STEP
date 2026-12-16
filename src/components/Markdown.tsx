import type { ReactNode } from 'react';
import { useSim } from '../lib/client/store';

/** **bold** and `code` inside one line. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g).map((p, i) =>
    p.startsWith('**') && p.endsWith('**') && p.length > 4 ? <strong key={i}>{p.slice(2, -2)}</strong>
      : p.startsWith('`') && p.endsWith('`') && p.length > 2 ? <code key={i} className="rounded bg-black/[0.06] px-1 py-0.5 font-mono text-[0.9em]">{p.slice(1, -1)}</code>
        : p);
}

function Prose({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null, para: string[] = [];
  const flush = () => {
    if (para.length) { out.push(<p key={out.length} className="whitespace-pre-wrap break-words">{inline(para.join('\n'))}</p>); para = []; }
    if (list) {
      const L = list.ordered ? 'ol' : 'ul';
      out.push(<L key={out.length} className={list.ordered ? 'list-decimal space-y-1 pl-5' : 'list-disc space-y-1 pl-5'}>{list.items.map((it, i) => <li key={i} className="break-words">{inline(it)}</li>)}</L>);
      list = null;
    }
  };
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/), num = line.match(/^\s*\d+[.)]\s+(.*)$/), head = line.match(/^#{1,4}\s+(.*)$/);
    if (bullet || num) {
      const ordered = !!num;
      if (para.length || (list && list.ordered !== ordered)) flush();
      (list ??= { ordered, items: [] }).items.push((bullet ?? num)![1]);
    } else if (head) { flush(); out.push(<p key={out.length} className="font-semibold">{inline(head[1])}</p>); }
    else if (!line.trim()) flush();
    else if (list && /^\s{2,}\S/.test(raw)) list.items[list.items.length - 1] += ` ${line.trim()}`;
    else { if (list) flush(); para.push(line); }
  }
  flush();
  return <div className="space-y-2">{out}</div>;
}

/** Simple markdown: paragraphs, lists, bold, inline code and fenced code. SQL blocks open in the Workbench. */
export function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-2">
      {text.split(/```/).map((chunk, i) => {
        if (i % 2 === 0) return chunk.trim() ? <Prose key={i} text={chunk.trim()} /> : null;
        const nl = chunk.indexOf('\n');
        const lang = nl > 0 ? chunk.slice(0, nl).trim().toLowerCase() : '';
        const code = (nl > 0 && /^[a-z]*$/.test(lang) ? chunk.slice(nl + 1) : chunk).trim();
        const isSql = lang === 'sql' || /^\s*(select|with)\b/i.test(code);
        return (
          <div key={i} className="overflow-hidden rounded-lg border border-line bg-white">
            <pre className="scroll-thin overflow-auto p-2.5 font-mono text-[12px] leading-relaxed">{code}</pre>
            {isSql && <div className="border-t border-line px-2 py-1 text-right"><button type="button" className="rounded px-1.5 py-0.5 text-[11px] font-semibold text-basil-700 hover:bg-basil-100" onClick={() => { useSim.setState({ sqlDraft: code }); useSim.getState().openApp('sql'); }}>Open in the SQL Workbench</button></div>}
          </div>
        );
      })}
    </div>
  );
}
