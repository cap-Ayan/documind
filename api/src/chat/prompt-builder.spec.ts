import { RetrievedChunk } from '../retrieval/retrieval.types';
import { PromptBuilder, SYSTEM_PROMPT } from './prompt-builder';

const source = (name: string, chunkIndex: number, content: string): RetrievedChunk => ({
  id: `${name}-${chunkIndex}`,
  documentId: name,
  documentName: name,
  chunkIndex,
  content,
  score: 0.9,
  embedding: [],
});

describe('PromptBuilder', () => {
  const builder = new PromptBuilder();

  it('numbers sources so the model can cite them, and puts history between system and question', () => {
    const history = [
      { role: 'user' as const, content: 'hi' },
      { role: 'assistant' as const, content: 'hello' },
    ];
    const messages = builder.build('What is the refund window?', [
      source('policy.pdf', 0, 'Refunds within 30 days.'),
      source('faq.md', 4, 'Contact support.'),
    ], history);

    expect(messages[0]).toEqual({ role: 'system', content: SYSTEM_PROMPT });
    expect(messages.slice(1, 3)).toEqual(history);
    const last = messages[3];
    expect(last.role).toBe('user');
    expect(last.content).toContain('[1] policy.pdf (part 1)\nRefunds within 30 days.');
    expect(last.content).toContain('[2] faq.md (part 5)\nContact support.');
    expect(last.content).toMatch(/Question: What is the refund window\?$/);
  });

  it('tells the model when nothing was found', () => {
    const messages = builder.build('anything?', []);
    expect(messages).toHaveLength(2);
    expect(messages[1].content).toContain('(no matching sources were found)');
  });
});
