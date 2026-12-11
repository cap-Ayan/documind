import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ChatTurn } from '@/hooks/use-chat';
import { Message } from './message';

const source = (index: number) => ({
  index,
  documentId: 'doc',
  documentName: 'resume.pdf',
  chunkIndex: index,
  score: 0.8,
  content: 'text',
});

const render = (content: string) => {
  const turn: ChatTurn = { id: '1', role: 'assistant', content, status: 'done', sources: [source(1), source(2)] };
  return renderToStaticMarkup(<Message turn={turn} />);
};

describe('Message', () => {
  it('renders Markdown instead of showing raw asterisks', () => {
    const html = render('**Profile**\n\n* **Name:** Ayan Panda\n* Kolkata');
    expect(html).toContain('<strong>Profile</strong>');
    expect(html).toContain('<li><strong>Name:</strong> Ayan Panda</li>');
    expect(html).not.toContain('**');
  });

  it('turns [n] into citation chips, including back-to-back ones', () => {
    const html = render('Based in Kolkata [1][2].');
    expect(html.match(/class="cite"/g)).toHaveLength(2);
    expect(html).toContain('title="resume.pdf, part 2"');
  });

  it('leaves unknown citation numbers and real links alone', () => {
    const html = render('See [9] and [docs](https://example.com).');
    expect(html).toContain('[9]');
    expect(html).toContain('href="https://example.com"');
  });

  it('does not render raw HTML from the model', () => {
    expect(render('<img src=x onerror=alert(1)>')).not.toContain('<img');
  });
});
