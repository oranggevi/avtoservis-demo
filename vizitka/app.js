/* Сайт автосервиса: наполнение, фирменный цвет и анимации.
   Всё, что мастер будет менять в кабинете (фото, услуги, работы, отзывы, вопросы), собрано в объекте SITE.
   Пока кабинет не подключён, данные берутся отсюда.
   Демо-адрес можно подстроить под клиента: ?name=&city=&addr=&phone=&accent=blue|orange|red|green|violet */
'use strict';
(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const root=document.documentElement;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- наполнение сайта (в рабочей версии придёт из кабинета) ----------
const SITE={
  info:{name:'Привод',city:'Москва',addr:'ул. Заводская, 12, бокс 4',phone:'8 900 000-00-00',hours:'Пн–Пт 9:00–20:00, Сб 10:00–16:00',
    tagline:'Ремонт без сюрпризов в чеке: сначала цена, потом работа',map:''},
  accent:'blue',
  hero:'',              // главное фото; пусто — показываем рисованную машину
  posts:2,              // постов (подъёмников) в работе
  rating:'4,9',
  services:[
    {cat:'ТО',name:'Замена масла и фильтра',time:'30 мин',price:1200},
    {cat:'ТО',name:'Замена воздушного и салонного фильтров',time:'20 мин',price:600},
    {cat:'ТО',name:'Замена ремня ГРМ с роликами',time:'4 часа',price:6500,from:1},
    {cat:'Диагностика',name:'Компьютерная диагностика',time:'40 мин',price:900},
    {cat:'Диагностика',name:'Осмотр ходовой на подъёмнике',time:'30 мин',price:900},
    {cat:'Ходовая',name:'Замена стойки стабилизатора',time:'40 мин',price:700,from:1},
    {cat:'Ходовая',name:'Замена амортизатора',time:'1,5 часа',price:2200,from:1},
    {cat:'Тормоза',name:'Замена передних колодок',time:'40 мин',price:1300},
    {cat:'Тормоза',name:'Замена тормозных дисков',time:'1,5 часа',price:2400,from:1},
    {cat:'Электрика',name:'Поиск утечки тока',time:'от 1 часа',price:1500,from:1}
  ],
  works:[
    {photo:'',icon:'brake',title:'Тормоза под ключ',sub:'Kia Rio · колодки и диски'},
    {photo:'',icon:'wheel',title:'Сход-развал',sub:'Hyundai Solaris · 3D-стенд'},
    {photo:'',icon:'engine',title:'ТО-60 000',sub:'Volkswagen Polo · масло, фильтры, свечи'},
    {photo:'',icon:'car',title:'Ходовая',sub:'Lada Vesta · рычаги и стойки'}
  ],
  reviews:[
    {name:'Андрей',car:'Hyundai Solaris',stars:5,text:'Стучало спереди, в другом сервисе насчитали замену всей подвески. Здесь поменяли две стойки стабилизатора, и всё. Старые детали отдали.'},
    {name:'Ольга',car:'Kia Rio',stars:5,text:'Записалась онлайн вечером, утром приехала к своему времени. ТО сделали за час, цена совпала с той, что была на сайте.'},
    {name:'Сергей',car:'Lada Vesta',stars:5,text:'Садился аккумулятор, два раза меняли его в других местах. Тут нашли утечку через плафон багажника. Полгода всё нормально.'},
    {name:'Марина',car:'Volkswagen Polo',stars:4,text:'Колодки и диски поменяли аккуратно. Деталь пришлось ждать до следующего дня, но предупредили заранее.'}
  ],
  faq:[
    {q:'Можно со своими запчастями?',a:'Да. Гарантию на работу даём в любом случае, на сами детали — если покупали у нас.'},
    {q:'Сколько ждать запись?',a:'Обычно есть окно на завтра или послезавтра. Свободное время видно сразу при записи.'},
    {q:'Что если найдёте ещё поломку?',a:'Остановимся и позвоним. Скажем, что нашли и сколько стоит. Решаете вы.'},
    {q:'Как оплатить?',a:'Наличными, картой или переводом. Даём заказ-наряд с перечнем работ и деталей.'}
  ]
};
const ACCENTS={blue:'#3d8bff',orange:'#ff9a1f',red:'#ff4a5a',green:'#22c77a',violet:'#8b6cff'};
const DEMO=true;

// персональное демо из адреса
const q=new URLSearchParams(location.search);
['name','city','addr','phone'].forEach(k=>{const v=(q.get(k)||'').trim();if(v)SITE.info[k]=v.slice(0,80)});
if(ACCENTS[q.get('accent')])SITE.accent=q.get('accent');

const I=SITE.info;
const fullAddr=()=>[I.city,I.addr].filter(Boolean).join(', ');
const rub=n=>n.toLocaleString('ru-RU')+' ₽';

function applyAccent(){root.style.setProperty('--acc',ACCENTS[SITE.accent]||SITE.accent);
  $$('#swatches button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.a===SITE.accent))}

function paintInfo(){
  $$('[data-info]').forEach(e=>{const k=e.dataset.info;e.textContent=k==='fulladdr'?fullAddr():(I[k]||'')});
  $$('[data-letter]').forEach(e=>e.textContent=(I.name.trim().charAt(0)||'А').toUpperCase());
  $$('[data-tel]').forEach(e=>e.href='tel:'+I.phone.replace(/[^\d+]/g,''));
  const map=I.map||'https://2gis.ru/search/'+encodeURIComponent(fullAddr());
  $$('[data-map]').forEach(e=>e.href=map);
  // запись: пока — отдельная страница; после объединения откроется окно записи на этой же странице
  const p=new URLSearchParams();['name','city','addr','phone'].forEach(k=>{if(q.get(k))p.set(k,I[k])});
  const qs=p.toString();$$('[data-book],[data-mine]').forEach(e=>e.href='../index.html'+(qs?'?'+qs:''));
  document.title='Автосервис «'+I.name+'»'+(I.city?', '+I.city:'')+': ремонт, ТО, диагностика';
  $('[data-stat=services]').dataset.to=SITE.services.length;
  $('[data-stat=posts]').dataset.to=SITE.posts;
  $('[data-stat=from]').textContent=Math.min(...SITE.services.map(s=>s.price)).toLocaleString('ru-RU');
  $('[data-stat=rating]').textContent=SITE.rating;
  $('#year').textContent=new Date().getFullYear();
}

// ---------- главное фото ----------
function paintHero(){const m=$('#media');const old=$('img',m);if(old)old.remove();
  if(SITE.hero){const im=new Image();im.alt='Автосервис '+I.name;im.src=SITE.hero;m.prepend(im);m.classList.add('photo')}else m.classList.remove('photo')}

// ---------- услуги ----------
const ARR='<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
let cat='Все';
function paintServices(){
  const cats=['Все',...new Set(SITE.services.map(s=>s.cat))];
  const list=$('#svcList');
  list.innerHTML=`<div class="cats" role="group" aria-label="Виды работ">${cats.map(c=>`<button type="button" data-cat="${esc(c)}" aria-pressed="${c===cat}">${esc(c)}</button>`).join('')}</div><div class="sgrid" id="sgrid"></div>`;
  rows(false)}
function rows(anim){const g=$('#sgrid');const items=SITE.services.filter(s=>cat==='Все'||s.cat===cat);
  g.innerHTML=items.map((s,i)=>`<a class="srow${anim?' pop':''}" style="${anim?'animation-delay:'+i*40+'ms':''}" data-book href="${$('[data-book]').getAttribute('href')}"><span class="t"><b>${esc(s.name)}</b><small>${esc(s.cat)} · ${esc(s.time)}</small></span><span class="p">${s.from?'от ':''}${rub(s.price)}</span>${ARR}</a>`).join('')}
$('#svcList').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;cat=b.dataset.cat;
  $$('.cats button').forEach(x=>x.setAttribute('aria-pressed',x===b));rows(!reduce)});

// ---------- работы ----------
const ICONS={
  brake:'<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="44"/><circle cx="60" cy="60" r="14"/><circle cx="60" cy="60" r="30" stroke-dasharray="3 6"/><path d="M88 26c12 8 20 21 20 34s-6 24-15 32l-9-9c6-6 10-14 10-23s-4-17-10-23z"/><circle cx="60" cy="38" r="3"/><circle cx="81" cy="64" r="3"/><circle cx="47" cy="78" r="3"/><circle cx="41" cy="50" r="3"/></svg>',
  wheel:'<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="48"/><circle cx="60" cy="60" r="34"/><circle cx="60" cy="60" r="8"/><path d="M60 26v26M60 68v26M26 60h26M68 60h26M36 36l18 18M66 66l18 18M84 36 66 54M54 66 36 84"/></svg>',
  engine:'<svg viewBox="0 0 120 120"><path d="M22 50h14l6-10h30l6 10h12v12h8v-8h6v26h-6v-8h-8v14H74l-8 8H40l-6-8H22z"/><path d="M14 58v20M14 68h8M48 40V30h20v10M42 30h32"/><circle cx="58" cy="66" r="9"/></svg>',
  car:'<svg viewBox="0 0 160 100"><path d="M14 64c0-8 4-12 12-14l18-4c8-12 22-18 38-18s26 4 36 16l22 4c8 2 12 6 12 14v6H14z"/><path d="M52 46c6-8 16-12 30-12 12 0 20 3 26 12"/><circle cx="44" cy="72" r="12"/><circle cx="120" cy="72" r="12"/><path d="M8 82h148"/></svg>'};
function paintWorks(){$('#gal').innerHTML=SITE.works.map(w=>`<figure class="work">${w.photo?`<img src="${esc(w.photo)}" alt="${esc(w.title)}" loading="lazy">`:`<div class="ph">${ICONS[w.icon]||ICONS.car}<em>здесь будет фото</em></div>`}<figcaption><b>${esc(w.title)}</b><span>${esc(w.sub)}</span></figcaption></figure>`).join('')}
$$('[data-scroll]').forEach(b=>b.addEventListener('click',()=>{const g=$('#gal');g.scrollBy({left:+b.dataset.scroll*(g.clientWidth*.8),behavior:reduce?'auto':'smooth'})}));

// ---------- отзывы и вопросы ----------
function paintReviews(){$('#revs').innerHTML=SITE.reviews.map((r,i)=>`<figure class="rcard rv${i%3?' d'+(i%3):''}"><div class="stars" aria-label="${r.stars} из 5">${'★'.repeat(r.stars)}${'☆'.repeat(5-r.stars)}</div><blockquote>${esc(r.text)}</blockquote><figcaption><span class="av">${esc(r.name.charAt(0))}</span><span><b>${esc(r.name)}</b><small>${esc(r.car)}</small></span></figcaption></figure>`).join('')}
function paintFaq(){$('#faqList').innerHTML=SITE.faq.map(f=>`<details><summary>${esc(f.q)}<i aria-hidden="true"></i></summary><div class="fa"><p>${esc(f.a)}</p></div></details>`).join('')}
$('#faqList').addEventListener('click',e=>{const s=e.target.closest('summary');if(!s||reduce)return;const d=s.parentElement,body=$('.fa',d);e.preventDefault();
  if(d.open){body.animate([{height:body.offsetHeight+'px',opacity:1},{height:'0px',opacity:0}],{duration:260,easing:'ease'}).onfinish=()=>d.open=false}
  else{d.open=true;body.animate([{height:'0px',opacity:0},{height:body.offsetHeight+'px',opacity:1}],{duration:340,easing:'cubic-bezier(.2,.75,.2,1)'})}});

// ---------- демо: выбор фирменного цвета ----------
if(DEMO){$('#demobar').hidden=false;
  $('#swatches').innerHTML='<span>Цвет:</span>'+Object.entries(ACCENTS).map(([k,c])=>`<button type="button" data-a="${k}" style="--c:${c}" aria-label="${k}"></button>`).join('');
  $('#swatches').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;SITE.accent=b.dataset.a;applyAccent();
    const u=new URL(location.href);u.searchParams.set('accent',SITE.accent);history.replaceState(null,'',u)})}

