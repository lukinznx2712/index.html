export const DRAFT_KEY = 'chicnelos.catalog.draft.v1';
let revision;
export async function getProducts({ includeInactive = false } = {}) {
 let response = await fetch(includeInactive ? '/api/admin/catalog' : '/api/catalog', { cache: 'no-store' });
 if (response.status === 404 && !includeInactive) response = await fetch(new URL('../../data/products.json', import.meta.url));
 if (!response.ok) throw new Error('Não foi possível carregar o catálogo.');
 const data = await response.json();
 if (includeInactive) revision = data.revision;
 let products = data.products;
 if (!Array.isArray(products)) throw new Error('Formato de catálogo inválido.');
 products = products.map(product => ({...product, category: ({mar:'Conchas e mar',floral:'Flores e brilho'}[product.category] || product.category)}));
 return includeInactive ? products : products.filter(product => product.active === true);
}
export async function publishProducts(products) {
 const {adminRequest,publishImage} = await import('./admin-api.js');
 const published=[];
 for (const product of products) published.push({...product,images:await Promise.all(product.images.map(publishImage))});
 const result=await adminRequest('/api/admin/catalog',{products:published,revision});
 revision=result.revision;
 return result.products;
}
