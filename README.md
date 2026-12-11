# DocuMind

Chat with your documents. Upload PDFs, text or Markdown, ask questions, and get streamed answers that cite the exact passages they came from.

**Stack:** NestJS · TypeScript · PostgreSQL + pgvector · LangChain · Google Gemini · Next.js · TanStack Query · Tailwind CSS

## How it works

```
Upload:  file ─► parser (PDF / text) ─► chunker ─► embeddings ─► Postgres (pgvector)

Ask:     question ─► embedding ─► vector search (top 20) ─► MMR re-rank (top 5)
                  ─► grounded prompt with numbered sources ─► streamed answer [1][2]
```

- **Retrieval-augmented generation (RAG):** the model only sees the passages retrieved for the question, and is told to cite them and to say so when the answer isn't there.
- **Re-ranking:** Maximal Marginal Relevance picks passages that are relevant but not near-duplicates of each other, so the 5 passages sent to the model cover more ground.
- **Streaming:** answers stream over Server-Sent Events. Closing the tab stops generation, so you don't pay for unused tokens.

## Getting started

Requirements: Node.js 22+, Docker (for the database), a Google Gemini API key (free: see below).

```bash
# 1. Configuration: put your Gemini key in OPENAI_API_KEY (everything else has working defaults)
cp .env.example .env

# 2. Database: Postgres 17 with pgvector
docker compose up -d

# 3. API (http://localhost:4000)
cd api
npm install
npm run db:migrate
npm run start:dev

# 4. Web app (http://localhost:3000), in a second terminal
cd web
npm install
npm run dev
```

## Getting a free Gemini API key

1. Open [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and sign in with a Google account.
2. Click **Create API key** (accept the terms if asked). No credit card is needed.
3. Copy the key and paste it into `.env` as `OPENAI_API_KEY=...`.

The free tier has rate limits per minute and per day (check the **Rate limits** page in AI Studio), so large PDFs upload slowly. Google may use data sent on the free tier to improve its products, so don't upload confidential documents.

## Configuration

Every setting lives in the root [`.env`](.env.example), shared by both apps. The API validates it at startup and refuses to start with a clear message if something is missing or inconsistent.

| Variable | Required | Default | What it does |
|---|---|---|---|
| `OPENAI_API_KEY` | **yes** | | Your **Gemini** API key (name kept from the original OpenAI setup) |
| `OPENAI_CHAT_MODEL` | | `gemini-3.5-flash` | Gemini model that writes answers |
| `OPENAI_EMBEDDING_MODEL` | | `gemini-embedding-001` | Gemini model that creates vectors |
| `EMBEDDING_DIMENSIONS` | | `768` | Vector size (768 or 1536); fixed once the table exists |
| `POSTGRES_USER` / `_PASSWORD` / `_DB` / `_PORT` | | `documind` / `documind` / `documind` / `5433` | Local database container |
| `DATABASE_URL` | **yes** | | Connection string the API uses |
| `API_PORT` | | `4000` | API port |
| `CORS_ORIGIN` | | `http://localhost:3000` | Allowed web origins, comma-separated |
| `MAX_UPLOAD_MB` | | `20` | Upload size limit |
| `CHUNK_SIZE` / `CHUNK_OVERLAP` | | `1000` / `200` | Characters per chunk / shared between chunks |
| `RETRIEVAL_CANDIDATES` / `RETRIEVAL_TOP_K` | | `20` / `5` | Passages fetched / passages sent to the model |
| `RERANKER` | | `mmr` | `mmr` or `none` |
| `MMR_LAMBDA` | | `0.7` | 1 = pure relevance, 0 = pure variety |
| `NEXT_PUBLIC_API_URL` | | `http://localhost:4000` | Where the browser reaches the API |

## API

| Method | Path | Description |
|---|---|---|
| `POST` | `/documents` | Upload one file (`multipart/form-data`, field `file`) |
| `GET` | `/documents` | List documents |
| `DELETE` | `/documents/:id` | Delete a document and its chunks |
| `POST` | `/chat` | `{ question, documentIds?, history? }` → SSE stream: `sources`, `token`…, `done` or `error` |
| `GET` | `/health` | Checks the database connection |

## Project structure

```
api/src
├── ai/                 Ports (EmbeddingProvider, ChatModel) + Gemini adapters
├── config/             Typed, validated environment
├── database/           Postgres pool (global module)
├── documents/          Upload pipeline: parsers, chunker, repository, controller
│   ├── parsers/        One class per file format + a registry that picks one
│   └── chunking/       Text splitter behind a TextChunker interface
├── retrieval/          Vector search port, re-ranking strategies, RetrievalService
├── chat/               Prompt building, streaming answer, SSE controller
└── health/
web/
├── app/                Next.js App Router entry, providers, global styles
├── components/         Workspace, document sidebar, chat panel, message
├── hooks/              useDocuments (TanStack Query), useChat (streaming state)
└── lib/                API client, SSE reader, shared types
```

## Design notes

- **Dependency inversion:** services depend on interfaces (`EmbeddingProvider`, `ChatModel`, `DocumentRepository`, `ChunkSearch`, `Reranker`, `TextChunker`) bound to injection tokens. Only `AiModule` knows about Gemini, and only `PgDocumentRepository` knows about SQL. Switching to OpenAI, Anthropic or another vector store means writing one adapter. (The project moved from OpenAI to Mistral to Gemini this way: each time, two new adapter classes and a two-line change in `AiModule`.)
- **Open/closed:** a new file format is a new `DocumentParser` class added to the parser list; nothing else changes. A new re-ranking strategy is a new `Reranker`.
- **Interface segregation:** writes (`DocumentRepository`) and vector search (`ChunkSearch`) are separate contracts, even though one Postgres class implements both.
- **Single responsibility:** parsing, chunking, embedding, storage, retrieval, prompt building and streaming each live in their own class.
- **Patterns:** Adapter (Gemini behind ports), Strategy (re-rankers, parsers), Registry (parser selection), Repository (data access), Factory providers (config-driven wiring).
- **Safety:** validated request bodies (unknown fields rejected), parameterised SQL, upload size and type limits, uploads kept in memory and never written to disk, document text treated as untrusted in the prompt, database writes in a transaction.

## Tests

```bash
cd api && npm test   # re-ranking, prompt building, ingestion pipeline, env validation
cd web && npm test   # SSE stream parsing
```

## Not included yet

- Login or per-user documents: everyone using one deployment shares the same documents.
- Rate limiting on the API.
- Background ingestion: uploads are processed during the request, so very large PDFs take a while.
- OCR for scanned PDFs.
