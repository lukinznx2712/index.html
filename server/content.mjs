import { readFile } from 'node:fs/promises';
import { saveState, saveImage, readImage, consumeAttempt } from './database.mjs';
import { json, validOrigin, readJSON } from './http.mjs';
const initial = JSON.parse(await readFile(new URL('../data/products.json', import.meta.url), 'utf8')).products;
const imagePath = value => typeof value === 'string' && (/^assets\/images\/(products|banners)\/[\w.-]+\.(jpg|jpeg|png|webp)$/.test(value) || /^\/api\/images\/[a-f0-9-]{36}$/.test(value));
function validateProducts(products) {
  if (!Array.isArray(products) || products.length > 100) throw new Error('Use até 100 produtos.');
  const ids = new Set();
  return products.map(p => {
    if (!p || typeof p.id !== 'string' || !/^[\w-]{1,80}$/.test(p.id) || ids.has(p.id) || typeof p.name !== 'string' || !p.name.trim() || p.name.length > 100 || typeof p.description !== 'string' || !p.description.trim() || p.description.length > 1000 || typeof p.category !== 'string' || !p.category.trim() || p.category.length > 60 || typeof p.active !== 'boolean' || !(p.startingPrice === null || typeof p.startingPrice === 'number' && Number.isFinite(p.startingPrice) && p.startingPrice >= 0 && p.startingPrice <= 1000000) || !Array.isArray(p.images) || !p.images.length || p.images.length > 6 || !p.images.every(imagePath)) throw new Error('Revise os dados e as fotos dos produtos.');
    ids.add(p.id);
    return { id: p.id, name: p.name.trim(), description: p.description.trim(), category: p.category.trim(), active: p.active, startingPrice: p.startingPrice, images: [...p.images], inspirationOnly: true };
  });
}
export async function contentApi(req, res, path, store, current) {
  if (req.method === 'GET' && path.startsWith('/api/images/')) {
    const id = path.slice('/api/images/'.length);
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id)) { json(res, 404, { error: 'Imagem não encontrada.' }); return true; }
    const image = await readImage(id);
    if (!image) { json(res, 404, { error: 'Imagem não encontrada.' }); return true; }
    res.writeHead(200, { 'Content-Type': image.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
    res.end(Buffer.from(image.base64, 'base64')); return true;
  }
  if (req.method === 'GET' && ['/api/catalog', '/api/admin/catalog'].includes(path)) {
    if (path.includes('/admin/') && !current) { json(res, 401, { error: 'Entre para abrir o catálogo administrativo.' }); return true; }
    const products = store.products || initial;
    json(res, 200, { products: path.includes('/admin/') ? products : products.filter(p => p.active), revision: store.catalogRevision || 0 }); return true;
  }
  if (req.method === 'GET' && path === '/api/banners') { json(res, 200, { images: store.bannerImages || {} }); return true; }
  if (!['/api/admin/catalog', '/api/admin/banners', '/api/admin/images'].includes(path)) return false;
  if (!current) { json(res, 401, { error: 'Entre para editar o site.' }); return true; }
  if (req.method !== 'POST') { json(res, 405, { error: 'Método não permitido.' }); return true; }
  if (!validOrigin(req)) { json(res, 403, { error: 'Origem inválida.' }); return true; }
  const data = await readJSON(req, path.endsWith('/images') ? 1450000 : 300000);
  if (path.endsWith('/catalog')) {
    if (data.revision !== (store.catalogRevision || 0)) { json(res, 409, { error: 'O catálogo mudou em outra aba. Atualize a página antes de salvar.' }); return true; }
    let products; try { products = validateProducts(data.products); } catch (error) { json(res, 400, { error: error.message }); return true; }
    store.products = products; store.catalogRevision = (store.catalogRevision || 0) + 1;
    await saveState(store); json(res, 200, { ok: true, products, revision: store.catalogRevision }); return true;
  }
  if (path.endsWith('/banners')) {
    if (!Number.isInteger(data.index) || data.index < 0 || data.index > 2 || !(data.image === null || imagePath(data.image))) { json(res, 400, { error: 'Destaque ou foto inválidos.' }); return true; }
    store.bannerImages ||= {};
    if (data.image === null) delete store.bannerImages[data.index]; else store.bannerImages[data.index] = data.image;
    await saveState(store); json(res, 200, { ok: true }); return true;
  }
  if (!await consumeAttempt(`images:${current.username}`, 240, 60000)) { json(res, 429, { error: 'Muitas fotos enviadas. Aguarde um minuto.' }); return true; }
  const match = typeof data.image === 'string' && data.image.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) { json(res, 400, { error: 'Envie uma foto JPG, PNG ou WebP.' }); return true; }
  const bytes = Buffer.from(match[2], 'base64'), mime = match[1];
  const valid = mime === 'image/jpeg' ? bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) : mime === 'image/png' ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!valid || bytes.length > 1048576) { json(res, 400, { error: 'A foto precisa ser válida e ter até 1 MB.' }); return true; }
  const image = await saveImage(mime, bytes); json(res, 201, { ok: true, image }); return true;
}
