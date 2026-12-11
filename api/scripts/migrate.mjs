// Applies db/schema.sql to DATABASE_URL. Run from the api folder: `npm run db:migrate`.
import { readFile } from 'node:fs/promises';
import pg from 'pg';

const { DATABASE_URL, EMBEDDING_DIMENSIONS = '768' } = process.env;
if (!DATABASE_URL) throw new Error('DATABASE_URL is not set (see ../.env)');
if (!/^\d+$/.test(EMBEDDING_DIMENSIONS)) throw new Error('EMBEDDING_DIMENSIONS must be a whole number');

const sql = (await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8')).replaceAll(
  '{{EMBEDDING_DIMENSIONS}}',
  EMBEDDING_DIMENSIONS,
);

const client = new pg.Client({ connectionString: DATABASE_URL });
await client.connect();
try {
  await client.query(sql);
  console.log(`Schema applied (embedding dimensions: ${EMBEDDING_DIMENSIONS}).`);
} finally {
  await client.end();
}
