/* Сайт автосервиса: визитка и окно записи на одной странице.
   Данные (название, услуги, цены, фото) берутся у app.js через мост window.AS.
   Окно записи открывается кнопками «Записаться» и сразу по ссылке …/#zapis — её присылают боты.
   Наполнение визитки (работы, о мастере, отзывы, вопросы) хранится в D.site; в демо, пока его нет, показываем пример.
   Фото на первом экране — те, что мастер загрузил в кабинете (D.photos); пока их нет, показываем рисованную машину. */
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
  posts:2,rating:'4,9',
  master:{name:'Алексей Кузнецов',role:'Мастер и владелец сервиса',photo:'',
    text:'Чиню машины с 2012 года. Начинал в дилерском центре, потом открыл свой бокс, чтобы работать по-честному: сначала называю цену, потом делаю. Не меняю то, что ещё послужит, и всегда показываю снятые детали.',
    facts:[{n:14,t:'лет чиню машины'},{n:3200,suf:'+',t:'машин отремонтировал'},{n:6,t:'месяцев гарантии'}],
    tags:['Ходовая','Автоэлектрика','Корейские и японские авто','ТО по регламенту']},
  // работы подписываем видом работ, понятным без знания машин; before — необязательное фото «до»
  works:[
    {kind:'Сварка',icon:'weld',text:'Заварили прогнивший порог. После покраски шва не видно',photo:'',before:''},
    {kind:'Покраска',icon:'paint',text:'Перекрасили крыло и дверь — цвет один в один с машиной',photo:'',before:''},
    {kind:'Рихтовка',icon:'body',text:'Убрали вмятину на двери, деталь менять не пришлось',photo:'',before:''},
    {kind:'Ходовая',icon:'wheel',text:'Машина перестала стучать на ямах и уводить в сторону',photo:'',before:''},
    {kind:'Двигатель и ТО',icon:'engine',text:'Плановое обслуживание: масло, фильтры, проверка узлов',photo:'',before:''}],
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
  paintSlides();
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

// ---------- карусель фото на первом экране ----------
let slides=[],cur=0,timer=null,sig='';
function paintSlides(){const D=AS.D,S=SITE();const list=[...(S.heroPhotos||[]),...(D.photos||[])].filter(Boolean).slice(0,10);
  const k=list.join('|');if(k===sig)return;sig=k;
  const m=$('#media'),box=$('#slides');m.classList.toggle('photo',list.length>0);
  box.innerHTML=list.map((p,i)=>`<img class="sl${i===0?' on':''}" src="${esc(p)}" alt="Фото автосервиса ${i+1} из ${list.length}" ${i?'loading="lazy"':''} draggable="false">`).join('');
  slides=$$('.sl',box);cur=0;
  $('#sctl').hidden=slides.length<2;
  $('#sdots').innerHTML=slides.map((_,i)=>`<i class="${i===0?'on':''}"></i>`).join('');
  play()}
function show(i){if(!slides.length)return;cur=(i+slides.length)%slides.length;
  slides.forEach((e,j)=>e.classList.toggle('on',j===cur));$$('#sdots i').forEach((e,j)=>e.classList.toggle('on',j===cur));play()}
function play(){clearInterval(timer);if(slides.length>1&&!reduce)timer=setInterval(()=>{if(!document.hidden)show(cur+1)},5000)}
$('#sctl').addEventListener('click',e=>{const b=e.target.closest('[data-sl]');if(b)show(cur+ +b.dataset.sl)});
(function swipe(){const m=$('#media');let x0=null,y0=0;
  m.addEventListener('pointerdown',e=>{if(slides.length<2||e.target.closest('a,button'))return;x0=e.clientX;y0=e.clientY});
  m.addEventListener('pointerup',e=>{if(x0===null)return;const dx=e.clientX-x0,dy=e.clientY-y0;x0=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))show(cur+(dx<0?1:-1))});
  m.addEventListener('pointerenter',()=>clearInterval(timer));m.addEventListener('pointerleave',play)})();

