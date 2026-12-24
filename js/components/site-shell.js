import { getSiteDesign, applyDesign } from '../services/design-service.js';
import { siteConfig } from '../config/site.js';
import { createWhatsAppUrl } from '../services/whatsapp-service.js';
import { initScrollReveal } from './scroll-reveal.js';
const $ = selector => document.querySelector(selector);
$('#year').textContent = new Date().getFullYear();
const menu = $('.menu-toggle');
menu.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', String(open)); $('#main-nav').classList.toggle('open', open); });
$('.search-toggle').addEventListener('click', () => { const open = $('#search-panel').hidden; $('#search-panel').hidden = !open; $('.search-toggle').setAttribute('aria-expanded', String(open)); if (open) $('#search-input').focus(); });
$('#search-panel').addEventListener('submit', event => { event.preventDefault(); location.href = `catalogo.html?q=${encodeURIComponent($('#search-input').value)}`; });
const url = createWhatsAppUrl(siteConfig.whatsappNumber, siteConfig.whatsappMessage);
if (url) { document.querySelectorAll('.nav-actions .contact-trigger').forEach(link=>{link.textContent='WhatsApp';link.dataset.copy='global.whatsapp';}); document.querySelectorAll('.contact-trigger, #main-contact').forEach(link => { link.href=url; link.target='_blank'; link.rel='noopener noreferrer'; }); if ($('#main-contact')) $('#main-contact').textContent='Conversar pelo WhatsApp';if($('#main-contact'))$('#main-contact').dataset.copy='contact.whatsapp';document.querySelectorAll('.nav-actions, #contato .section-wrap').forEach(area=>{const instagram=document.createElement('a');instagram.href=siteConfig.instagramUrl;instagram.target='_blank';instagram.rel='noopener noreferrer';instagram.className='button instagram-button';instagram.textContent='Instagram';instagram.dataset.copy='global.instagram';area.append(instagram);}); if ($('#contact-status')) $('#contact-status').textContent='Converse com a chicnelos para confirmar os detalhes do seu pedido.';if($('#contact-status'))$('#contact-status').dataset.copy='contact.message'; }
for (const link of document.querySelectorAll('#main-nav a')) if (link.pathname === location.pathname) link.setAttribute('aria-current','page');
document.querySelectorAll('.home-callout,.shipping-layout,.page-help,.inspiration-grid > a').forEach(el=>el.setAttribute('data-reveal',''));
initScrollReveal();

const floatingWhatsApp=document.createElement('a');
floatingWhatsApp.className='floating-whatsapp';
floatingWhatsApp.href=createWhatsAppUrl(siteConfig.whatsappNumber,'Olá, chicnelos! Vim pelo site e gostaria de saber mais sobre os chinelos personalizados. Podem me ajudar?');
floatingWhatsApp.target='_blank';floatingWhatsApp.rel='noopener noreferrer';floatingWhatsApp.setAttribute('aria-label','Conversar com a chicnelos pelo WhatsApp');
const whatsappIcon=document.createElement('img');whatsappIcon.src='https://cdn.simpleicons.org/whatsapp/ffffff';whatsappIcon.alt='';whatsappIcon.width=27;whatsappIcon.height=27;
const whatsappLabel=document.createElement('span');whatsappLabel.textContent='WhatsApp';whatsappLabel.dataset.copy='global.floating';floatingWhatsApp.append(whatsappIcon,whatsappLabel);document.body.append(floatingWhatsApp);

getSiteDesign().then(settings=>{applyDesign(settings);window.dispatchEvent(new Event('site-design-ready'));});
