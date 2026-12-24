import { readFile } from 'node:fs/promises';
import { database } from '../server/database.mjs';
const statements = (await readFile(new URL('../server/schema.sql', import.meta.url), 'utf8')).split(';').map(s => s.trim()).filter(Boolean);
const sql = database();
await sql.transaction(statements.map(statement => sql.query(statement)));
console.log('Estrutura do banco Chicnelos verificada.');