// ---------- о мастере ----------
function paintMaster(){const S=SITE(),D=AS.D;let M=S.master;
  if(!M&&(D.info.about||'').trim())M={name:D.info.name,role:'Автосервис',text:D.info.about};
  $('#master').hidden=!M;if(!M)return;
  $('#mName').textContent=M.name||'';$('#mRole').textContent=M.role||'';$('#mText').textContent=M.text||'';
  const ph=$('#mPhoto');const was=$('img',ph);if(was)ph.removeChild(was);
  $('#mInit').textContent=(M.name||'?').split(/\s+/).map(w=>w.charAt(0)).slice(0,2).join('').toUpperCase();
  if(M.photo){const im=new Image();im.src=M.photo;im.alt=M.name||'Мастер';ph.prepend(im);ph.classList.add('has')}else ph.classList.remove('has');
  $('#mFacts').innerHTML=(M.facts||[]).map(f=>`<div class="mf"><b><span class="num" data-to="${+f.n||0}">${+f.n||0}</span>${esc(f.suf||'')}</b><span>${esc(f.t)}</span></div>`).join('');
  $('#mTags').innerHTML=(M.tags||[]).map(t=>`<span>${esc(t)}</span>`).join('');
  $('#mBtn').firstChild.textContent=S.master?'Записаться к мастеру':'Записаться'}

// ---------- отзывы, вопросы ----------
function paintReviews(){const S=SITE(),R=S.reviews||[];$('#reviews').hidden=!R.length;
  $('#rate').innerHTML=S.rating?`<b>${esc(S.rating)}</b><span class="stars" aria-hidden="true">★★★★★</span>`:'';
  $('#revs').innerHTML=R.map((r,i)=>{const n=Math.max(1,Math.min(5,+r.stars||5));return `<figure class="rcard rv${i%3?' d'+(i%3):''}"><div class="stars" aria-label="${n} из 5">${'★'.repeat(n)}${'☆'.repeat(5-n)}</div><blockquote>${esc(r.text)}</blockquote><figcaption><span class="av">${esc((r.name||'?').charAt(0))}</span><span><b>${esc(r.name)}</b><small>${esc(r.car||'')}</small></span></figcaption></figure>`}).join('')}
// листание лент (отзывы, работы): стрелки, точки, перетаскивание мышью, свайп
function scroller(track,item,label){const nav=$('.rnav[data-for="'+track.id+'"]'),dots=$('.rdots',nav);
  const cards=()=>$$(item,track),idx=()=>Math.max(0,$$('button',dots).findIndex(x=>x.getAttribute('aria-current')==='true'));
  function mark(){const c=cards();if(!c.length)return;const x=track.scrollLeft,end=x+track.clientWidth>=track.scrollWidth-4;let best=0;
    c.forEach((e,i)=>{if(Math.abs(e.offsetLeft-track.offsetLeft-x)<Math.abs(c[best].offsetLeft-track.offsetLeft-x))best=i});
    if(end)best=c.length-1;
    $$('button',dots).forEach((d,i)=>d.setAttribute('aria-current',i===best));
    $('[data-rv="-1"]',nav).disabled=x<4;$('[data-rv="1"]',nav).disabled=end}
  function go(i){const c=cards()[Math.max(0,Math.min(cards().length-1,i))];if(c)track.scrollTo({left:c.offsetLeft-track.offsetLeft,behavior:reduce?'auto':'smooth'})}
  function refresh(){dots.innerHTML=cards().map((_,i)=>`<button type="button" aria-label="${label} ${i+1}"></button>`).join('');
    nav.hidden=track.scrollWidth<=track.clientWidth+4;mark()}
  nav.addEventListener('click',e=>{const b=e.target.closest('[data-rv]');if(b){go(idx()+ +b.dataset.rv);return}
    const d=e.target.closest('.rdots button');if(d)go($$('button',dots).indexOf(d))});
  track.addEventListener('scroll',()=>requestAnimationFrame(mark),{passive:true});
  let x0=null,s0=0,moved=false;
  track.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button||e.target.closest('button'))return;x0=e.clientX;s0=track.scrollLeft;moved=false;track.classList.add('drag')});
  addEventListener('pointermove',e=>{if(x0===null)return;const dx=e.clientX-x0;if(Math.abs(dx)>4)moved=true;track.scrollLeft=s0-dx});
  addEventListener('pointerup',()=>{if(x0===null)return;x0=null;track.classList.remove('drag');if(moved)go(idx())});
  track.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopPropagation();moved=false}},true);
  addEventListener('resize',refresh);
  return refresh}
const revsNav=scroller($('#revs'),'.rcard','Отзыв');

