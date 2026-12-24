export const DRAFT_KEY = 'chicnelos.catalog.draft.v1';
export async function getProducts({ includeInactive = false } = {}) {
 const response = await fetch(new URL('../../data/products.json', import.meta.url));
 if (!response.ok) throw new Error('Não foi possível carregar o catálogo.');
 const data = await response.json();
 let products = data.products;
 try { const draft = JSON.parse(localStorage.getItem(DRAFT_KEY)); if (Array.isArray(draft)) products = draft; } catch { /* Use published data when local drafts cannot be read. */ }
 if (!Array.isArray(products)) throw new Error('Formato de catálogo inválido.');
 products = products.map(product => ({...product, category: ({mar:'Conchas e mar',floral:'Flores e brilho'}[product.category] || product.category)}));
 return includeInactive ? products : products.filter(product => product.active === true);
}
