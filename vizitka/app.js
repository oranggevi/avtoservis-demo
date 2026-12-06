/* Сайт-визитка автосервиса: анимации, вкладки цен, отзывы, персонализация демо.
   Демо-адрес можно подстроить под клиента: ?name=Название&city=Город&addr=Адрес&phone=Телефон&theme=light
   (темы: night, light, workshop). Те же параметры передаются в кнопку «Записаться» на сайт записи. */
'use strict';
(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const root=document.documentElement;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');

// ---------- данные автосервиса ----------
const INFO={name:'Привод',city:'Москва',addr:'ул. Заводская, 12, бокс 4',phone:'8 900 000-00-00',map:''};
const THEMES=[{id:'night',name:'Ночной гараж'},{id:'light',name:'Светлый сервис'},{id:'workshop',name:'Мастерская'}];
const DEMO=true; // в демо показываем полоску с выбором темы
const q=new URLSearchParams(location.search);
const KEYS=['name','city','addr','phone'];
KEYS.forEach(k=>{const v=(q.get(k)||'').trim();if(v)INFO[k]=v.slice(0,80)});
let theme=q.get('theme');if(!THEMES.some(t=>t.id===theme))theme='night';

const fullAddr=()=>[INFO.city,INFO.addr].filter(Boolean).join(', ');
const telHref=()=>'tel:'+INFO.phone.replace(/[^\d+]/g,'');

function paint(){
  root.dataset.theme=theme;
  const tc=getComputedStyle(root).getPropertyValue('--bg').trim();
  const m=$('meta[name=theme-color]');if(m&&tc)m.content=tc;
  $$('[data-info]').forEach(e=>{const k=e.dataset.info;e.textContent=k==='fulladdr'?fullAddr():(INFO[k]||'')});
  $$('[data-letter]').forEach(e=>e.textContent=(INFO.name.trim().charAt(0)||'А').toUpperCase());
  $$('[data-tel]').forEach(e=>e.href=telHref());
  const map=INFO.map||'https://2gis.ru/search/'+encodeURIComponent(fullAddr());
  $$('[data-map]').forEach(e=>e.href=map);
  // кнопки записи ведут на сайт записи с теми же параметрами
  const p=new URLSearchParams();KEYS.forEach(k=>{if(q.get(k))p.set(k,INFO[k])});p.set('theme',theme);
  $$('[data-book]').forEach(e=>e.href='../index.html?'+p.toString());
  document.title='Автосервис «'+INFO.name+'»'+(INFO.city?', '+INFO.city:'')+': ремонт, ТО, диагностика';
  if(DEMO){const bar=$('#demobar');bar.hidden=false;
    $('#demoTheme').innerHTML='Тема: '+THEMES.map(t=>`<button type="button" data-dt="${t.id}" aria-pressed="${t.id===theme}">${t.name}</button>`).join('')}
  placeTabMark();
}
$('#demoTheme').addEventListener('click',e=>{const b=e.target.closest('[data-dt]');if(!b)return;theme=b.dataset.dt;
  const u=new URL(location.href);u.searchParams.set('theme',theme);history.replaceState(null,'',u);paint()});
$('#year').textContent=new Date().getFullYear();

// ---------- шапка, полоса прокрутки, нижняя панель ----------
const nav=$('#nav'),bar=$('#progress'),mbar=$('#mbar'),hero=$('.hero');
let ticking=false;
function onScroll(){
  const y=scrollY,h=document.documentElement.scrollHeight-innerHeight;
  nav.classList.toggle('solid',y>10);
  bar.style.transform='scaleX('+(h>0?Math.min(1,y/h):0)+')';
  mbar.classList.toggle('show',y>hero.offsetHeight*.6&&y<h-80);
  timeline();ticking=false}
addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(onScroll)}},{passive:true});
addEventListener('resize',()=>{placeTabMark();onScroll()});

// мобильное меню
const burger=$('#burger'),mnav=$('#mnav');
function menu(open){burger.setAttribute('aria-expanded',open);mnav.hidden=!open}
burger.addEventListener('click',()=>menu(mnav.hidden));
mnav.addEventListener('click',e=>{if(e.target.closest('a'))menu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!mnav.hidden){menu(false);burger.focus()}});

// подсветка текущего раздела в меню
const links=$$('.links a');
const secObs=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting)links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+en.target.id))}),{rootMargin:'-45% 0px -50% 0px'});
links.forEach(a=>{const s=$(a.getAttribute('href'));if(s)secObs.observe(s)});

// ---------- появление блоков и счётчики ----------
function count(el){
  const to=parseFloat(el.dataset.count),dec=+el.dataset.dec||0,fmt=v=>v.toLocaleString('ru-RU',{minimumFractionDigits:dec,maximumFractionDigits:dec});
  if(reduce){el.textContent=fmt(to);return}
  const dur=1400+Math.min(800,to/5),t0=performance.now();
  (function step(t){const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,4);el.textContent=fmt(to*e);if(k<1)requestAnimationFrame(step)})(t0)}
