import http from 'node:http';
import { authApi, authenticated } from './auth.mjs';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (!/^localhost(?::\d+)?$|^127\.0\.0\.1(?::\d+)?$/.test(req.headers.host || '')) { res.writeHead(403); res.end('Host inválido'); return; }
    if(pathname.startsWith('/api/admin/')||pathname==='/api/site-settings'){ await authApi(req,res,pathname);return; }
    const publicAdmin=['/admin/login.html','/admin/js/login.js','/admin/js/password-toggle.js','/admin/css/admin.css'];
    if(pathname.startsWith('/admin') && !publicAdmin.includes(pathname) && !authenticated(req)){res.writeHead(302,{Location:'/admin/login.html','Cache-Control':'no-store'});res.end();return;}
    const parts = pathname.split('/').filter(Boolean);
    if (parts.some(part => part.startsWith('.')) || ['server','docs','tests','node_modules'].includes(parts[0])) { res.writeHead(404); res.end('Não encontrado'); return; }
    const path = resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
    if (!path.startsWith(root + sep) || !types[extname(path)]) { res.writeHead(404); res.end('Não encontrado'); return; }
    const body = await readFile(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)], 'X-Content-Type-Options': 'nosniff', 'Cache-Control':'no-store' }); res.end(body);
  } catch { res.writeHead(404); res.end('Não encontrado'); }
});
const portIndex=process.argv.indexOf('--port');
server.listen(Number(process.env.PORT || (portIndex>=0?process.argv[portIndex+1]:5173)), '127.0.0.1', () => console.log(`chicnelos: http://localhost:${server.address().port}`));
