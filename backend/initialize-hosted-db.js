import { readFile } from 'node:fs/promises';
import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  const schema = await readFile(new URL('./database.sql', import.meta.url), 'utf8');
  const upgrade = await readFile(new URL('./creator_page_upgrade.sql', import.meta.url), 'utf8');
  await pool.query(`BEGIN; ${schema}\n${upgrade}\nCOMMIT;`);
} finally {
  await pool.end();
}
