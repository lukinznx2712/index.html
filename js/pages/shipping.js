import {getSiteDesign} from '../services/design-service.js';
import {applyCopy,copyText,formatCopy} from '../services/content-service.js';
const contentDesign=await getSiteDesign();
import { siteConfig } from '../config/site.js';
import { createWhatsAppUrl } from '../services/whatsapp-service.js';
const input=document.querySelector('#shipping-cep');
input.addEventListener('input',()=>{ const digits=input.value.replace(/\D/g,'').slice(0,8);input.value=digits.length>5?`${digits.slice(0,5)}-${digits.slice(5)}`:digits; });
const requestedQuantity=Number(new URLSearchParams(location.search).get('quantidade'));
if(Number.isInteger(requestedQuantity)&&requestedQuantity>=1&&requestedQuantity<=999)document.querySelector('#shipping-quantity').value=requestedQuantity;
const money=value=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value);
document.querySelector('#shipping-form').addEventListener('submit',event=>{
 event.preventDefault();
 const cep=input.value.replace(/\D/g,'');const quantity=Number(document.querySelector('#shipping-quantity').value);
 const error=document.querySelector('#shipping-error');error.textContent='';
 if(!/^\d{8}$/.test(cep)||/^0{8}$/.test(cep)||!Number.isInteger(quantity)||quantity<1||quantity>999){error.textContent=copyText(contentDesign,'shipping.validation');return;}
 const prefix=Number(cep.slice(0,2));
 // Illustrative business simulation. These bands are not a Correios quote.
 const base=prefix>=1&&prefix<=19?[20,35]:prefix>=20&&prefix<=39||prefix>=80?[30,55]:[40,75];
 const extra=Math.ceil((quantity-1)/2)*10;
 const low=base[0]+extra,high=base[1]+extra;
 const formatted=`${cep.slice(0,5)}-${cep.slice(5)}`;
 const summary=formatCopy(contentDesign,'shipping.message',{quantidade:quantity,cep:formatted,minimo:money(low),maximo:money(high)});
 const result=document.querySelector('#shipping-result');
 result.innerHTML='<p class="eyebrow" data-copy="entrega.15">SIMULAÇÃO INDICATIVA</p><h3 id="shipping-range"></h3><p id="shipping-details"></p><p class="notice" data-copy="entrega.16">Faixa ilustrativa calculada por região e quantidade. Não é tarifa dos Correios e pode diferir do valor real. A embalagem, o peso e o prazo serão confirmados no atendimento.</p><p data-copy="entrega.17">Prazo de entrega sob consulta, além do prazo de produção.</p><a id="shipping-contact" class="button button-wine" target="_blank" rel="noopener noreferrer" data-copy="entrega.18">Confirmar frete com a marca</a><button id="copy-shipping" class="text-link copy-button" data-copy="entrega.19">Copiar dados da consulta</button><p id="copy-status" role="status"></p>';
 document.querySelector('#shipping-range').textContent=`${money(low)} a ${money(high)}`;
 document.querySelector('#shipping-details').textContent=formatCopy(contentDesign,'shipping.details',{cep:formatted,quantidade:quantity});
 document.querySelector('#shipping-contact').href=createWhatsAppUrl(siteConfig.whatsappNumber,summary)||siteConfig.instagramUrl;
 applyCopy(contentDesign);
 document.querySelector('#copy-shipping').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(summary);document.querySelector('#copy-status').textContent=copyText(contentDesign,'shipping.copied');}catch{document.querySelector('#copy-status').textContent=summary;}});
});
