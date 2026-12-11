import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';
import { ChunkSearch, RetrievedChunk } from '../retrieval/retrieval.types';
import { DocumentRepository, DocumentSummary, NewChunk, NewDocument } from './document.types';

interface DocumentRow {
  id: string;
  name: string;
  mime_type: string;
  size_bytes: number;
  chunk_count: number;
  created_at: Date;
}

interface ChunkRow {
  id: string;
  document_id: string;
  document_name: string;
  chunk_index: number;
  content: string;
  embedding: string;
  score: number;
}

const INSERT_BATCH_SIZE = 100;
const toVector = (embedding: number[]) => `[${embedding.join(',')}]`;

const toSummary = (row: DocumentRow): DocumentSummary => ({
  id: row.id,
  name: row.name,
  mimeType: row.mime_type,
  sizeBytes: row.size_bytes,
  chunkCount: row.chunk_count,
  createdAt: row.created_at,
});

@Injectable()
export class PgDocumentRepository implements DocumentRepository, ChunkSearch {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async create(document: NewDocument, chunks: NewChunk[]): Promise<DocumentSummary> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query<DocumentRow>(
        `INSERT INTO documents (name, mime_type, size_bytes, chunk_count)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [document.name, document.mimeType, document.sizeBytes, chunks.length],
      );
      const saved = rows[0];

      for (let start = 0; start < chunks.length; start += INSERT_BATCH_SIZE) {
        const batch = chunks.slice(start, start + INSERT_BATCH_SIZE);
        const params = batch.flatMap((c) => [saved.id, c.index, c.content, toVector(c.embedding)]);
        const tuples = batch.map((_, i) => `($${i * 4 + 1}, $${i * 4 + 2}, $${i * 4 + 3}, $${i * 4 + 4}::vector)`);
        await client.query(
          `INSERT INTO chunks (document_id, chunk_index, content, embedding) VALUES ${tuples.join(', ')}`,
          params,
        );
      }

      await client.query('COMMIT');
      return toSummary(saved);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async list(): Promise<DocumentSummary[]> {
    const { rows } = await this.pool.query<DocumentRow>('SELECT * FROM documents ORDER BY created_at DESC');
    return rows.map(toSummary);
  }

  async delete(id: string): Promise<boolean> {
    const { rowCount } = await this.pool.query('DELETE FROM documents WHERE id = $1', [id]);
    return (rowCount ?? 0) > 0;
  }

  async searchSimilar(embedding: number[], limit: number, documentIds?: string[]): Promise<RetrievedChunk[]> {
    const { rows } = await this.pool.query<ChunkRow>(
      `SELECT c.id, c.document_id, d.name AS document_name, c.chunk_index, c.content,
              c.embedding::text AS embedding,
              1 - (c.embedding <=> $1::vector) AS score
         FROM chunks c
         JOIN documents d ON d.id = c.document_id
        WHERE $3::uuid[] IS NULL OR c.document_id = ANY($3::uuid[])
        ORDER BY c.embedding <=> $1::vector
        LIMIT $2`,
      [toVector(embedding), limit, documentIds?.length ? documentIds : null],
    );
    return rows.map((r) => ({
      id: r.id,
      documentId: r.document_id,
      documentName: r.document_name,
      chunkIndex: r.chunk_index,
      content: r.content,
      score: Number(r.score),
      embedding: JSON.parse(r.embedding) as number[],
    }));
  }
}
