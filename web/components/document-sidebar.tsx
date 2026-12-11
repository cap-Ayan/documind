'use client';

import { useRef, useState, type DragEvent } from 'react';
import { useDeleteDocument, useDocuments, useUploadDocument } from '@/hooks/use-documents';
import { formatBytes, formatDate } from '@/lib/format';
import { FileIcon, TrashIcon, UploadIcon } from './icons';

const ACCEPT = '.pdf,.txt,.md,.markdown';

interface Props {
  selected: Set<string>;
  onToggle: (id: string) => void;
}

export function DocumentSidebar({ selected, onToggle }: Props) {
  const documents = useDocuments();
  const upload = useUploadDocument();
  const remove = useDeleteDocument();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const uploadFiles = async (files: FileList | null) => {
    // One at a time: each upload is parsed and embedded before the next starts.
    for (const file of Array.from(files ?? [])) {
      try {
        await upload.mutateAsync(file);
      } catch {
        break; // upload.error is shown below
      }
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void uploadFiles(e.dataTransfer.files);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center border-b border-line px-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">Documents</p>
      </div>

      <div className="p-3">
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-[12px] border border-dashed px-3 py-5 text-center transition-colors ${
            dragging ? 'border-accent bg-accent/5' : 'border-line-strong hover:bg-tint'
          } ${upload.isPending ? 'pointer-events-none opacity-60' : ''}`}
        >
          <UploadIcon className="text-subtle" />
          <span className="text-[13px] text-fg">{upload.isPending ? 'Reading and indexing…' : 'Upload or drop files'}</span>
          <span className="text-[11.5px] text-subtle">PDF, TXT or Markdown</span>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            multiple
            className="sr-only"
            onChange={(e) => void uploadFiles(e.target.files)}
          />
        </label>
        {upload.error && <p className="mt-2 text-[12px] text-danger">{upload.error.message}</p>}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {documents.isPending && <p className="px-2 text-[13px] text-subtle">Loading…</p>}
        {documents.error && <p className="px-2 text-[13px] text-danger">{documents.error.message}</p>}
        {documents.data?.length === 0 && (
          <p className="px-2 text-[13px] leading-relaxed text-subtle">
            No documents yet. Upload one to start asking questions.
          </p>
        )}
        {!!documents.data?.length && (
          <p className="px-2 pb-2 text-[11.5px] text-subtle">Tick documents to limit the search to them.</p>
        )}

        <ul className="space-y-0.5">
          {documents.data?.map((doc) => (
            <li key={doc.id} className="group flex items-center gap-2 rounded-[9px] px-2 py-2 hover:bg-tint">
              <input
                type="checkbox"
                checked={selected.has(doc.id)}
                onChange={() => onToggle(doc.id)}
                aria-label={`Include ${doc.name} in search`}
                className="size-3.5 shrink-0 accent-[var(--color-accent)]"
              />
              <FileIcon className="shrink-0 text-subtle" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px]" title={doc.name}>{doc.name}</p>
                <p className="font-mono text-[11px] text-subtle">
                  {doc.chunkCount} parts · {formatBytes(doc.sizeBytes)} · {formatDate(doc.createdAt)}
                </p>
              </div>
              <button
                aria-label={`Delete ${doc.name}`}
                disabled={remove.isPending}
                onClick={() => {
                  if (confirm(`Delete "${doc.name}"? This can't be undone.`)) remove.mutate(doc.id);
                }}
                className="grid size-7 shrink-0 place-items-center rounded-md text-subtle opacity-100 hover:bg-line hover:text-danger md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
              >
                <TrashIcon width={14} height={14} />
              </button>
            </li>
          ))}
        </ul>
        {remove.error && <p className="px-2 pt-2 text-[12px] text-danger">{remove.error.message}</p>}
      </div>
    </div>
  );
}
