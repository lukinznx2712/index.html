import {getSiteDesign} from '../services/design-service.js';
import {applyCopy,copyText,formatCopy} from '../services/content-service.js';
const contentDesign=await getSiteDesign();
import { getProducts } from '../services/catalog-service.js';
import { siteConfig } from '../config/site.js';
import { createWhatsAppUrl } from '../services/whatsapp-service.js';
const container = document.querySelector('#product-page');
try {
 const product = (await getProducts()).find(item => item.id === new URLSearchParams(location.search).get('id'));
 if (!product) { container.innerHTML='<h1 data-copy="produto.3">Modelo não encontrado.</h1><p data-copy="produto.4">Esta inspiração não está disponível no catálogo.</p><a class="button button-wine" href="catalogo.html" data-copy="produto.5">Voltar ao catálogo</a>'; }
 else {
  document.title = `${product.name} | chicnelos`;
  container.innerHTML='<a class="back-link" href="catalogo.html" data-copy="produto.6">Voltar ao catálogo</a><div class="product-detail-layout"><div class="product-gallery"><img id="product-photo" alt=""><div id="gallery-thumbnails" class="gallery-thumbnails" aria-label="Fotos do produto"></div></div><div><p class="eyebrow" data-copy="produto.7">INSPIRAÇÃO CHICNELOS</p><h1 id="product-name"></h1><p id="product-description"></p><p id="product-price"></p><p data-copy="produto.8">Consulte cores, tamanhos, valores e possibilidades de personalização com a marca.</p><form id="selection-form" class="selection-form"><h2 class="order-heading" data-copy="produto.9">Monte seu pedido</h2><p class="selection-note" data-copy="produto.10">Escolha tamanho e quantidade. O WhatsApp abre com o modelo, tamanho e quantidade preenchidos. É só enviar a mensagem para a gente conversar.</p><fieldset class="size-options"><legend data-copy="produto.11">Numeração desejada</legend><div class="size-grid" id="size-options"></div></fieldset><p class="selection-note" data-copy="produto.12">Tamanhos sujeitos à confirmação. Selecione a numeração que deseja consultar.</p><label class="quantity-label" for="product-quantity" data-copy="produto.13">Quantidade de pares</label><div class="quantity-control"><button type="button" id="quantity-minus" aria-label="Diminuir quantidade" data-copy="produto.14">−</button><input id="product-quantity" type="number" min="1" max="999" value="1" required><button type="button" id="quantity-plus" aria-label="Aumentar quantidade" data-copy="produto.15">+</button></div><p id="selection-error" class="selection-error" role="alert"></p><p id="request-summary" class="request-summary" aria-live="polite" data-copy="produto.16">Escolha a numeração para preparar a consulta do seu par.</p><button type="submit" id="product-contact" class="button button-wine" data-copy="produto.17">Pedir pelo WhatsApp</button></form><a class="text-link delivery-link" href="entrega.html" data-copy="produto.18">Calcular frete estimado</a><p class="catalog-note" data-copy="produto.19">Fotografia de inspiração. A disponibilidade e o prazo de produção são confirmados no atendimento.</p></div></div>';
  document.querySelector('#product-name').textContent=product.name;
  document.querySelector('#product-description').textContent=product.description;
  const image=document.querySelector('#product-photo'); image.src=product.images[0];image.alt=product.name;
  if(product.images.length>1)product.images.forEach((src,index)=>{const button=document.createElement('button');button.type='button';button.setAttribute('aria-label',`Ver foto ${index+1} de ${product.name}`);button.setAttribute('aria-pressed',String(index===0));const thumb=document.createElement('img');thumb.src=src;thumb.alt=`Foto ${index+1}`;button.append(thumb);button.addEventListener('click',()=>{image.src=src;image.alt=`${product.name}, foto ${index+1}`;document.querySelectorAll('#gallery-thumbnails button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));if(!matchMedia('(prefers-reduced-motion: reduce)').matches)image.animate([{opacity:.4,transform:'scale(.98)'},{opacity:1,transform:'scale(1)'}],{duration:300});});document.querySelector('#gallery-thumbnails').append(button);});
  document.querySelector('#product-price').textContent=Number.isFinite(product.startingPrice)?`${copyText(contentDesign,'product.price-prefix')} ${new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(product.startingPrice)}`:copyText(contentDesign,'product.price-consult');
  const form=document.querySelector('#selection-form');
  const quantity=document.querySelector('#product-quantity');
  const sizes=Array.isArray(product.customization?.sizes)&&product.customization.sizes.length ? product.customization.sizes.map(String) : ['33/34','35/36','37/38','39/40','41/42','43/44'];
  for(const size of sizes){const label=document.createElement('label');label.className='size-choice';const radio=document.createElement('input');radio.type='radio';radio.name='size';radio.value=size;radio.required=true;const text=document.createElement('span');text.textContent=size;label.append(radio,text);document.querySelector('#size-options').append(label);}
  const selected=()=>form.querySelector('input[name="size"]:checked')?.value;
  const validQuantity=()=>Number.isInteger(Number(quantity.value))&&Number(quantity.value)>=1&&Number(quantity.value)<=999;
  function message(){const color=typeof product.color==='string'&&product.color.trim()?`na cor ${product.color.trim()}`:'na combinação de cores e acabamento das fotos';return formatCopy(contentDesign,'product.message',{produto:product.name,cor:color,tamanho:selected(),quantidade:quantity.value,codigo:product.id});}

  function update(){document.querySelector('#selection-error').textContent='';const size=selected();document.querySelector('#request-summary').textContent=size&&validQuantity()?formatCopy(contentDesign,'product.summary',{produto:product.name,tamanho:size,quantidade:quantity.value}):copyText(contentDesign,'product.selection-empty');document.querySelector('.delivery-link').href=`entrega.html?quantidade=${validQuantity()?quantity.value:1}`;}
  form.addEventListener('input',update);
  for(const [id,delta] of [['quantity-minus',-1],['quantity-plus',1]])document.querySelector('#'+id).addEventListener('click',()=>{quantity.value=Math.max(1,Math.min(999,(Number(quantity.value)||1)+delta));update();});
  const validate=()=>{if(!form.reportValidity()||!selected()||!validQuantity()){document.querySelector('#selection-error').textContent=copyText(contentDesign,'product.validation');return false;}return true;};
  form.addEventListener('submit',event=>{event.preventDefault();if(!validate())return;window.open(createWhatsAppUrl(siteConfig.whatsappNumber,message()),'_blank','noopener,noreferrer');});

 }
} catch { container.textContent=copyText(contentDesign,'product.load-error'); }

applyCopy(contentDesign);
