/* Сайт автосервиса: визитка и окно записи на одной странице.
   Данные (название, услуги, цены, фото) берутся у app.js через мост window.AS.
   Окно записи открывается кнопками «Записаться» и сразу по ссылке …/#zapis — её присылают боты.
   Наполнение визитки (описание, работы, отзывы, вопросы) хранится в D.site; в демо, пока его нет, показываем пример. */
'use strict';
(function(){
const AS=window.AS;if(!AS)return;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const root=document.documentElement;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- пример наполнения для демо ----------
const DEMO_SITE={
  tagline:'Ремонт без сюрпризов в чеке: сначала цена, потом работа',
  hero:'',posts:2,rating:'4,9',
  works:[
    {photo:'',icon:'brake',title:'Тормоза под ключ',sub:'Kia Rio · колодки и диски'},
    {photo:'',icon:'wheel',title:'Сход-развал',sub:'Hyundai Solaris · 3D-стенд'},
    {photo:'',icon:'engine',title:'ТО-60 000',sub:'Volkswagen Polo · масло, фильтры, свечи'},
    {photo:'',icon:'car',title:'Ходовая',sub:'Lada Vesta · рычаги и стойки'}],
  reviews:[
    {name:'Андрей',car:'Hyundai Solaris',stars:5,text:'Стучало спереди, в другом сервисе насчитали замену всей подвески. Здесь поменяли две стойки стабилизатора, и всё. Старые детали отдали.'},
    {name:'Ольга',car:'Kia Rio',stars:5,text:'Записалась онлайн вечером, утром приехала к своему времени. ТО сделали за час, цена совпала с той, что была на сайте.'},
    {name:'Сергей',car:'Lada Vesta',stars:5,text:'Садился аккумулятор, два раза меняли его в других местах. Тут нашли утечку через плафон багажника. Полгода всё нормально.'},
    {name:'Марина',car:'Volkswagen Polo',stars:4,text:'Колодки и диски поменяли аккуратно. Деталь пришлось ждать до следующего дня, но предупредили заранее.'}],
  faq:[
    {q:'Можно со своими запчастями?',a:'Да. Гарантию на работу даём в любом случае, на сами детали — если покупали у нас.'},
    {q:'Сколько ждать запись?',a:'Обычно есть окно на завтра или послезавтра. Свободное время видно сразу при записи.'},
    {q:'Что если найдёте ещё поломку?',a:'Остановимся и позвоним. Скажем, что нашли и сколько стоит. Решаете вы.'},
    {q:'Как оплатить?',a:'Наличными, картой или переводом. Даём заказ-наряд с перечнем работ и деталей.'}]};
const SITE=()=>AS.D.site||(AS.DEMO?DEMO_SITE:{});
const ACCENTS={'Синий':'#3d8bff','Оранжевый':'#ff9a1f','Красный':'#ff4a5a','Зелёный':'#22c77a','Фиолетовый':'#8b6cff'};
const plural=(n,a,b,c)=>n%10===1&&n%100!==11?a:[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?b:c;

// ---------- первый экран ----------
function paintHero(){const S=SITE(),D=AS.D,m=$('#media');
  $('#tagline').textContent=S.tagline||'Цена видна сразу, мастер подтвердит запись';
  const old=$('img',m);if(old)old.remove();
  if(S.hero){const im=new Image();im.alt='Автосервис '+(D.info.name||'');im.src=S.hero;m.prepend(im);m.classList.add('photo')}else m.classList.remove('photo');
  const n=AS.live().length;$('#stSvc').dataset.to=n;$('#stSvcL').textContent=plural(n,'услуга','услуги','услуг')+' в прайсе';
  if(S.posts){$('#stPosts').dataset.to=S.posts;$('#stPostsL').textContent=plural(S.posts,'пост','поста','постов')+' в работе'}
  else{const a=(D.work&&D.work.ahead)||14;$('#stPosts').dataset.to=a;$('#stPostsL').textContent=plural(a,'день','дня','дней')+' для записи'}
  const ls=AS.live().map(s=>AS.r100(s.l)).filter(x=>x>0);$('#stFrom').textContent=(ls.length?Math.min(...ls):AS.r100(D.diag||800)).toLocaleString('ru-RU');
  $('#year').textContent=new Date().getFullYear()}

// ---------- услуги ----------
const ARR='<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
let flt='pop';
function paintServices(anim){const all=AS.live();const pops=all.filter(s=>s.pop);if(!pops.length)flt='all';
  const items=flt==='pop'?pops:all;
  $('#svcList').innerHTML=(pops.length&&pops.length<all.length?`<div class="cats" role="group" aria-label="Показать"><button type="button" data-f="pop" aria-pressed="${flt==='pop'}">Популярные</button><button type="button" data-f="all" aria-pressed="${flt==='all'}">Все работы · ${all.length}</button></div>`:'')+
  `<div class="sgrid">${items.map((s,i)=>`<a class="srow${anim?' pop-in':''}" style="${anim?'animation-delay:'+Math.min(i,10)*35+'ms':''}" href="#zapis" data-svc="${esc(s.id)}"><span class="t"><b>${esc(s.n)}</b><small>≈ ${AS.dur(s.h)}</small></span><span class="p">от ${AS.rub(AS.r100(s.l))}</span>${ARR}</a>`).join('')}
  <a class="srow diag${anim?' pop-in':''}" href="#zapis" data-diag="1"><span class="t"><b>Не знаю, что сломалось</b><small>Диагностика, ≈ 30–60 мин</small></span><span class="p">от ${AS.rub(AS.r100(AS.D.diag||800))}</span>${ARR}</a></div>`}
$('#svcList').addEventListener('click',e=>{const f=e.target.closest('[data-f]');if(f){flt=f.dataset.f;paintServices(!reduce);return}
  const r=e.target.closest('[data-svc],[data-diag]');if(!r)return;e.preventDefault();const st=AS.st;
  if(r.dataset.diag){st.mode='diag';st.scr='car'}else{st.mode='list';st.sel=new Set([r.dataset.svc]);st.scr='car'}
  AS.reset();openSheet()});

// ---------- работы, отзывы, вопросы ----------
const ICONS={
  brake:'<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="44"/><circle cx="60" cy="60" r="14"/><circle cx="60" cy="60" r="30" stroke-dasharray="3 6"/><path d="M88 26c12 8 20 21 20 34s-6 24-15 32l-9-9c6-6 10-14 10-23s-4-17-10-23z"/><circle cx="60" cy="38" r="3"/><circle cx="81" cy="64" r="3"/><circle cx="47" cy="78" r="3"/><circle cx="41" cy="50" r="3"/></svg>',
  wheel:'<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="48"/><circle cx="60" cy="60" r="34"/><circle cx="60" cy="60" r="8"/><path d="M60 26v26M60 68v26M26 60h26M68 60h26M36 36l18 18M66 66l18 18M84 36 66 54M54 66 36 84"/></svg>',
  engine:'<svg viewBox="0 0 120 120"><path d="M22 50h14l6-10h30l6 10h12v12h8v-8h6v26h-6v-8h-8v14H74l-8 8H40l-6-8H22z"/><path d="M14 58v20M14 68h8M48 40V30h20v10M42 30h32"/><circle cx="58" cy="66" r="9"/></svg>',
  car:'<svg viewBox="0 0 160 100"><path d="M14 64c0-8 4-12 12-14l18-4c8-12 22-18 38-18s26 4 36 16l22 4c8 2 12 6 12 14v6H14z"/><path d="M52 46c6-8 16-12 30-12 12 0 20 3 26 12"/><circle cx="44" cy="72" r="12"/><circle cx="120" cy="72" r="12"/><path d="M8 82h148"/></svg>'};
function paintWorks(){const S=SITE(),D=AS.D;
  let works=S.works&&S.works.length?S.works:(D.photos||[]).map(p=>({photo:p,title:'',sub:''}));
  const about=(D.info.about||'').trim();
  $('#about').hidden=!about;$('#about').textContent=about;
  $('#works').hidden=!works.length&&!about;$('#gal').hidden=!works.length;$('#works .arrows').hidden=works.length<2;
  $('#gal').innerHTML=works.map(w=>`<figure class="work${w.title?'':' bare'}">${w.photo?`<img src="${esc(w.photo)}" alt="${esc(w.title||'Фото автосервиса')}" loading="lazy">`:`<div class="ph">${ICONS[w.icon]||ICONS.car}<em>здесь будет фото</em></div>`}${w.title?`<figcaption><b>${esc(w.title)}</b><span>${esc(w.sub)}</span></figcaption>`:''}</figure>`).join('')}
$$('[data-scroll]').forEach(b=>b.addEventListener('click',()=>{const g=$('#gal');g.scrollBy({left:+b.dataset.scroll*(g.clientWidth*.8),behavior:reduce?'auto':'smooth'})}));
function paintReviews(){const S=SITE(),R=S.reviews||[];$('#reviews').hidden=!R.length;
  $('#rate').innerHTML=S.rating?`<b>${esc(S.rating)}</b><span class="stars" aria-hidden="true">★★★★★</span>`:'';
  $('#revs').innerHTML=R.map((r,i)=>{const n=Math.max(1,Math.min(5,+r.stars||5));return `<figure class="rcard rv${i%3?' d'+(i%3):''}"><div class="stars" aria-label="${n} из 5">${'★'.repeat(n)}${'☆'.repeat(5-n)}</div><blockquote>${esc(r.text)}</blockquote><figcaption><span class="av">${esc((r.name||'?').charAt(0))}</span><span><b>${esc(r.name)}</b><small>${esc(r.car||'')}</small></span></figcaption></figure>`}).join('')}
function paintFaq(){const F=SITE().faq||[];$('#faq').hidden=!F.length;
  $('#faqList').innerHTML=F.map(f=>`<details><summary>${esc(f.q)}<i aria-hidden="true"></i></summary><div class="fa"><p>${esc(f.a)}</p></div></details>`).join('')}
$('#faqList').addEventListener('click',e=>{const s=e.target.closest('summary');if(!s||reduce)return;const d=s.parentElement,body=$('.fa',d);e.preventDefault();
  if(d.open){body.animate([{height:body.offsetHeight+'px',opacity:1},{height:'0px',opacity:0}],{duration:260,easing:'ease'}).onfinish=()=>d.open=false}
  else{d.open=true;body.animate([{height:'0px',opacity:0},{height:body.offsetHeight+'px',opacity:1}],{duration:340,easing:'cubic-bezier(.2,.75,.2,1)'})}});

// ---------- демо: фирменный цвет ----------
if(AS.DEMO){const q=new URLSearchParams(location.search).get('accent');
  if(q){const hex=Object.values(ACCENTS).find(c=>c===q||c.slice(1)===q.replace('#',''));if(hex){const D=AS.load();D.theme=Object.assign({},D.theme,{accent:hex});AS.save();AS.render()}}
  const sw=$('#swatches');
  function paintSw(){const cur=(AS.D.theme||{}).accent||ACCENTS['Синий'];
    sw.innerHTML='<span>Цвет:</span>'+Object.entries(ACCENTS).map(([n,c])=>`<button type="button" data-a="${c}" style="--c:${c}" aria-label="${n}" aria-pressed="${c===cur}"></button>`).join('')}
  paintSw();
  sw.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const D=AS.load();D.theme=Object.assign({},D.theme,{accent:b.dataset.a});AS.save();AS.render();paintSw()})}

// ---------- окно записи ----------
const sheet=$('#sheet');let lastFocus=null,pushed=false;
function openSheet(fromHash){if(!sheet.hidden&&sheet.classList.contains('open'))return;
  lastFocus=document.activeElement;sheet.hidden=false;document.body.classList.add('locked');
  requestAnimationFrame(()=>requestAnimationFrame(()=>sheet.classList.add('open')));
  if(!fromHash&&location.hash!=='#zapis'){history.pushState({zapis:1},'','#zapis');pushed=true}
  AS.render();setTimeout(()=>{const c=$('.close',sheet);if(c)c.focus({preventScroll:true})},60)}
function closeSheet(fromNav){if(sheet.hidden||!sheet.classList.contains('open'))return;sheet.classList.remove('open');document.body.classList.remove('locked');
  const end=()=>{sheet.hidden=true};if(reduce)end();else setTimeout(end,420);
  if(!fromNav&&location.hash==='#zapis'){if(pushed){pushed=false;history.back()}else history.replaceState(null,'',location.pathname+location.search)}
  if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true})}