const io=new IntersectionObserver(es=>es.forEach(en=>{if(!en.isIntersecting)return;const el=en.target;el.classList.add('in');
  $$('[data-count]',el).forEach(count);if(el.matches('[data-count]'))count(el);io.unobserve(el)}),{threshold:.15,rootMargin:'0px 0px -40px 0px'});
$$('.rv,.map').forEach(e=>io.observe(e));
$$('.hero .rv').forEach(e=>requestAnimationFrame(()=>setTimeout(()=>e.classList.add('in'),60)));
setTimeout(()=>$$('.hero [data-count]').forEach(count),700);
$$('.hero [data-count]').forEach(e=>e.closest('.rv').classList.add('in'));

// ---------- свет за курсором на карточках услуг ----------
$$('.svc').forEach(c=>c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();
  c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px')}));

// «магнитные» кнопки
if(!reduce&&matchMedia('(hover:hover)').matches)$$('.mag').forEach(b=>{
  b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();
    b.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.15}px,${(e.clientY-r.top-r.height/2)*.25-2}px)`});
  b.addEventListener('pointerleave',()=>b.style.transform='')});

// ---------- вкладки цен ----------
const tabs=$$('[role=tab]'),mark=$('.tabmark');
function placeTabMark(){const t=tabs.find(x=>x.getAttribute('aria-selected')==='true');if(!t||!mark)return;
  mark.style.width=t.offsetWidth+'px';mark.style.top=t.offsetTop+'px';mark.style.transform=`translateX(${t.offsetLeft}px)`}
function selectTab(t,focus){tabs.forEach(x=>{const on=x===t;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;$('#'+x.getAttribute('aria-controls')).hidden=!on});
  if(focus)t.focus();placeTabMark()}
tabs.forEach((t,i)=>{t.addEventListener('click',()=>selectTab(t));
  t.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();selectTab(tabs[(i+d+tabs.length)%tabs.length],true)}})});

// ---------- шаги: линия заполняется при прокрутке ----------
const tl=$('#tl'),fill=$('#tlfill'),steps=$$('#tl li');
function timeline(){if(!tl)return;const r=tl.getBoundingClientRect(),vh=innerHeight;
  const p=Math.max(0,Math.min(1,(vh*.75-r.top)/(r.height+vh*.25)));
  fill.style.setProperty('--p',p);
  steps.forEach((s,i)=>s.classList.toggle('lit',s.getBoundingClientRect().top<vh*.7))}

// ---------- отзывы ----------
const track=$('#rtrack'),cards=$$('.rcard',track),dots=$('#rdots');
let cur=0,auto;
dots.innerHTML=cards.map((_,i)=>`<button type="button" aria-label="Отзыв ${i+1}"></button>`).join('');
const dotBtns=$$('button',dots);
function go(i){cur=(i+cards.length)%cards.length;track.scrollTo({left:cards[cur].offsetLeft-track.offsetLeft,behavior:reduce?'auto':'smooth'})}
function mark2(){const x=track.scrollLeft;let best=0;cards.forEach((c,i)=>{if(Math.abs(c.offsetLeft-track.offsetLeft-x)<Math.abs(cards[best].offsetLeft-track.offsetLeft-x))best=i});
  cur=best;dotBtns.forEach((d,i)=>d.setAttribute('aria-current',i===cur));cards.forEach((c,i)=>c.classList.toggle('cur',i===cur))}
track.addEventListener('scroll',()=>requestAnimationFrame(mark2),{passive:true});
$('#rprev').addEventListener('click',()=>{go(cur-1);restart()});
$('#rnext').addEventListener('click',()=>{go(cur+1);restart()});
dots.addEventListener('click',e=>{const i=dotBtns.indexOf(e.target);if(i>=0){go(i);restart()}});
function restart(){clearInterval(auto);if(!reduce)auto=setInterval(()=>{const end=track.scrollLeft+track.clientWidth>=track.scrollWidth-4;go(end?0:cur+1)},6000)}
const rev=$('#rev');rev.addEventListener('pointerenter',()=>clearInterval(auto));rev.addEventListener('pointerleave',restart);
rev.addEventListener('focusin',()=>clearInterval(auto));
mark2();restart();

// ---------- вопросы: плавное раскрытие ----------
$$('.faq details').forEach(d=>{const s=$('summary',d),body=$('.fa',d);
  s.addEventListener('click',e=>{if(reduce)return;e.preventDefault();
    if(d.open){const h=body.offsetHeight;body.animate([{height:h+'px',opacity:1},{height:'0px',opacity:0}],{duration:280,easing:'ease'}).onfinish=()=>d.open=false}
    else{$$('.faq details[open]').forEach(o=>{if(o!==d)o.querySelector('summary').click()});
      d.open=true;const h=body.offsetHeight;body.animate([{height:'0px',opacity:0},{height:h+'px',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.7,.2,1)'})}})});

paint();onScroll();
})();
