import {getSiteDesign} from '../services/design-service.js';
import { getBanners } from '../services/banner-service.js';
const $ = selector => document.querySelector(selector);
const design=await getSiteDesign();
const slides = (await getBanners()).map((slide,index)=>({...slide,title:design.banners[index].title.split('\n'),eyebrow:design.banners[index].eyebrow,description:design.banners[index].description.split('\n'),cta:design.banners[index].cta}));
let slideIndex = 0;
function setLines(element, lines) { element.replaceChildren(); lines.forEach((line, i) => { if (i) element.append(document.createElement('br')); element.append(document.createTextNode(line)); }); }
function showSlide(index) {
 slideIndex = (index + slides.length) % slides.length;
 const slide = slides[slideIndex];
 setLines($('#hero-title'), slide.title); setLines($('#hero-description'), slide.description);
 $('#hero-eyebrow').textContent = slide.eyebrow;
 $('#hero-image').src = slide.image; $('#hero-image').alt = slide.alt; $('#hero-image').classList.toggle('photo-slide', !slide.cutout); $('#hero-image').classList.toggle('pool-slide', Boolean(slide.pool));
 $('#hero-cta').textContent = slide.cta; $('#hero-cta').href = slide.href;
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){ for(const el of [$('#hero-title'),$('#hero-description'),$('#hero-cta')]){el.getAnimations().forEach(a=>a.cancel());el.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],{duration:500,easing:'cubic-bezier(.2,.7,.2,1)'});}}
 document.querySelectorAll('[data-slide]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.slide) === slideIndex)));
}
document.querySelectorAll('[data-slide]').forEach(button => button.addEventListener('click', () => showSlide(Number(button.dataset.slide))));
document.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => showSlide(slideIndex + Number(button.dataset.step))));
$('.hero').addEventListener('keydown', event => { if (event.key === 'ArrowRight') { event.preventDefault(); showSlide(slideIndex + 1); } if (event.key === 'ArrowLeft') { event.preventDefault(); showSlide(slideIndex - 1); } });


if(new URLSearchParams(location.search).get('destaque')==='piscina') showSlide(1);

let lastWheelChange=0,wheelDistance=0,lastWheelEvent=0;
$('.hero').addEventListener('wheel',event=>{
 if(event.ctrlKey||event.metaKey||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
 const now=performance.now();
 if(now-lastWheelEvent>180)wheelDistance=0;
 lastWheelEvent=now;wheelDistance+=event.deltaY;
 if(Math.abs(wheelDistance)>=35&&now-lastWheelChange>900){showSlide(slideIndex+(wheelDistance>0?1:-1));lastWheelChange=now;wheelDistance=0;}
},{passive:true});
if(new URLSearchParams(location.search).get('destaque')==='natal')showSlide(2);

if(!new URLSearchParams(location.search).has("destaque"))showSlide(0);
