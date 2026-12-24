import {copyDefaults} from '../config/copy.js';
export function copyText(settings,key,fallback=''){const value=settings?.content?.[key];return typeof value==='string'?value:(copyDefaults[key]??fallback);}
export function applyCopy(settings,doc=document){doc.querySelectorAll('[data-copy]').forEach(element=>{const key=element.dataset.copy;const value=copyText(settings,key);const attr=element.dataset.copyAttribute;if(attr==='placeholder'||attr==='content'){element.setAttribute(attr,value);return;}element.textContent=value;if(value.includes('\n'))element.style.whiteSpace='pre-line';});}

export function formatCopy(settings,key,values){return copyText(settings,key).replace(/\{(\w+)\}/g,(match,name)=>Object.hasOwn(values,name)?String(values[name]):match);}
