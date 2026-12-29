import 'dotenv/config';
import {readFile} from 'node:fs/promises';
import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL before running npm run migrate');
const client=new pg.Client({connectionString:process.env.DATABASE_URL});
await client.connect();
try {
  await client.query('BEGIN');
  for (const file of ['database.sql','creator_page_upgrade.sql']) {
    await client.query(await readFile(new URL('../'+file,import.meta.url),'utf8'));
  }
  await client.query('COMMIT');
  console.log('Creator pages, analytics and beta registry ready.');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  await client.end();
}
