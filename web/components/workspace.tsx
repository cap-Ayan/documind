'use client';

import { useMemo, useState } from 'react';
import { useDocuments } from '@/hooks/use-documents';
import { ChatPanel } from './chat-panel';
import { DocumentSidebar } from './document-sidebar';
import { MenuIcon } from './icons';

/** Page shell: document sidebar (a drawer on mobile) next to the chat. */
export function Workspace() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { data: documents = [] } = useDocuments();

  // Drop selections for documents that no longer exist.
  const documentIds = useMemo(() => documents.filter((d) => selected.has(d.id)).map((d) => d.id), [documents, selected]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const scope = documentIds.length
    ? `Searching ${documentIds.length} selected document${documentIds.length > 1 ? 's' : ''}`
    : `Searching all ${documents.length} document${documents.length === 1 ? '' : 's'}`;

  return (
    <div className="flex h-dvh overflow-hidden">
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-[300px] max-w-[85vw] border-r border-line bg-bg transition-transform duration-300 md:static md:translate-x-0 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <DocumentSidebar selected={selected} onToggle={toggle} />
      </aside>
      {drawerOpen && (
        <button
          aria-label="Close documents"
          className="fixed inset-0 z-20 bg-black/30 md:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-4">
          <button
            aria-label="Open documents"
            className="grid size-9 place-items-center rounded-[9px] bg-tint text-muted hover:text-fg md:hidden"
            onClick={() => setDrawerOpen(true)}
          >
            <MenuIcon />
          </button>
          <div className="min-w-0">
            <h1 className="text-[15px] font-medium tracking-tight">DocuMind</h1>
            <p className="truncate text-[12px] text-subtle">{scope}</p>
          </div>
        </header>
        <ChatPanel documentIds={documentIds} hasDocuments={documents.length > 0} />
      </main>
    </div>
  );
}
