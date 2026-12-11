import { describe, expect, it } from 'vitest';
import { parseSseBlock, readSse, type SseMessage } from './sse';

const streamOf = (...parts: string[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      parts.forEach((p) => controller.enqueue(encoder.encode(p)));
      controller.close();
    },
  });

const collect = async (stream: ReadableStream<Uint8Array>) => {
  const out: SseMessage[] = [];
  for await (const m of readSse(stream)) out.push(m);
  return out;
};

describe('parseSseBlock', () => {
  it('reads event and data, and defaults the event name', () => {
    expect(parseSseBlock('event: token\ndata: {"text":"hi"}')).toEqual({ event: 'token', data: '{"text":"hi"}' });
    expect(parseSseBlock('data: x')).toEqual({ event: 'message', data: 'x' });
    expect(parseSseBlock(': comment only')).toBeNull();
  });
});

describe('readSse', () => {
  it('reassembles messages split across network chunks', async () => {
    const messages = await collect(
      streamOf('event: sources\ndata: {"sources":[]}\n\nevent: tok', 'en\ndata: {"text":"Hel', 'lo"}\n\nevent: done\ndata: {}\n\n'),
    );
    expect(messages).toEqual([
      { event: 'sources', data: '{"sources":[]}' },
      { event: 'token', data: '{"text":"Hello"}' },
      { event: 'done', data: '{}' },
    ]);
  });

  it('handles CRLF line endings and a final block without a trailing blank line', async () => {
    const messages = await collect(streamOf('event: token\r\ndata: a\r\n\r\nevent: done\r\ndata: {}'));
    expect(messages.map((m) => m.event)).toEqual(['token', 'done']);
  });
});
