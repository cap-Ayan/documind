'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useChat } from '@/hooks/use-chat';
import { PlusIcon, SendIcon, StopIcon } from './icons';
import { Message } from './message';

const SUGGESTIONS = ['Summarise the key points', 'What are the main risks mentioned?', 'List every date and deadline'];

interface Props {
  documentIds: string[];
  hasDocuments: boolean;
}

export function ChatPanel({ documentIds, hasDocuments }: Props) {
  const { turns, isStreaming, send, stop, reset } = useChat(documentIds);
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [turns]);

  const submit = (question: string) => {
    const q = question.trim();
    if (!q || isStreaming) return;
    setDraft('');
    void send(q);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(draft);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit(draft);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[720px] px-4 py-6 sm:px-6">
          {turns.length === 0 ? (
            <div className="pt-[12vh]">
              <h2 className="text-[26px] font-medium leading-tight tracking-[-0.03em] sm:text-[32px]">
                Ask your documents anything.
                <span className="text-subtle"> Answers come with sources.</span>
              </h2>
              <p className="mt-3 text-[14px] text-muted">
                {hasDocuments
                  ? 'Try one of these, or write your own question below.'
                  : 'Upload a PDF, text or Markdown file to get started.'}
              </p>
              {hasDocuments && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => submit(s)}
                      className="rounded-[9px] bg-tint px-3 py-2 text-[13px] text-muted transition-colors hover:bg-line hover:text-fg"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {turns.map((turn) => (
                <Message key={turn.id} turn={turn} />
              ))}
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="shrink-0 border-t border-line bg-bg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
        <form onSubmit={onSubmit} className="mx-auto flex max-w-[720px] items-end gap-2">
          {turns.length > 0 && (
            <button
              type="button"
              onClick={reset}
              aria-label="New chat"
              title="New chat"
              className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-tint text-muted hover:bg-line hover:text-fg"
            >
              <PlusIcon />
            </button>
          )}
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            maxLength={2000}
            placeholder={hasDocuments ? 'Ask a question…' : 'Upload a document first'}
            disabled={!hasDocuments}
            aria-label="Your question"
            className="max-h-40 min-h-10 flex-1 resize-none rounded-[10px] border border-line bg-elevated px-3.5 py-2.5 text-[14.5px] outline-none [field-sizing:content] placeholder:text-subtle focus:border-line-strong disabled:opacity-60"
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={stop}
              aria-label="Stop answering"
              className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-fg text-bg"
            >
              <StopIcon width={14} height={14} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim() || !hasDocuments}
              aria-label="Send"
              className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-fg text-bg transition-opacity disabled:opacity-30"
            >
              <SendIcon />
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
