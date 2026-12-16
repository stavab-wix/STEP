import { marked } from 'marked';
import { useEffect, useMemo } from 'react';
import { useSim } from '../../lib/client/store';
import { WIKI } from '../../lib/content/wiki';
import { cx } from '../ui';

export function Markdown({ source }: { source: string }) {
  // The content comes from our own repository (src/lib/content/wiki.ts), never from user input.
  const html = useMemo(() => marked.parse(source, { async: false }) as string, [source]);
  return <div className="md text-sm" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function Wiki() {
  const docId = useSim((s) => s.wikiDoc);
  const logEvent = useSim((s) => s.logEvent);
  const doc = WIKI.find((d) => d.id === docId) ?? WIKI[0];
  useEffect(() => { logEvent('doc_viewed', { docId: doc.id }); }, [doc.id, logEvent]);
  const cats = [...new Set(WIKI.map((d) => d.category))];
  return (
    <div className="flex h-full">
      <nav aria-label="Wiki pages" className="scroll-thin w-56 shrink-0 overflow-auto border-r border-line bg-paper p-3">
        {cats.map((c) => (
          <div key={c} className="mb-4">
            <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{c}</div>
            {WIKI.filter((d) => d.category === c).map((d) => (
              <button key={d.id} onClick={() => useSim.setState({ wikiDoc: d.id })} aria-current={d.id === doc.id}
                className={cx('mt-0.5 block w-full rounded-lg px-2 py-1.5 text-left text-sm', d.id === doc.id ? 'bg-basil-100 font-medium text-basil-900' : 'hover:bg-black/5')}>{d.title}</button>
            ))}
          </div>
        ))}
      </nav>
      <article className="scroll-thin min-w-0 flex-1 overflow-auto p-8"><div className="mx-auto max-w-3xl"><Markdown source={doc.body} /></div></article>
    </div>
  );
}
