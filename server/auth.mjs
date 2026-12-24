import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';
import { randomBytes, scrypt as rawScrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { validateSettings } from './site-settings.mjs';
const scrypt=promisify(rawScrypt);
const file=new URL('./private/admin.json',import.meta.url);
const sessions=new Map();
let failureCount=0,blockedUntil=0,queue=Promise.resolve();
const recoveryHash=code=>createHash('sha256').update(code.trim()).digest('hex');
const tokenOf=req=>(req.headers.cookie||'').split(';').map(c=>c.trim()).find(c=>c.startsWith('chicnelos_session='))?.slice(18);
export async function credentials(){try{const data=JSON.parse(await readFile(file,'utf8'));return data.users?data:{users:[data]};}catch(error){if(error.code==='ENOENT')return {users:[]};throw error;}}
async function persist(data){await mkdir(new URL('./private/',import.meta.url),{recursive:true,mode:0o700});const temp=new URL('./private/admin.tmp',import.meta.url);await writeFile(temp,JSON.stringify(data),{mode:0o600});await rename(temp,file);}
function session(req){const token=tokenOf(req),value=sessions.get(token);if(!value||value.expiry<Date.now()){sessions.delete(token);return null;}return value;}
export function authenticated(req){return Boolean(session(req));}
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
function fail(){failureCount++;if(failureCount>=8){blockedUntil=Date.now()+300000;failureCount=0;}}
function valid(data){return typeof data.username==='string'&&data.username.trim().length>=3&&data.username.length<=80&&typeof data.password==='string'&&data.password.length>=6&&data.password.length<=256;}
async function newUser(username,password){const salt=randomBytes(16).toString('hex'),code=randomBytes(24).toString('hex');return {user:{username:username.trim(),salt,hash:(await scrypt(password,salt,64)).toString('hex'),recoveryHash:recoveryHash(code)},code};}
function login(res,user){const token=randomBytes(32).toString('hex');for(const [key,value] of sessions)if(value.expiry<Date.now())sessions.delete(key);sessions.set(token,{username:user.username,expiry:Date.now()+8*3600000});res.setHeader('Set-Cookie',`chicnelos_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800`);}
export async function authApi(req,res,path){const previous=queue;let release;queue=new Promise(resolve=>{release=resolve;});await previous;try{await handle(req,res,path);}finally{release();}}
async function handle(req,res,path){
 const store=await credentials(),current=session(req);
 if(path==='/api/site-settings'&&req.method==='GET'){json(res,200,{settings:store.siteSettings||null});return;}
 if(path==='/api/admin/appearance-state'&&req.method==='GET'){if(!current){json(res,401,{error:'Entre para gerenciar a aparência.'});return;}json(res,200,{locked:Boolean(store.designLocked),canUndo:Boolean(store.designHistory?.length)});return;}
 if(path==='/api/admin/profile'&&req.method==='GET'){if(!current){json(res,401,{error:'Entre para abrir seu perfil.'});return;}const user=store.users.find(u=>u.username===current.username);if(!user){json(res,401,{error:'Sessão inválida.'});return;}json(res,200,{username:user.username,displayName:user.displayName||user.username,bio:user.bio||'',avatar:user.avatar||''});return;}
 if(path==='/api/admin/status'&&req.method==='GET'){json(res,200,{initialized:store.users.length>0,authenticated:Boolean(current),username:current?.username});return;}
 if(path==='/api/admin/users'&&req.method==='GET'){if(!current){json(res,401,{error:'Entre para gerenciar administradores.'});return;}json(res,200,{users:store.users.map(u=>({username:u.username,hasRecovery:Boolean(u.recoveryHash)}))});return;}
 const routes=['setup','login','logout','users','recover','recovery-code','profile','settings','settings-lock','settings-undo'];
 if(!routes.some(route=>path===`/api/admin/${route}`)||req.method!=='POST'){json(res,404,{error:'Não encontrado.'});return;}
 if(req.headers.origin!==`http://${req.headers.host}`){json(res,403,{error:'Origem inválida.'});return;}
 if(path==='/api/admin/logout'){sessions.delete(tokenOf(req));res.setHeader('Set-Cookie','chicnelos_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0');json(res,200,{ok:true});return;}
 if(['/api/admin/users','/api/admin/recovery-code','/api/admin/profile','/api/admin/settings','/api/admin/settings-lock','/api/admin/settings-undo'].includes(path)&&!current){json(res,401,{error:'Entre para gerenciar administradores.'});return;}
 if(Date.now()<blockedUntil){json(res,429,{error:'Muitas tentativas. Aguarde 5 minutos.'});return;}
 let body='';for await(const chunk of req){body+=chunk;if(body.length>(path==='/api/admin/profile'?400000:path==='/api/admin/settings'?300000:20000)){json(res,413,{error:'Dados muito grandes.'});return;}}
 let data;try{data=JSON.parse(body);}catch{json(res,400,{error:'Dados inválidos.'});return;}
 if(path==='/api/admin/settings-lock'){if(typeof data.locked!=='boolean'){json(res,400,{error:'Estado de bloqueio inválido.'});return;}store.designLocked=data.locked;await persist(store);json(res,200,{ok:true,locked:store.designLocked,canUndo:Boolean(store.designHistory?.length)});return;}
 if(path==='/api/admin/settings-undo'){if(store.designLocked){json(res,423,{error:'Desbloqueie a aparência antes de reverter.'});return;}if(!store.designHistory?.length){json(res,400,{error:'Não há uma versão anterior para reverter.'});return;}store.siteSettings=store.designHistory.pop();await persist(store);json(res,200,{ok:true,settings:store.siteSettings,canUndo:Boolean(store.designHistory.length)});return;}
 if(path==='/api/admin/settings'){
  if(store.designLocked){json(res,423,{error:'A personalização está bloqueada. Desbloqueie antes de salvar.'});return;}
  try{const settings=validateSettings(data);store.designHistory=[...(store.designHistory||[]),store.siteSettings||null].slice(-10);store.siteSettings=settings;await persist(store);json(res,200,{ok:true,settings});}catch(error){json(res,400,{error:error.message});}return;
 }
 if(path==='/api/admin/profile'){
  const user=store.users.find(u=>u.username===current.username);if(!user){json(res,401,{error:'Sessão inválida.'});return;}
  if(typeof data.username!=='string'||data.username.trim().length<3||data.username.length>80||typeof data.displayName!=='string'||!data.displayName.trim()||data.displayName.length>80||typeof data.bio!=='string'||data.bio.length>250||typeof data.avatar!=='string'||data.avatar.length>350000||data.avatar!==''&&!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data.avatar)){json(res,400,{error:'Revise usuário, nome, apresentação e foto (até 250 KB).'});return;}
  const username=data.username.trim();if(store.users.some(u=>u!==user&&u.username.toLowerCase()===username.toLowerCase())){json(res,409,{error:'Este nome de usuário já está em uso.'});return;}
  const old=user.username;user.username=username;user.displayName=data.displayName.trim();user.bio=data.bio.trim();user.avatar=data.avatar;await persist(store);
  for(const [token,value] of sessions){if(value.username===old){if(token===tokenOf(req))value.username=username;else sessions.delete(token);}}
  json(res,200,{ok:true,username:user.username,displayName:user.displayName,bio:user.bio,avatar:user.avatar});return;
 }
 if(path==='/api/admin/recovery-code'){
 const user=store.users.find(u=>u.username===current.username);if(!user){json(res,401,{error:'Sessão inválida.'});return;}
 const code=randomBytes(24).toString('hex');user.recoveryHash=recoveryHash(code);await persist(store);json(res,200,{ok:true,recoveryCode:code,username:user.username});return;
 }
 if(path==='/api/admin/recover'){
 if(typeof data.code!=='string'||data.code.length>100||typeof data.password!=='string'||data.password.length<6||data.password.length>256){json(res,400,{error:'Informe seu código de recuperação e uma senha de ao menos 6 caracteres.'});return;}
 const hash=Buffer.from(recoveryHash(data.code),'hex');const user=store.users.find(u=>u.recoveryHash&&timingSafeEqual(Buffer.from(u.recoveryHash,'hex'),hash));
 if(!user){fail();json(res,401,{error:'Código de recuperação inválido.'});return;}
 const replacement=await newUser(user.username,data.password);Object.assign(user,replacement.user);await persist(store);for(const [token,value] of sessions)if(value.username===user.username)sessions.delete(token);failureCount=0;json(res,200,{ok:true,username:user.username,recoveryCode:replacement.code});return;
 }
 if(path==='/api/admin/setup'||path==='/api/admin/users'){
 if(path==='/api/admin/setup'&&store.users.length){json(res,409,{error:'Administrador já configurado.'});return;}
 if(!valid(data)){json(res,400,{error:'Use um usuário de ao menos 3 caracteres e uma senha de ao menos 6 caracteres.'});return;}
 if(store.users.some(u=>u.username.toLowerCase()===data.username.trim().toLowerCase())){json(res,409,{error:'Este usuário já existe.'});return;}
 if(store.users.length>=30){json(res,400,{error:'Limite de administradores atingido.'});return;}
 const {user,code}=await newUser(data.username,data.password);store.users.push(user);await persist(store);if(path==='/api/admin/setup')login(res,user);json(res,200,{ok:true,recoveryCode:code,username:user.username});return;
 }
 if(typeof data.username!=='string'||typeof data.password!=='string'||data.username.length>80||data.password.length>256){json(res,400,{error:'Usuário ou senha inválidos.'});return;}
 const user=store.users.find(u=>u.username===data.username.trim());const hash=await scrypt(data.password,user?.salt||'unregistered-account',64);
 if(!user||!timingSafeEqual(hash,Buffer.from(user.hash,'hex'))){fail();json(res,401,{error:'Usuário ou senha incorretos.'});return;}
 failureCount=0;login(res,user);json(res,200,{ok:true});
}
