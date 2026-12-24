import { mkdir, cp, writeFile, readFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'dist');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
const online = Boolean(process.env.DATABASE_URL);
if (process.env.VERCEL && !online) throw new Error('Conecte DATABASE_URL antes de publicar o painel online.');
if (online) await import('./migrate.mjs');
for (const name of ['index.html', 'catalogo.html', 'produto.html', 'personalize.html', 'sobre.html', 'contato.html', 'entrega.html', 'css', 'js', 'assets', 'data']) {
  await cp(resolve(root, name), resolve(output, name), { recursive: true });
}
await mkdir(resolve(output, 'admin'), { recursive: true });
if (online) await cp(resolve(root, 'admin'), resolve(output, 'admin'), { recursive: true });
else {
  await mkdir(resolve(output, 'api'), { recursive: true });
  await writeFile(resolve(output, 'api/site-settings'), await readFile(resolve(root, 'data/site-settings.json')));
  await writeFile(resolve(output, 'admin/index.html'), '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Administração · chicnelos</title><style>body{margin:0;background:#f7f4ef;color:#4b1427;font:18px system-ui;display:grid;min-height:100svh;place-items:center}main{max-width:540px;padding:32px}a{color:inherit}</style><main><h1>Administração</h1><p>Conecte o banco na hospedagem para ativar o painel online.</p><a href="/">Voltar ao catálogo</a></main></html>');
}
console.log('Catálogo público gerado em dist. Dados privados e servidor local excluídos.');
