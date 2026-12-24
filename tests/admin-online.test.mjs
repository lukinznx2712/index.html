import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, readdir, cp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Readable } from 'node:stream';
import { designDefaults } from '../js/services/design-service.js';

test('ADM online: autenticação, persistência, permissões e publicação', async t => {
  const source = resolve(import.meta.dirname, '..');
  const root = await mkdtemp(join(tmpdir(), 'chicnelos-admin-test-'));
  const savedEnv = Object.fromEntries(['VERCEL','DATABASE_URL','PUBLIC_SITE_URL','INITIAL_ADMIN_USERNAME','INITIAL_ADMIN_PASSWORD'].map(key => [key,process.env[key]]));
  Object.assign(process.env,{VERCEL:'1',DATABASE_URL:'postgresql://test.invalid/isolated',PUBLIC_SITE_URL:'https://site.test',INITIAL_ADMIN_USERNAME:'ownerqa',INITIAL_ADMIN_PASSWORD:'teste123'});
  let db;
  try {
    await mkdir(join(root,'data'));
    for(const name of ['products.json','site-settings.json']) await cp(join(source,'data',name),join(root,'data',name));
    for(const dir of ['server','server-cold','server-local']) {
      await mkdir(join(root,dir));
      for(const entry of await readdir(join(source,'server'),{withFileTypes:true})) if(entry.isFile()) await cp(join(source,'server',entry.name),join(root,dir,entry.name));
    }
    // Only the transport is substituted. Every SQL statement runs in real Postgres/WASM.
    await writeFile(join(root,'test-db.mjs'),`import {PGlite} from ${JSON.stringify(import.meta.resolve('@electric-sql/pglite'))}; export const db=await PGlite.create();`);
    const adapter=join(root,'node_modules/@neondatabase/serverless');await mkdir(adapter,{recursive:true});
    await writeFile(join(adapter,'package.json'),JSON.stringify({type:'module',exports:'./index.mjs'}));
    await writeFile(join(adapter,'index.mjs'),`import {db} from '../../../test-db.mjs';
      export function neon(){
        function query(text,params=[]){return {text,params,then(ok,bad){return db.query(text,params).then(r=>r.rows).then(ok,bad);}};}
        function sql(parts,...params){return query(parts.reduce((text,part,i)=>text+(i?'$'+i:'')+part,''),params);}
        sql.query=query;sql.transaction=queries=>db.transaction(async tx=>{const results=[];for(const q of queries)results.push((await tx.query(q.text,q.params)).rows);return results;});return sql;
      }`);
    ({db}=await import(pathToFileURL(join(root,'test-db.mjs'))));
    await db.exec(await readFile(join(source,'server/schema.sql'),'utf8'));
    const primary=await import(pathToFileURL(join(root,'server/auth.mjs')));
    const cold=await import(pathToFileURL(join(root,'server-cold/auth.mjs')));
    async function request(path,{method='GET',data,cookie,origin='https://site.test',ip='test-ip',api=primary}={}) {
      const req=Readable.from(data===undefined?[]:[JSON.stringify(data)]);
      req.method=method;req.headers={host:'site.test',origin,'x-vercel-forwarded-for':ip,...(cookie?{cookie}:{})};
      const headers={};let status,body;
      const res={headersSent:false,setHeader(key,value){headers[key.toLowerCase()]=value;},writeHead(code,values){status=code;for(const [key,value]of Object.entries(values))headers[key.toLowerCase()]=value;this.headersSent=true;},end(value){body=value;}};
      await api.authApi(req,res,path);
      return {status,headers,data:headers['content-type']?.startsWith('application/json')?JSON.parse(body):body};
    }
    let cookie,otherCookie,photo,products,revision;
    await t.test('bloqueia cadastro público e exige a senha inicial do proprietário',async()=>{
      assert.equal((await request('/api/admin/setup',{method:'POST',data:{username:'intruso',password:'teste123'}})).status,403);
      assert.equal((await request('/api/admin/login',{method:'POST',data:{username:'intruso',password:'teste123'}})).status,401);
      assert.equal((await db.query('SELECT count(*)::int AS n FROM chicnelos_state')).rows[0].n,0);
      const result=await request('/api/admin/login',{method:'POST',data:{username:'ownerqa',password:'teste123'}});
      assert.equal(result.status,200);assert.ok(result.data.recoveryCode);
      assert.match(result.headers['set-cookie'],/HttpOnly/);assert.match(result.headers['set-cookie'],/SameSite=Strict/);assert.match(result.headers['set-cookie'],/Secure/);
      cookie=result.headers['set-cookie'].split(';')[0];
    });
    await t.test('sessão funciona após uma nova instância e permanece privada',async()=>{
      assert.equal((await request('/api/admin/status',{cookie,api:cold})).data.authenticated,true);
      assert.equal((await request('/api/admin/profile')).status,401);
      assert.equal((await request('/api/admin/catalog')).status,401);
      assert.equal((await request('/api/admin/images',{method:'POST',data:{}})).status,401);
      const sessions=(await db.query('SELECT token_hash FROM chicnelos_sessions')).rows;
      assert.ok(sessions.every(row=>!cookie.includes(row.token_hash)));
      const settings=await request('/api/site-settings');assert.deepEqual(Object.keys(settings.data),['settings']);
    });
    await t.test('rejeita origem externa e upload falso; publica foto e produto',async()=>{
      assert.equal((await request('/api/admin/settings-lock',{cookie,method:'POST',origin:'https://externo.test',data:{locked:true}})).status,403);
      assert.equal((await request('/api/admin/images',{cookie,method:'POST',data:{image:'data:image/png;base64,YWJj'}})).status,400);
      const bytes=await readFile(join(source,'assets/icons/favicon-32.png'));
      const upload=await request('/api/admin/images',{cookie,method:'POST',data:{image:`data:image/png;base64,${bytes.toString('base64')}`}});
      assert.equal(upload.status,201);photo=upload.data.image;
      const downloaded=await request(photo,{api:cold});assert.equal(downloaded.status,200);assert.deepEqual(downloaded.data,bytes);
      const catalog=await request('/api/admin/catalog',{cookie});revision=catalog.data.revision;
      products=[{...catalog.data.products[0],id:'teste-online',name:'Produto de teste',images:[photo],active:false}];
      const saved=await request('/api/admin/catalog',{cookie,method:'POST',data:{products,revision}});assert.equal(saved.status,200);revision=saved.data.revision;
      assert.equal((await request('/api/catalog',{api:cold})).data.products.length,0);
      products[0].active=true;
      const published=await request('/api/admin/catalog',{cookie,method:'POST',data:{products,revision}});assert.equal(published.status,200);revision=published.data.revision;
      assert.equal((await request('/api/catalog',{api:cold})).data.products[0].images[0],photo);
      assert.equal((await request('/api/admin/catalog',{cookie,method:'POST',data:{products,revision:0}})).status,409);
    });
    await t.test('salva banner, história, cadeado e reversão entre instâncias',async()=>{
      assert.equal((await request('/api/admin/banners',{cookie,method:'POST',data:{index:2,image:photo}})).status,200);
      assert.equal((await request('/api/banners',{api:cold})).data.images[2],photo);
      const settings=structuredClone(designDefaults);settings.content['sobre.4']='História publicada no teste.';
      assert.equal((await request('/api/admin/settings',{cookie,method:'POST',data:settings})).status,200);
      assert.equal((await request('/api/site-settings',{api:cold})).data.settings.content['sobre.4'],'História publicada no teste.');
      await request('/api/admin/settings-lock',{cookie,method:'POST',data:{locked:true}});
      assert.equal((await request('/api/admin/settings',{cookie,method:'POST',data:settings,api:cold})).status,423);
      await request('/api/admin/settings-lock',{cookie,method:'POST',data:{locked:false}});
      assert.equal((await request('/api/admin/settings-undo',{cookie,method:'POST',data:{}})).status,200);
      assert.equal((await request('/api/site-settings')).data.settings,null);
    });
    await t.test('conflitos de banco não apagam a alteração de outro administrador',async()=>{
      const a=await import(pathToFileURL(join(root,'server/database.mjs'))),b=await import(pathToFileURL(join(root,'server-cold/database.mjs')));
      const one=await a.loadState(),two=await b.loadState();one.marker='preservar';await a.saveState(one);two.marker='sobrescrever';
      await assert.rejects(b.saveState(two),error=>error.status===409);assert.equal((await a.loadState()).marker,'preservar');
    });
    await t.test('renomeia a conta e revoga outras sessões',async()=>{
      otherCookie=(await request('/api/admin/login',{method:'POST',data:{username:'ownerqa',password:'teste123'}})).headers['set-cookie'].split(';')[0];
      assert.equal((await request('/api/admin/profile',{cookie,method:'POST',data:{username:'owner-novo',displayName:'Proprietário',bio:'',avatar:''}})).status,200);
      assert.equal((await request('/api/admin/status',{cookie,api:cold})).data.username,'owner-novo');
      assert.equal((await request('/api/admin/status',{cookie:otherCookie,api:cold})).data.authenticated,false);
      const add=await request('/api/admin/users',{cookie,method:'POST',data:{username:'segundo',password:'abc123'}});assert.equal(add.status,200);
    });
    await t.test('recuperação revoga sessões e login tem limite persistente',async()=>{
      const code=(await request('/api/admin/recovery-code',{cookie,method:'POST',data:{}})).data.recoveryCode;
      assert.equal((await request('/api/admin/recover',{method:'POST',data:{code,password:'nova123'}})).status,200);
      assert.equal((await request('/api/admin/status',{cookie,api:cold})).data.authenticated,false);
      let limited;
      for(let i=0;i<13;i++) limited=await request('/api/admin/login',{method:'POST',ip:'rate-test',api:i%2?primary:cold,data:{username:'segundo',password:'errada'}});
      assert.equal(limited.status,429);
    });
    await t.test('o acesso local continua compatível com o servidor anterior',async()=>{
      delete process.env.VERCEL;delete process.env.DATABASE_URL;
      const local=await import(pathToFileURL(join(root,'server-local/auth.mjs')));
      const req=Readable.from([JSON.stringify({username:'localqa',password:'local123'})]);req.method='POST';req.headers={host:'localhost:5174',origin:'http://localhost:5174'};
      let status;const res={setHeader(){},writeHead(value){status=value;this.headersSent=true;},end(){}};
      await local.authApi(req,res,'/api/admin/setup');assert.equal(status,200);
    });
  } finally {
    if(db)await db.close();
    for(const [key,value]of Object.entries(savedEnv))if(value===undefined)delete process.env[key];else process.env[key]=value;
    await rm(root,{recursive:true,force:true});
  }
});
