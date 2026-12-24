import { initPasswordToggles } from './password-toggle.js';
const $=s=>document.querySelector(s);
initPasswordToggles();
async function users(){const response=await fetch('/api/admin/users');if(!response.ok)throw new Error('Entre novamente para gerenciar administradores.');const data=await response.json();$('#admin-users').replaceChildren();for(const user of data.users){const li=document.createElement('li');li.textContent=user.username;$('#admin-users').append(li);}}
function showCode(data){$('#account-recovery').hidden=false;$('#account-recovery-user').textContent=`Código de recuperação de ${data.username}`;$('#account-recovery-code').textContent=data.recoveryCode;}
async function post(path,data){const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await response.json();if(!response.ok)throw new Error(result.error);return result;}
$('#new-admin-form').addEventListener('submit',async event=>{event.preventDefault();const button=event.submitter;button.disabled=true;$('#account-status').textContent='';try{const result=await post('/api/admin/users',{username:$('#new-admin-username').value.trim(),password:$('#new-admin-password').value});$('#new-admin-form').reset();showCode(result);await users();$('#account-status').textContent='Administrador cadastrado. Guarde o código de recuperação.';}catch(error){$('#account-status').textContent=error.message;}finally{button.disabled=false;}});
$('#generate-recovery').addEventListener('click',async()=>{try{showCode(await post('/api/admin/recovery-code',{}));$('#account-status').textContent='Novo código gerado. Qualquer código anterior deste usuário deixou de funcionar.';}catch(error){$('#account-status').textContent=error.message;}});
users().catch(error=>{$('#account-status').textContent=error.message;});

window.addEventListener('profile-updated',()=>users().catch(error=>{$('#account-status').textContent=error.message;}));