document.addEventListener('click',e=>{const a=e.target.closest('[data-book]');if(a){e.preventDefault();AS.reset();openSheet();return}
  if(e.target.closest('[data-close]'))closeSheet()});
addEventListener('popstate',()=>{if(location.hash==='#zapis')openSheet(true);else{pushed=false;closeSheet(true)}});
addEventListener('hashchange',()=>{if(location.hash==='#zapis')openSheet(true)});
addEventListener('keydown',e=>{if(sheet.hidden)return;
  if(e.key==='Escape'){closeSheet();return}
  if(e.key==='Tab'){const f=$$('button:not([disabled]),a[href],input,select,textarea',sheet).filter(x=>x.offsetParent);if(!f.length)return;
    const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
// ссылка из бота (…/#zapis) или статус заявки (?z=…) — сразу окно записи
if(location.hash==='#zapis'||new URLSearchParams(location.search).get('z'))openSheet(true);

// ---------- анимации ----------
function count(el){const to=+el.dataset.to||0;if(reduce){el.textContent=to;return}
  const t0=performance.now(),dur=1200;(function f(t){const k=Math.min(1,(t-t0)/dur);el.textContent=Math.round(to*(1-Math.pow(1-k,4)));if(k<1)requestAnimationFrame(f)})(t0)}
const io=new IntersectionObserver(es=>es.forEach(en=>{if(!en.isIntersecting)return;en.target.classList.add('in');io.unobserve(en.target)}),{threshold:.12,rootMargin:'0px 0px -30px 0px'});
const media=$('#media');
if(!reduce&&matchMedia('(hover:hover)').matches){
  media.addEventListener('pointermove',e=>{const r=media.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    media.style.setProperty('--ry',(x*8)+'deg');media.style.setProperty('--rx',(-y*6)+'deg')});
  media.addEventListener('pointerleave',()=>{media.style.setProperty('--ry','0deg');media.style.setProperty('--rx','0deg')})}
const top=$('#top'),tabs=$$('.tabbar a'),tbm=$('.tbmark');
function markTab(a){if(!a||!tbm||!a.offsetWidth)return;tabs.forEach(x=>x.classList.toggle('on',x===a));tbm.style.width=a.offsetWidth+'px';tbm.style.transform=`translateX(${a.offsetLeft}px)`}
addEventListener('scroll',()=>top.classList.toggle('solid',scrollY>8),{passive:true});
const so=new IntersectionObserver(es=>es.forEach(en=>{if(!en.isIntersecting)return;const id='#'+en.target.id;
  $$('.links a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')===id));
  const i={'#home':0,'#services':1,'#contacts':3}[id];if(i!==undefined)markTab(tabs[i])}),{rootMargin:'-45% 0px -50% 0px'});
['#home','#services','#works','#reviews','#contacts'].forEach(s=>so.observe($(s)));
addEventListener('resize',()=>markTab($('.tabbar a.on')));

// ---------- запуск ----------
function paintAll(){paintHero();paintServices(false);paintWorks();paintReviews();paintFaq()}
paintAll();
$$('.hero .rv').forEach(e=>e.classList.add('in'));
$$('.rv:not(.in),.map').forEach(e=>io.observe(e));
setTimeout(()=>$$('.hero .num').forEach(count),600);
requestAnimationFrame(()=>markTab(tabs[0]));
// демо: кабинет в соседней вкладке поменял данные — обновляем визитку
if(AS.DEMO)addEventListener('storage',()=>setTimeout(()=>{paintAll();$$('.rv:not(.in)').forEach(e=>io.observe(e));$$('.hero .num').forEach(e=>e.textContent=e.dataset.to)},0));
})();
