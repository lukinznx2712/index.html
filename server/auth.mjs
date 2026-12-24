import { randomBytes, scrypt as rawScrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { validateSettings } from './site-settings.mjs';
import { cloud, loadState, loadPublicState, saveState as persist, readSession, putSession, removeSession, invalidateUserSessions, consumeAttempt } from './database.mjs';
import { json, validOrigin, readJSON } from './http.mjs';
import { contentApi } from './content.mjs';
const scrypt=promisify(rawScrypt);
let failureCount=0,blockedUntil=0,queue=Promise.resolve();
const recoveryHash=code=>createHash('sha256').update(code.trim()).digest('hex');
const tokenOf=req=>(req.headers.cookie||'').split(';').map(c=>c.trim()).find(c=>c.startsWith('chicnelos_session='))?.slice(18);
export const credentials=loadState;
const session=req=>readSession(tokenOf(req));
export async function authenticated(req){const current=await session(req);if(!current)return false;const store=await credentials();return store.users.some(user=>user.username===current.username);}
function fail(){failureCount++;if(failureCount>=8){blockedUntil=Date.now()+300000;failureCount=0;}}
function valid(data){return typeof data.username==='string'&&data.username.trim().length>=3&&data.username.length<=80&&typeof data.password==='string'&&data.password.length>=6&&data.password.length<=256;}
async function newUser(username,password){const salt=randomBytes(16).toString('hex'),code=randomBytes(24).toString('hex');return {user:{username:username.trim(),salt,hash:(await scrypt(password,salt,64)).toString('hex'),recoveryHash:recoveryHash(code)},code};}
async function login(res,user){const token=randomBytes(32).toString('hex');await putSession(token,{username:user.username,expiry:Date.now()+8*3600000});res.setHeader('Set-Cookie',`chicnelos_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${cloud?'; Secure':''}`);}
export async function authApi(req,res,path){let release=()=>{};if(!cloud){const previous=queue;queue=new Promise(resolve=>{release=resolve;});await previous;}try{await handle(req,res,path);}catch(error){console.error('Chicnelos API:',error.code||error.status||'unexpected');if(!res.headersSent)json(res,error.status||503,{error:error.status?error.message:'Serviço indisponível. Confira a conexão do banco e tente novamente.'});}finally{release();}}
async function handle(req,res,path){
 const publicRead=req.method==='GET'&&(['/api/site-settings','/api/catalog','/api/banners'].includes(path)||path.startsWith('/api/images/'));
 const store=publicRead?(path.startsWith('/api/images/')?{}:await loadPublicState()):await credentials();let current=publicRead?null:await session(req);
 if(current&&!store.users.some(user=>user.username===current.username))current=null;
 if(await contentApi(req,res,path,store,current))return;
 if(path==='/api/site-settings'&&req.method==='GET'){json(res,200,{settings:store.siteSettings||null});return;}
 if(path==='/api/admin/appearance-state'&&req.method==='GET'){if(!current){json(res,401,{error:'Entre para gerenciar a aparência.'});return;}json(res,200,{locked:Boolean(store.designLocked),canUndo:Boolean(store.designHistory?.length)});return;}
 if(path==='/api/admin/profile'&&req.method==='GET'){if(!current){json(res,401,{error:'Entre para abrir seu perfil.'});return;}const user=store.users.find(u=>u.username===current.username);if(!user){json(res,401,{error:'Sessão inválida.'});return;}json(res,200,{username:user.username,displayName:user.displayName||user.username,bio:user.bio||'',avatar:user.avatar||''});return;}
 if(path==='/api/admin/status'&&req.method==='GET'){json(res,200,{initialized:cloud||store.users.length>0,authenticated:Boolean(current),username:current?.username});return;}
 if(path==='/api/admin/users'&&req.method==='GET'){if(!current){json(res,401,{error:'Entre para gerenciar administradores.'});return;}json(res,200,{users:store.users.map(u=>({username:u.username,hasRecovery:Boolean(u.recoveryHash)}))});return;}
 const routes=['setup','login','logout','users','recover','recovery-code','profile','settings','settings-lock','settings-undo'];
 if(!routes.some(route=>path===`/api/admin/${route}`)||req.method!=='POST'){json(res,404,{error:'Não encontrado.'});return;}
 if(!validOrigin(req)){json(res,403,{error:'Origem inválida.'});return;}
 if(path==='/api/admin/setup'&&cloud){json(res,403,{error:'O cadastro inicial online é reservado ao proprietário.'});return;}
 if(path==='/api/admin/logout'){await removeSession(tokenOf(req));res.setHeader('Set-Cookie',`chicnelos_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${cloud?'; Secure':''}`);json(res,200,{ok:true});return;}
 if(['/api/admin/users','/api/admin/recovery-code','/api/admin/profile','/api/admin/settings','/api/admin/settings-lock','/api/admin/settings-undo'].includes(path)&&!current){json(res,401,{error:'Entre para gerenciar administradores.'});return;}
 if(!cloud&&Date.now()<blockedUntil){json(res,429,{error:'Muitas tentativas. Aguarde 5 minutos.'});return;}
 if(['/api/admin/login','/api/admin/recover','/api/admin/setup'].includes(path)){
  const ip=cloud?req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||'unknown':req.socket?.remoteAddress||'local';
  if(!await consumeAttempt(`access:${ip}`,12,300000)){json(res,429,{error:'Muitas tentativas. Aguarde 5 minutos.'});return;}
 }
 const data=await readJSON(req,path==='/api/admin/profile'?400000:path==='/api/admin/settings'?300000:20000);
 if(path==='/api/admin/settings-lock'){if(typeof data.locked!=='boolean'){json(res,400,{error:'Estado de bloqueio inválido.'});return;}store.designLocked=data.locked;await persist(store);json(res,200,{ok:true,locked:store.designLocked,canUndo:Boolean(store.designHistory?.length)});return;}
 if(path==='/api/admin/settings-undo'){if(store.designLocked){json(res,423,{error:'Desbloqueie a aparência antes de reverter.'});return;}if(!store.designHistory?.length){json(res,400,{error:'Não há uma versão anterior para reverter.'});return;}store.siteSettings=store.designHistory.pop();await persist(store);json(res,200,{ok:true,settings:store.siteSettings,canUndo:Boolean(store.designHistory.length)});return;}
 if(path==='/api/admin/settings'){
  if(store.designLocked){json(res,423,{error:'A personalização está bloqueada. Desbloqueie antes de salvar.'});return;}
  let settings;try{settings=validateSettings(data);}catch(error){json(res,400,{error:error.message});return;}store.designHistory=[...(store.designHistory||[]),store.siteSettings||null].slice(-10);store.siteSettings=settings;await persist(store);json(res,200,{ok:true,settings});return;
 }
 if(path==='/api/admin/profile'){
  const user=store.users.find(u=>u.username===current.username);if(!user){json(res,401,{error:'Sessão inválida.'});return;}
  if(typeof data.username!=='string'||data.username.trim().length<3||data.username.length>80||typeof data.displayName!=='string'||!data.displayName.trim()||data.displayName.length>80||typeof data.bio!=='string'||data.bio.length>250||typeof data.avatar!=='string'||data.avatar.length>350000||data.avatar!==''&&!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data.avatar)){json(res,400,{error:'Revise usuário, nome, apresentação e foto (até 250 KB).'});return;}
  const username=data.username.trim();if(store.users.some(u=>u!==user&&u.username.toLowerCase()===username.toLowerCase())){json(res,409,{error:'Este nome de usuário já está em uso.'});return;}
  const old=user.username;user.username=username;user.displayName=data.displayName.trim();user.bio=data.bio.trim();user.avatar=data.avatar;await persist(store);
  await invalidateUserSessions(old,tokenOf(req),username);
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
 const replacement=await newUser(user.username,data.password);Object.assign(user,replacement.user);await persist(store);await invalidateUserSessions(user.username);failureCount=0;json(res,200,{ok:true,username:user.username,recoveryCode:replacement.code});return;
 }
 if(path==='/api/admin/setup'||path==='/api/admin/users'){
 if(path==='/api/admin/setup'&&store.users.length){json(res,409,{error:'Administrador já configurado.'});return;}
 if(!valid(data)){json(res,400,{error:'Use um usuário de ao menos 3 caracteres e uma senha de ao menos 6 caracteres.'});return;}
 if(store.users.some(u=>u.username.toLowerCase()===data.username.trim().toLowerCase())){json(res,409,{error:'Este usuário já existe.'});return;}
 if(store.users.length>=30){json(res,400,{error:'Limite de administradores atingido.'});return;}
 const {user,code}=await newUser(data.username,data.password);store.users.push(user);await persist(store);if(path==='/api/admin/setup')await login(res,user);json(res,200,{ok:true,recoveryCode:code,username:user.username});return;
 }
 if(typeof data.username!=='string'||typeof data.password!=='string'||data.username.length>80||data.password.length>256){json(res,400,{error:'Usuário ou senha inválidos.'});return;}
 if(cloud&&!store.users.length){
  const username=process.env.INITIAL_ADMIN_USERNAME||'admin',password=process.env.INITIAL_ADMIN_PASSWORD;
  if(!username||!password||!valid({username,password})){json(res,503,{error:'O proprietário precisa configurar o acesso inicial na hospedagem.'});return;}
  const expected=await scrypt(password,'chicnelos-initial-owner',64),supplied=await scrypt(data.password,'chicnelos-initial-owner',64);
  if(data.username.trim()!==username.trim()||!timingSafeEqual(expected,supplied)){json(res,401,{error:'Usuário ou senha incorretos.'});return;}
  const {user,code}=await newUser(username,password);store.users.push(user);await persist(store);await login(res,user);json(res,200,{ok:true,username:user.username,recoveryCode:code});return;
 }
 const user=store.users.find(u=>u.username===data.username.trim());const hash=await scrypt(data.password,user?.salt||'unregistered-account',64);
 if(!user||!timingSafeEqual(hash,Buffer.from(user.hash,'hex'))){fail();json(res,401,{error:'Usuário ou senha incorretos.'});return;}
 failureCount=0;await login(res,user);json(res,200,{ok:true});
}
