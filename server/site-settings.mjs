import {copyKeys} from './copy-keys.mjs';
const colors=['accent','background','text','muted','logoBackground','logoText','ribbonBackground','ribbonText','whatsappColor'];
const fonts=['manrope','dm-serif','georgia','system','trebuchet'];
export function validateSettings(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Configuração inválida.');
 const result={};
 for(const key of colors){if(typeof input[key]!=='string'||!/^#[0-9a-f]{6}$/i.test(input[key]))throw Error('Escolha cores válidas.');result[key]=input[key];}
 for(const key of ['bodyFont','headingFont']){if(!fonts.includes(input[key]))throw Error('Escolha uma fonte da lista.');result[key]=input[key];}
 for(const [key,min,max] of [['radius',0,28],['contentWidth',1000,1600],['bodySize',14,20],['headingScale',80,120]]){if(!Number.isFinite(input[key])||input[key]<min||input[key]>max)throw Error('Ajuste as medidas dentro dos limites.');result[key]=input[key];}
 for(const [key,max] of [['brandName',50],['tagline',100],['ribbonTextContent',180]]){if(typeof input[key]!=='string'||!input[key].trim()||input[key].length>max)throw Error('Preencha os textos da marca dentro do limite.');result[key]=input[key].trim();}
 if(typeof input.showRibbon!=='boolean'||typeof input.showFloatingWhatsapp!=='boolean')throw Error('Opções inválidas.');result.showRibbon=input.showRibbon;result.showFloatingWhatsapp=input.showFloatingWhatsapp;
 if(!Array.isArray(input.banners)||input.banners.length!==3)throw Error('Informe os três destaques.');
 result.banners=input.banners.map(b=>{const entry={};for(const [key,max] of [['title',130],['eyebrow',100],['description',220],['cta',60]]){if(typeof b[key]!=='string'||!b[key].trim()||b[key].length>max)throw Error('Revise os textos dos banners.');entry[key]=b[key].trim();}return entry;});
 result.content={};
 if(input.content!==undefined){if(!input.content||typeof input.content!=='object'||Array.isArray(input.content))throw Error('Textos inválidos.');for(const [key,value] of Object.entries(input.content)){if(!copyKeys.has(key)||typeof value!=='string'||value.length>6000)throw Error('Revise os textos das páginas (até 6000 caracteres por campo).');result.content[key]=value;}}
 return result;
}
