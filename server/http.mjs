import { cloud } from './database.mjs';
export function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(data));
}
export function validOrigin(req) {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!cloud) return origin === `http://${host}` && /^localhost(?::\d+)?$|^127\.0\.0\.1(?::\d+)?$/.test(host || '');
  const allowed = [process.env.PUBLIC_SITE_URL, process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`, process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`].filter(Boolean);
  return allowed.includes(origin) && origin === `https://${host}`;
}
export async function readJSON(req, limit = 20000) {
  let body = req.body === undefined ? '' : typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  if (req.body === undefined) for await (const chunk of req) {
    body += chunk;
    if (Buffer.byteLength(body) > limit) throw Object.assign(new Error('Dados muito grandes.'), { status: 413 });
  }
  if (Buffer.byteLength(body) > limit) throw Object.assign(new Error('Dados muito grandes.'), { status: 413 });
  let data;
  try { data = JSON.parse(body); } catch { throw Object.assign(new Error('Dados inválidos.'), { status: 400 }); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Object.assign(new Error('Dados inválidos.'), { status: 400 });
  return data;
}
