import { neon } from '@neondatabase/serverless';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';

export const cloud = Boolean(process.env.VERCEL || process.env.DATABASE_URL);
const privateDir = new URL('./private/', import.meta.url);
let client;
export function database() {
  if (!process.env.DATABASE_URL) throw Object.assign(new Error('Banco online ainda não conectado.'), { status: 503 });
  return client ||= neon(process.env.DATABASE_URL);
}
// Schema creation is a separate migration; requests never create or alter tables.
const digest = value => createHash('sha256').update(value).digest('hex');
const versions = new WeakMap();
export async function loadState() {
  if (cloud) {
    const rows = await database()`SELECT document, version FROM chicnelos_state WHERE id = 'main'`;
    const data = rows[0]?.document || { users: [] };
    versions.set(data, rows[0]?.version || 0);
    return data;
  }
  try {
    const data = JSON.parse(await readFile(new URL('admin.json', privateDir), 'utf8'));
    return data.users ? data : { users: [data] };
  } catch (error) { if (error.code === 'ENOENT') return { users: [] }; throw error; }
}
export async function saveState(data) {
  if (cloud) {
    const version = versions.get(data);
    if (version === undefined) throw new Error('Estado sem versão.');
    const sql = database();
    const result = version === 0
      ? await sql`INSERT INTO chicnelos_state (id, document, version) VALUES ('main', ${JSON.stringify(data)}::jsonb, 1) ON CONFLICT DO NOTHING RETURNING version`
      : await sql`UPDATE chicnelos_state SET document = ${JSON.stringify(data)}::jsonb, version = version + 1 WHERE id = 'main' AND version = ${version} RETURNING version`;
    if (!result.length) throw Object.assign(new Error('Outro administrador salvou uma alteração. Atualize a página e tente novamente.'), { status: 409 });
    versions.set(data, result[0].version);
    return;
  }
  await mkdir(privateDir, { recursive: true, mode: 0o700 });
  const temp = new URL('admin.tmp', privateDir);
  await writeFile(temp, JSON.stringify(data), { mode: 0o600 });
  await rename(temp, new URL('admin.json', privateDir));
}
export async function loadPublicState() {
  if (cloud) {
    const rows = await database()`SELECT document->'products' AS products, document->'bannerImages' AS "bannerImages", document->'siteSettings' AS "siteSettings", document->'catalogRevision' AS "catalogRevision" FROM chicnelos_state WHERE id = 'main'`;
    return rows[0] || {};
  }
  const {products,bannerImages,siteSettings,catalogRevision}=await loadState();
  return {products,bannerImages,siteSettings,catalogRevision};
}

const localSessions = new Map();
export async function readSession(token) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  if (cloud) {
    const rows = await database()`SELECT username, expiry FROM chicnelos_sessions WHERE token_hash = ${digest(token)} AND expiry > ${Date.now()}`;
    return rows[0] || null;
  }
  const value = localSessions.get(token);
  if (!value || value.expiry < Date.now()) { localSessions.delete(token); return null; }
  return value;
}
export async function putSession(token, value) {
  if (cloud) {
    await database()`DELETE FROM chicnelos_sessions WHERE expiry <= ${Date.now()}`;
    await database()`INSERT INTO chicnelos_sessions (token_hash, username, expiry) VALUES (${digest(token)}, ${value.username}, ${value.expiry})`;
  } else localSessions.set(token, value);
}
export async function removeSession(token) {
  if (!token) return;
  if (cloud) await database()`DELETE FROM chicnelos_sessions WHERE token_hash = ${digest(token)}`;
  else localSessions.delete(token);
}
export async function invalidateUserSessions(username, keepToken, replacement) {
  if (cloud) {
    const sql = database();
    if (keepToken) await sql.transaction([
      sql`DELETE FROM chicnelos_sessions WHERE username = ${username} AND token_hash <> ${digest(keepToken)}`,
      sql`UPDATE chicnelos_sessions SET username = ${replacement} WHERE username = ${username} AND token_hash = ${digest(keepToken)}`
    ]);
    else await sql`DELETE FROM chicnelos_sessions WHERE username = ${username}`;
  } else for (const [token, value] of localSessions) if (value.username === username) {
    if (keepToken && token === keepToken) value.username = replacement;
    else localSessions.delete(token);
  }
}

const localLimits = new Map();
export async function consumeAttempt(key, maximum, windowMs) {
  const now = Date.now();
  if (cloud) {
    const rows = await database()`INSERT INTO chicnelos_limits (key, attempts, expires) VALUES (${digest(key)}, 1, ${now + windowMs}) ON CONFLICT (key) DO UPDATE SET attempts = CASE WHEN chicnelos_limits.expires <= ${now} THEN 1 ELSE chicnelos_limits.attempts + 1 END, expires = CASE WHEN chicnelos_limits.expires <= ${now} THEN ${now + windowMs} ELSE chicnelos_limits.expires END RETURNING attempts`;
    return rows[0].attempts <= maximum;
  }
  let value = localLimits.get(key);
  if (!value || value.expires <= now) { value = { attempts: 0, expires: now + windowMs }; localLimits.set(key, value); }
  return ++value.attempts <= maximum;
}

export async function saveImage(mime, bytes) {
  const id = randomUUID();
  if (cloud) await database()`INSERT INTO chicnelos_images (id, mime, bytes) VALUES (${id}, ${mime}, decode(${bytes.toString('base64')}, 'base64'))`;
  else {
    await mkdir(new URL('images/', privateDir), { recursive: true, mode: 0o700 });
    await writeFile(new URL(`images/${id}.json`, privateDir), JSON.stringify({ mime, base64: bytes.toString('base64') }), { mode: 0o600 });
  }
  return `/api/images/${id}`;
}
export async function readImage(id) {
  if (cloud) {
    const rows = await database()`SELECT mime, encode(bytes, 'base64') AS base64 FROM chicnelos_images WHERE id = ${id}`;
    return rows[0] || null;
  }
  try { return JSON.parse(await readFile(new URL(`images/${id}.json`, privateDir), 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