// ---------- наши работы ----------
const WICONS={
  weld:'<svg viewBox="0 0 120 120"><path d="M30 92l34-34M58 52l14-14 10 10-14 14z"/><path d="M78 34l8-8M86 42l8-2M74 26l2-8"/><path d="M16 98h50"/><path d="M40 98c4-6 10-6 14 0"/><circle cx="64" cy="58" r="3"/><path d="M52 72l-6 4M60 76l-2 7M46 64l-8 1"/></svg>',
  paint:'<svg viewBox="0 0 120 120"><path d="M44 46h34v16H44z"/><path d="M52 46V34h18v12M78 50h10l4-4M78 58h10l4 4"/><path d="M56 62l-4 32h14l-2-32"/><path d="M96 40l8-4M98 54h10M96 68l8 4"/></svg>',
  body:'<svg viewBox="0 0 120 120"><path d="M18 78c0-6 3-9 9-10l14-3c6-9 17-14 30-14s20 3 27 12l16 3c6 1 9 5 9 11v5H18z"/><circle cx="40" cy="84" r="9"/><circle cx="96" cy="84" r="9"/><path d="M62 22l14 14-6 6-14-14z"/><path d="M70 40l-12 14"/></svg>',
  wheel:'<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="34"/><circle cx="60" cy="60" r="12"/><path d="M60 26v22M60 72v22M26 60h22M72 60h22M36 36l16 16M68 68l16 16M84 36L68 52M52 68L36 84"/></svg>',
  engine:'<svg viewBox="0 0 120 120"><path d="M22 50h14l6-10h30l6 10h12v12h8v-8h6v26h-6v-8h-8v14H74l-8 8H40l-6-8H22z"/><path d="M14 58v20M14 68h8M48 40V30h20v10M42 30h32"/><circle cx="58" cy="66" r="9"/></svg>'};
function paintWorks(){const W=(SITE().works||[]).filter(w=>w&&(w.kind||w.photo));
  $('#works').hidden=!W.length;if(!W.length)return;
  $('#gal').innerHTML=W.map((w,i)=>{const alt=esc(w.kind||'Работа');
    const after=w.photo?`<img class="af" src="${esc(w.photo)}" alt="${alt}: после" loading="lazy" draggable="false">`:`<div class="ph">${WICONS[w.icon]||WICONS.body}<em>здесь будет фото</em></div>`;
    const before=w.before&&w.photo?`<img class="bf" src="${esc(w.before)}" alt="${alt}: до" loading="lazy" draggable="false"><div class="ba" role="group" aria-label="Фото до и после"><button type="button" data-ba="0">До</button><button type="button" data-ba="1" aria-pressed="true">После</button></div>`:'';
    return `<figure class="work rv${i%3?' d'+(i%3):''}">${after}${before}<figcaption><b>${esc(w.kind||'')}</b><span>${esc(w.text||'')}</span></figcaption></figure>`}).join('')}
$('#gal').addEventListener('click',e=>{const b=e.target.closest('[data-ba]');if(!b)return;const f=b.closest('.work');
  f.classList.toggle('was',b.dataset.ba==='0');$$('[data-ba]',f).forEach(x=>x.setAttribute('aria-pressed',x===b))});
const worksNav=scroller($('#gal'),'.work','Работа');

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
['#home','#services','#works','#master','#reviews','#contacts'].forEach(s=>so.observe($(s)));
addEventListener('resize',()=>markTab($('.tabbar a.on')));

// ---------- запуск ----------
function paintAll(){paintHero();paintServices(false);paintWorks();paintMaster();paintReviews();paintFaq();worksNav();revsNav()}
paintAll();
$$('.hero .rv').forEach(e=>e.classList.add('in'));
$$('.rv:not(.in),.map').forEach(e=>io.observe(e));
setTimeout(()=>$$('.hero .num').forEach(count),600);
const mo=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){$$('.num',en.target).forEach(count);mo.unobserve(en.target)}}),{threshold:.3});mo.observe($('#mFacts'));
requestAnimationFrame(()=>markTab(tabs[0]));
// демо: кабинет в соседней вкладке поменял данные — обновляем визитку
if(AS.DEMO)addEventListener('storage',()=>setTimeout(()=>{paintAll();$$('.rv:not(.in)').forEach(e=>io.observe(e));$$('.hero .num').forEach(e=>e.textContent=e.dataset.to)},0));
})();
