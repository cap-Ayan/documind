import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { ChatTurn } from '@/hooks/use-chat';
import type { Citation } from '@/lib/types';

const CITE_PREFIX = '#cite-';

/** Turns [n] markers into links Markdown can carry; `(?!\()` skips real [text](url) links. */
const linkCitations = (text: string) => text.replace(/\[(\d+)\](?!\()/g, `[$1](${CITE_PREFIX}$1)`);

/** Renders the model's Markdown, with [n] citations shown as chips that name their source. */
function Answer({ text, sources = [] }: { text: string; sources?: Citation[] }) {
  const components: Components = {
    a: ({ href = '', children }) => {
      if (!href.startsWith(CITE_PREFIX)) {
        return (
          <a href={href} target="_blank" rel="noreferrer">
            {children}
          </a>
        );
      }
      const source = sources.find((s) => s.index === Number(href.slice(CITE_PREFIX.length)));
      if (!source) return <>[{children}]</>;
      return (
        <a
          href={`#source-${source.documentId}-${source.chunkIndex}`}
          title={`${source.documentName}, part ${source.chunkIndex + 1}`}
          className="cite"
        >
          {source.index}
        </a>
      );
    },
  };
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {linkCitations(text)}
    </ReactMarkdown>
  );
}

function Sources({ sources }: { sources: Citation[] }) {
  if (!sources.length) return null;
  return (
    <div className="mt-4 space-y-1.5">
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">Sources</p>
      {sources.map((s) => (
        <details
          key={`${s.documentId}-${s.chunkIndex}`}
          id={`source-${s.documentId}-${s.chunkIndex}`}
          className="group rounded-[9px] bg-tint px-3 py-2 text-[12.5px] open:bg-elevated open:ring-1 open:ring-line"
        >
          <summary className="flex cursor-pointer list-none items-center gap-2">
            <span className="font-mono text-[11px] text-accent">[{s.index}]</span>
            <span className="min-w-0 flex-1 truncate text-fg">{s.documentName}</span>
            <span className="shrink-0 font-mono text-[11px] text-subtle">
              part {s.chunkIndex + 1} · {Math.round(s.score * 100)}%
            </span>
          </summary>
          <p className="mt-2 whitespace-pre-wrap leading-relaxed text-muted">{s.content}</p>
        </details>
      ))}
    </div>
  );
}

export function Message({ turn }: { turn: ChatTurn }) {
  if (turn.role === 'user') {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap rounded-[14px] bg-tint px-3.5 py-2.5 text-[14.5px] leading-relaxed">
          {turn.content}
        </p>
      </div>
    );
  }

  const streaming = turn.status === 'streaming';
  return (
    <div className="text-[14.5px] leading-[1.7]">
      {streaming && !turn.content && (
        <p className="text-subtle">{turn.sources ? 'Writing an answer…' : 'Searching your documents…'}</p>
      )}
      {turn.content && (
        <div className={`markdown ${streaming ? 'caret' : ''}`}>
          <Answer text={turn.content} sources={turn.sources} />
        </div>
      )}
      {turn.status === 'stopped' && <p className="mt-1 text-[12px] text-subtle">Stopped.</p>}
      {turn.status === 'error' && <p className="mt-1 text-[13px] text-danger">{turn.error}</p>}
      {!streaming && turn.sources && <Sources sources={turn.sources} />}
    </div>
  );
}