// ---------- анимации ----------
function count(el){const to=+el.dataset.to||0;if(reduce){el.textContent=to;return}
  const t0=performance.now(),dur=1200;(function f(t){const k=Math.min(1,(t-t0)/dur);el.textContent=Math.round(to*(1-Math.pow(1-k,4)));if(k<1)requestAnimationFrame(f)})(t0)}
const io=new IntersectionObserver(es=>es.forEach(en=>{if(!en.isIntersecting)return;en.target.classList.add('in');$$('.num',en.target).forEach(count);io.unobserve(en.target)}),{threshold:.12,rootMargin:'0px 0px -30px 0px'});
function observe(){$$('.rv:not(.in),.map:not(.in)').forEach(e=>io.observe(e))}

// наклон главной карточки за курсором
const media=$('#media');
if(!reduce&&matchMedia('(hover:hover)').matches){
  media.addEventListener('pointermove',e=>{const r=media.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    media.style.setProperty('--ry',(x*8)+'deg');media.style.setProperty('--rx',(-y*6)+'deg')});
  media.addEventListener('pointerleave',()=>{media.style.setProperty('--ry','0deg');media.style.setProperty('--rx','0deg')})}

// шапка и нижняя панель
const top=$('#top'),tabs=$$('.tabbar a'),tbm=$('.tbmark');
function markTab(a){if(!a||!tbm)return;tabs.forEach(x=>x.classList.toggle('on',x===a));
  tbm.style.width=a.offsetWidth+'px';tbm.style.transform=`translateX(${a.offsetLeft}px)`}
const secs=[['#home',0],['#services',1],['#contacts',3]];
addEventListener('scroll',()=>{top.classList.toggle('solid',scrollY>8)},{passive:true});
const so=new IntersectionObserver(es=>es.forEach(en=>{if(!en.isIntersecting)return;const id='#'+en.target.id;
  $$('.links a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')===id));
  const s=secs.find(x=>x[0]===id);if(s)markTab(tabs[s[1]])}),{rootMargin:'-45% 0px -50% 0px'});
['#home','#services','#works','#reviews','#contacts'].forEach(s=>so.observe($(s)));
addEventListener('resize',()=>markTab($('.tabbar a.on')));

paintInfo();applyAccent();paintHero();paintServices();paintWorks();paintReviews();paintFaq();
$$('.hero .rv').forEach(e=>e.classList.add('in'));observe();
requestAnimationFrame(()=>markTab(tabs[0]));
setTimeout(()=>$$('.hero .num').forEach(count),600);
})();
