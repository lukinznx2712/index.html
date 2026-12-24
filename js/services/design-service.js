import {copyDefaults} from '../config/copy.js';
import {applyCopy} from './content-service.js';
export const designDefaults={accent:'#4b1427',background:'#f7f4ef',text:'#35111e',muted:'#75676c',logoBackground:'#4b1427',logoText:'#ffffff',ribbonBackground:'#a21e39',ribbonText:'#ffffff',whatsappColor:'#137c47',bodyFont:'manrope',headingFont:'dm-serif',radius:6,contentWidth:1380,bodySize:16,headingScale:100,brandName:'chicnelos',tagline:'PERSONALIDADE EM CADA DETALHE',ribbonTextContent:'Seu par, sua personalidade. Feito à mão, do seu jeito.',showRibbon:true,showFloatingWhatsapp:true,banners:[{title:'Seu par.\nSeu toque.\nSeu estilo.',eyebrow:'FEITO À MÃO. FEITO PARA VOCÊ.',description:'O conforto que você ama.\nOs detalhes que são a sua cara.',cta:'Conhecer os modelos'},{title:'Pequenos detalhes.\nMuito de você.',eyebrow:'BRILHO EM CADA ESCOLHA',description:'Flores e pedrarias para inspirar\numa combinação com personalidade.',cta:'Encontrar minha inspiração'},{title:'Um presente.\nMuito carinho.',eyebrow:'NATAL COM UM TOQUE SEU',description:'Para quem faz parte da sua história,\num detalhe pensado com amor.',cta:'Escolher um presente'}]};
designDefaults.content={...copyDefaults};
export const fontOptions={manrope:{label:'Manrope — moderna',css:'"Manrope", "Avenir Next", sans-serif'},'dm-serif':{label:'DM Serif Display — editorial',css:'"DM Serif Display", Georgia, serif'},georgia:{label:'Georgia — clássica',css:'Georgia, serif'},system:{label:'Sistema — limpa',css:'system-ui, sans-serif'},trebuchet:{label:'Trebuchet — informal',css:'"Trebuchet MS", sans-serif'}};
let request;
export function getSiteDesign(){if(!request)request=fetch('/api/site-settings').then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>data.settings?{...designDefaults,...data.settings,content:{...copyDefaults,...data.settings.content}}:designDefaults).catch(()=>designDefaults);return request;}
export function applyDesign(settings,doc=document){
 const s={...designDefaults,...settings};const root=doc.documentElement;
 for(const [key,token] of Object.entries({accent:'--color-wine',background:'--color-bg',text:'--color-text',muted:'--color-muted',logoBackground:'--theme-logo-bg',logoText:'--theme-logo-text',ribbonBackground:'--theme-ribbon-bg',ribbonText:'--theme-ribbon-text',whatsappColor:'--theme-whatsapp'}))if(/^#[0-9a-f]{6}$/i.test(s[key]))root.style.setProperty(token,s[key]);
 root.style.setProperty('--color-accent',s.accent);root.style.setProperty('--font-body',(fontOptions[s.bodyFont]||fontOptions.manrope).css);root.style.setProperty('--font-display',(fontOptions[s.headingFont]||fontOptions['dm-serif']).css);
 for(const [key,token,suffix] of [['radius','--radius','px'],['contentWidth','--theme-width','px'],['bodySize','--theme-body-size','px'],['headingScale','--theme-heading-scale','%']])if(Number.isFinite(s[key]))root.style.setProperty(token,s[key]+suffix);
 doc.body?.classList.add('theme-ready');
 doc.querySelectorAll('.brand').forEach(el=>{if(el.firstChild?.nodeType===3)el.firstChild.textContent=s.brandName;const tagline=el.querySelector('span');if(tagline)tagline.textContent=s.tagline;});
 const ribbon=doc.querySelector('.brand-ribbon');if(ribbon){ribbon.hidden=!s.showRibbon;ribbon.querySelector('p').textContent=s.ribbonTextContent;}
 const floating=doc.querySelector('.floating-whatsapp');if(floating)floating.hidden=!s.showFloatingWhatsapp;
 applyCopy(s,doc);
}
