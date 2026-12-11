-- Applied by `npm run db:migrate`. Idempotent: safe to run more than once.
-- {{EMBEDDING_DIMENSIONS}} is replaced with the value from .env.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS documents (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text        NOT NULL,
  mime_type   text        NOT NULL,
  size_bytes  integer     NOT NULL,
  chunk_count integer     NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chunks (
  id          bigserial PRIMARY KEY,
  document_id uuid    NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  chunk_index integer NOT NULL,
  content     text    NOT NULL,
  embedding   vector({{EMBEDDING_DIMENSIONS}}) NOT NULL,
  UNIQUE (document_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS chunks_embedding_hnsw ON chunks USING hnsw (embedding vector_cosine_ops);
