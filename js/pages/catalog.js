import {getSiteDesign} from '../services/design-service.js';
import {copyText} from '../services/content-service.js';
const contentDesign=await getSiteDesign();
import { getProducts } from '../services/catalog-service.js';
const $ = selector => document.querySelector(selector);
let products = [];
let category = 'all';
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function buildFilters(){ const filters=document.querySelector('.filters');filters.replaceChildren();for(const value of ['all',...new Set(products.map(p=>p.category))]){const button=document.createElement('button');button.dataset.filter=value;button.textContent=value==='all'?copyText(contentDesign,'catalog.all'):value;button.className=value==='all'?'active':'';button.setAttribute('aria-pressed',String(value==='all'));filters.append(button);}}
let renderVersion = 0;
async function render(animate = false) {
 const version = ++renderVersion;
 const grid = $('#products');
 grid.getAnimations().forEach(animation => animation.cancel());
 if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) { await grid.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(8px)'}],{duration:120,easing:'ease-in'}).finished.catch(()=>{}); }
 if (version !== renderVersion) return;
 const query = normalize($('#catalog-search').value.trim());
 const filtered = products.filter(product => (category === 'all' || category === product.category) && normalize(`${product.name} ${product.description} ${product.category || ''}`).includes(query));
 $('#products').replaceChildren();
 $('#catalog-status').textContent = filtered.length ? copyText(contentDesign,'catalog.result-count').replace('{quantidade}',String(filtered.length)) : copyText(contentDesign,'catalog.empty');
 for (const product of filtered) {
  const card = document.createElement('article'); card.className = 'product-card';
  const button = document.createElement('a'); button.href = `produto.html?id=${encodeURIComponent(product.id)}`; button.className = 'product-open'; button.setAttribute('aria-label', `Ver detalhes de ${product.name}`);
  const wrap = document.createElement('div'); wrap.className = 'image-wrap';
  const img = document.createElement('img'); img.src = product.images[0]; img.alt = product.name; img.loading = 'lazy'; wrap.append(img); button.append(wrap);

  const label = document.createElement('p'); label.className = 'product-category'; label.textContent = product.category || 'Inspiração chicnelos';
  const name = document.createElement('h3'); name.textContent = product.name;
  const desc = document.createElement('p'); desc.textContent = product.description;
  const details = document.createElement('a'); details.href = `produto.html?id=${encodeURIComponent(product.id)}`; details.className = 'product-detail-link'; details.textContent = copyText(contentDesign,'catalog.details'); details.setAttribute('aria-label', `Ver detalhes e consultar ${product.name}`);
  card.append(button, label, name, desc, details); $('#products').append(card);
  if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) card.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],{duration:360,delay:Math.min($('#products').children.length * 35,180),easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'});
 }
}
function setFilter(value) { category = value; document.querySelectorAll('[data-filter]').forEach(button => { const active = button.dataset.filter === category; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); }); render(true); }
document.querySelector('.filters').addEventListener('click', event => {const button=event.target.closest('[data-filter]');if(button)setFilter(button.dataset.filter);});
document.querySelectorAll('[data-category-link]').forEach(link => link.addEventListener('click', () => setFilter(link.dataset.categoryLink)));
$('#catalog-search').addEventListener('input', () => render());
const initialQuery = new URLSearchParams(location.search).get('q');
if (initialQuery) $('#catalog-search').value = initialQuery;
try { products = await getProducts(); buildFilters(); render(); } catch { $('#catalog-status').textContent = copyText(contentDesign,'catalog.error'); }

