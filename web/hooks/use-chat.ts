'use client';

import { useCallback, useRef, useState } from 'react';
import { streamChat } from '@/lib/api-client';
import type { ChatHistoryMessage, Citation } from '@/lib/types';

export type TurnStatus = 'streaming' | 'done' | 'stopped' | 'error';

export interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Citation[];
  status?: TurnStatus;
  error?: string;
}

const MAX_HISTORY_TURNS = 10;

/** Owns the conversation: sends questions, applies streamed events, supports stop and reset. */
export function useChat(documentIds: string[]) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const isStreaming = turns.at(-1)?.status === 'streaming';

  const send = useCallback(
    async (question: string) => {
      const history: ChatHistoryMessage[] = turns
        .filter((t) => t.content && t.status !== 'error')
        .slice(-MAX_HISTORY_TURNS)
        .map(({ role, content }) => ({ role, content }));

      const answerId = crypto.randomUUID();
      setTurns((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'user', content: question },
        { id: answerId, role: 'assistant', content: '', status: 'streaming' },
      ]);
      const update = (patch: (t: ChatTurn) => Partial<ChatTurn>) =>
        setTurns((prev) => prev.map((t) => (t.id === answerId ? { ...t, ...patch(t) } : t)));

      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const request = { question, history, documentIds: documentIds.length ? documentIds : undefined };
        for await (const event of streamChat(request, controller.signal)) {
          if (event.type === 'sources') update(() => ({ sources: event.sources }));
          else if (event.type === 'token') update((t) => ({ content: t.content + event.text }));
          else if (event.type === 'error') update(() => ({ status: 'error', error: event.message }));
        }
        // Covers both a normal `done` and a connection that closed without one.
        update((t) => (t.status === 'streaming' ? { status: 'done' } : {}));
      } catch (error) {
        update(() =>
          controller.signal.aborted
            ? { status: 'stopped' }
            : { status: 'error', error: error instanceof Error ? error.message : 'Something went wrong' },
        );
      } finally {
        abortRef.current = null;
      }
    },
    [turns, documentIds],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setTurns([]);
  }, []);

  return { turns, isStreaming, send, stop, reset };
}
