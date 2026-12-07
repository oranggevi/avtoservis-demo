/* Сайт записи в автосервис + кабинет мастера. Один код на две версии:
   — демо (GitHub Pages): данные хранятся в браузере (localStorage);
   — рабочая (хостинг с PHP): данные на сервере, страница получает их через api.php.
   Какая версия — решает блок <script id="boot">, который вставляет сервер или сборка. */
(()=>{
'use strict';
// Стили из разметки ставим через JS: защита CSP запрещает атрибут style в HTML (без 'unsafe-inline'),
// а изменение стилей из скрипта разрешено. В шаблонах вместо data-sx="…" пишем data-sx="…".
(function(){const ap=el=>{el.style.cssText+=';'+el.getAttribute('data-sx')};
  const run=n=>{if(n.nodeType!==1)return;if(n.hasAttribute('data-sx'))ap(n);n.querySelectorAll('[data-sx]').forEach(ap)};
  new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(run)}).observe(document.documentElement,{childList:true,subtree:true});
  document.querySelectorAll('[data-sx]').forEach(ap)})();
const $=s=>document.querySelector(s);
const $$=s=>document.querySelectorAll(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MODE=document.body.dataset.mode==='owner'?'owner':'client';
const BOOT=(()=>{try{const e=document.getElementById('boot');return e?JSON.parse(e.textContent):{}}catch(e){return {}}})();
const SERVER=!!BOOT.server, DEMO=!SERVER;
const CAB=SERVER?'master.php':'master.html';

// ---------- справочники (из catalog.json) ----------
const CAT=BOOT.catalog||(BOOT.state&&BOOT.state.catalog)||{};
const BR=CAT.brandK||(CAT.brands&&!Array.isArray(CAT.brands)?CAT.brands:{Kia:[1,1]});
const SY=CAT.symptoms||[];
const DEF_SVC=()=>(CAT.services||[]).map(([id,n,l,p,h,pop])=>({id,n,l,p:[...p],h,pop:!!pop,on:true}));
const THEMES=[{id:'night',name:'Ночной гараж',pv:['#07090f','#eef1f8','#3d6bff']},{id:'light',name:'Светлый сервис',pv:['#f6f4f0','#1e1c19','#e5482f']},{id:'workshop',name:'Мастерская',pv:['#151618','#f2efe7','#f5b700']}];
const ACC_N=['Синий','Оранжевый','Красный','Зелёный','Фиолетовый'];
const ACCENTS=['#3d8bff','#ff9a1f','#ff4a5a','#22c77a','#8b6cff'];
const WD=['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const WORDER=[1,2,3,4,5,6,0];
const DURS=[.25,.5,.75,1,1.5,2,2.5,3,4,5,6,8];
const PHCARS=['Lada Vesta · ТО','Kia Ceed · колодки','Toyota Camry · ходовая','Renault Logan · диагностика','Skoda Octavia · масло','Hyundai Creta · развал'];
const Y=new Date().getFullYear();
const SVG=(p,w=20)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const CHI={sms:SVG('<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M7 10h10M7 14h6"/>',18),tg:SVG('<path d="M21 4 3 11l6 2 2 6 3-4 5 4z"/><path d="m9 13 8-6"/>',18),
  max:SVG('<circle cx="12" cy="12" r="9"/><path d="M8 15V9l4 4 4-4v6"/>',18),wa:SVG('<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/>',18),call:SVG('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',18)};
const CHN={sms:'SMS',tg:'Telegram',max:'MAX',wa:'WhatsApp',call:'Звонок'};
const CHORDER=['sms','tg','max','call'];

// ---------- даты и форматирование ----------
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parseDk=k=>{const [y,m,d]=String(k).split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>{if(SERVER&&D&&D.today)return parseDk(D.today);const d=new Date();d.setHours(0,0,0,0);return d};
const tomorrow=()=>{const d=today();d.setDate(d.getDate()+1);return d};
const wd=d=>WD[d.getDay()].toLowerCase();
const dm=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'}).replace('.','');
const whenTxt=(k,h)=>{const d=parseDk(k);return (k===dk(tomorrow())?'завтра':wd(d)+', '+dm(d))+' в '+h+':00'};
const pl=n=>n%10===1&&n%100!==11?'окно':[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?'окна':'окон';
const r100=x=>Math.round(x/100)*100;
const rub=x=>x.toLocaleString('ru-RU')+' ₽';
const rng=(a,b)=>a===b?rub(a):a.toLocaleString('ru-RU')+'–'+rub(b);
const dur=h=>{const m=Math.round(h*60/5)*5;const a=Math.floor(m/60),b=m%60;return (a?a+' ч':'')+(a&&b?' ':'')+(b?b+' мин':'')};
const num=(v,def=0)=>{const n=Math.round(+String(v).replace(/\s/g,'').replace(',','.'));return Number.isFinite(n)&&n>=0?n:def};

// пример наполнения визитки для демо (в рабочей версии мастер заполняет сам в «Мой сайт»)
const DEMO_PAGE={
  tagline:'Ремонт без сюрпризов в чеке: сначала цена, потом работа',
  posts:2,rating:'4,9',
  master:{name:'Алексей Кузнецов',role:'Мастер и владелец сервиса',photo:'',
    text:'Чиню машины с 2012 года. Начинал в дилерском центре, потом открыл свой бокс, чтобы работать по-честному: сначала называю цену, потом делаю. Не меняю то, что ещё послужит, и всегда показываю снятые детали.',
    facts:[{n:14,t:'лет чиню машины'},{n:3200,suf:'+',t:'машин отремонтировал'},{n:6,t:'месяцев гарантии'}],
    tags:['Ходовая','Автоэлектрика','Корейские и японские авто','ТО по регламенту']},
  // работы подписываем видом работ, понятным без знания машин; before — необязательное фото «до»
  works:[
    {kind:'Сварка',text:'Заварили прогнивший порог. После покраски шва не видно',photo:'demo-img/work-weld.jpg',before:''},
    {kind:'Покраска',text:'Перекрасили крыло и дверь — цвет один в один с машиной',photo:'demo-img/work-paint.jpg',before:''},
    {kind:'Рихтовка',text:'Убрали вмятину на капоте, деталь менять не пришлось',photo:'demo-img/work-body.jpg',before:''},
    {kind:'Ходовая',text:'Машина перестала стучать на ямах и уводить в сторону',photo:'demo-img/work-susp.jpg',before:''},
    {kind:'Двигатель и ТО',text:'Плановое обслуживание: масло, фильтры, проверка узлов',photo:'demo-img/work-engine.jpg',before:''}],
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

const clone=o=>JSON.parse(JSON.stringify(o));
// фото для демо (Unsplash, бесплатная лицензия): карусель на первом экране; в рабочей версии мастер загружает свои
const DEMO_PHOTOS=['demo-img/hero-1.jpg','demo-img/hero-2.jpg','demo-img/hero-3.jpg','demo-img/hero-4.jpg'];

// ---------- хранилище ----------
const KEY='avtoservis-demo-v4';
function upcoming(work){const out=[];const d=tomorrow();for(let i=0;i<work.ahead;i++){if(work.days.includes(d.getDay()))out.push(new Date(d));d.setDate(d.getDate()+1)}return out}
function defaults(){
  const work={days:[1,2,3,4,5,6],from:9,to:19,ahead:14};
  const ds=upcoming(work);const a=dk(ds[0]),b=dk(ds[1]||ds[0]);
  return {v:4,info:{name:'Привод',city:'Москва',addr:'ул. Заводская, 12, бокс 4',phone:'8 900 000-00-00',map:'',about:''},
    svc:DEF_SVC(),diag:800,work,dayoff:[],blocked:{},samples:true,auth:false,hideInstall:false,fromUrl:'',
    theme:{id:'night',accent:''},logo:null,photos:[...DEMO_PHOTOS],demoImg:1,page:clone(DEMO_PAGE),tz:'Europe/Moscow',
    ntf:{tg:true,max:false,sms:true,smsOwner:false,email:'',maxm:true,remind:true},
    reqs:[
     {id:'s1',token:'s1',kind:'list',dk:a,h:10,len:1,car:'Hyundai Solaris, 2016',what:'Замена масла; Замена фильтров',price:'5 200–9 000 ₽',name:'Андрей',phone:'+7 900 111-22-33',status:'new',channel:'sms',notified:'',sample:1,ts:Date.now()-3600e3},
     {id:'s2',token:'s2',kind:'diag',dk:b,h:15,len:1,car:'Volkswagen Polo, 2012',what:'Стук или скрип, посторонний шум',desc:'Стучит спереди справа на неровностях, примерно месяц',price:'900–1 600 ₽',name:'Ольга',phone:'+7 900 444-55-66',status:'new',channel:'tg',linked:true,notified:'',sample:1,ts:Date.now()-7200e3},
     {id:'s3',token:'s3',kind:'list',dk:a,h:14,len:1,car:'Lada Granta, 2019',what:'Тормозные колодки',price:'2 700–4 700 ₽',name:'Сергей',phone:'+7 900 777-88-99',status:'ok',channel:'max',notified:'manual',sample:1,ts:Date.now()-86400e3}
    ]}}
function load(){try{const s=localStorage.getItem(KEY);if(s){const o=JSON.parse(s);if(o&&o.v===4&&o.info&&Array.isArray(o.reqs)&&Array.isArray(o.svc)&&o.work){if(!o.page)o.page=clone(DEMO_PAGE);
    // у тех, кто открывал демо раньше, фото не было: добавляем один раз
    if(!o.demoImg){if(!o.photos||!o.photos.length)o.photos=[...DEMO_PHOTOS];(o.page.works||[]).forEach(w=>{const d=DEMO_PAGE.works.find(x=>x.kind===w.kind);if(d&&!w.photo)w.photo=d.photo});o.demoImg=1}
    return o}}}catch(e){}return defaults()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){toast('В браузере закончилось место для демо-данных. Удалите часть фото.')}}
let D=SERVER?(BOOT.state||{}):load();
function seedPhone(){if(!D.samples||D.phMade)return;const NM=['Олег','Марина','Игорь','Виктор','Анна','Дмитрий','Елена'];let j=0;
  for(const d of upcoming(D.work)){const k=dk(d);for(const h of phList(k)){if(D.reqs.some(r=>r.dk===k&&r.status!=='cancel'&&r.status!=='mv'&&h>=r.h&&h<r.h+(r.len||1)))continue;
    D.reqs.push({id:'p'+k+'-'+h,token:'p'+k+'-'+h,kind:'manual',dk:k,h,len:1,car:PHCARS[(j+d.getDate())%PHCARS.length],what:'',price:'',name:NM[j%NM.length],
      phone:'+7 9'+String(10+j*7%89).padStart(2,'0')+' '+String(200+j*37%700)+'-'+String(10+j*13%89).padStart(2,'0')+'-'+String(20+j*29%79).padStart(2,'0'),status:'ok',channel:'call',notified:'',sample:1,ts:Date.now()});j++}}
  D.phMade=true;save()}
// Персональное демо: ?name=Название&city=Город&addr=Адрес&phone=Телефон&theme=light подставляется в сайт
if(DEMO)(function fromUrl(){const K4=['name','city','addr','phone'];try{const q=new URLSearchParams(location.search);if(![...q.keys()].some(k=>K4.includes(k)||k==='theme'))return;
  if(D.fromUrl===location.search)return;K4.forEach(k=>{const v=(q.get(k)||'').trim();if(v)D.info[k]=v.slice(0,80)});
  const t=q.get('theme');if(THEMES.some(x=>x.id===t))D.theme={id:t,accent:''};D.fromUrl=location.search;save()}catch(e){}})();

// ---------- связь с сервером ----------
async function api(a,body,form){const o={method:body?'POST':'GET',credentials:'same-origin',headers:{}};
  if(body){if(form)o.body=body;else{o.headers['Content-Type']='application/json';o.body=JSON.stringify(body)}}
  if(D&&D.csrf)o.headers['X-CSRF']=D.csrf;
  let r,j;try{r=await fetch('api.php?a='+a,o)}catch(e){throw Object.assign(new Error('Нет связи с интернетом. Попробуйте ещё раз.'),{code:0})}
  try{j=await r.json()}catch(e){throw Object.assign(new Error('Сервер ответил с ошибкой ('+r.status+'). Попробуйте позже.'),{code:r.status})}
  if(!j.ok)throw Object.assign(new Error(j.error||'Ошибка'),{code:r.status});return j}

// ---------- общее ----------
let tt;function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,Math.max(2800,t.length*60))}
const letter=()=>(D.info&&D.info.name||'А').trim().charAt(0).toUpperCase()||'А';
function hoursTxt(){const w=D.work;if(!w)return '';const on=WORDER.map(i=>w.days.includes(i));const runs=[];let s=-1;
  for(let i=0;i<=7;i++){if(i<7&&on[i]){if(s<0)s=i}else if(s>=0){runs.push([s,i-1]);s=-1}}
  if(!runs.length)return 'Нет рабочих дней';
  const ds=runs.map(([a,b])=>a===b?WD[WORDER[a]]:b===a+1?WD[WORDER[a]]+', '+WD[WORDER[b]]:WD[WORDER[a]]+'–'+WD[WORDER[b]]).join(', ');
  return ds+' '+w.from+':00–'+w.to+':00'}
const phDigits=p=>{let d=String(p||'').replace(/\D/g,'');if(d.length===11&&d[0]==='8')d='7'+d.slice(1);if(d.length===10)d='7'+d;return d};
const fullAddr=()=>{const c=(D.info.city||'').trim(),a=(D.info.addr||'').trim();return c&&a&&!a.toLowerCase().includes(c.toLowerCase())?c+', '+a:(a||c)};
const okMap=u=>/^https:\/\/(([a-z0-9-]+\.)?2gis\.(ru|com|kz)|go\.2gis\.com)\//i.test(String(u||'').trim());
const mapUrl=()=>okMap(D.info.map)?D.info.map.trim():'https://2gis.ru/search/'+encodeURIComponent(fullAddr());
const lum=h=>{const n=parseInt(h.slice(1),16);const c=[n>>16,n>>8&255,n&255].map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]};
function applyTheme(){const t=(D&&D.theme)||{id:'night'};const r=document.documentElement;r.dataset.theme=THEMES.some(x=>x.id===t.id)?t.id:'night';
  if(t.accent&&/^#[0-9a-f]{6}$/i.test(t.accent)){r.style.setProperty('--acc',t.accent);r.style.setProperty('--on-acc',lum(t.accent)>.45?'#16171a':'#fff')}
  else{r.style.removeProperty('--acc');r.style.removeProperty('--on-acc')}
  const m=$('meta[name=theme-color]');if(m)m.content=getComputedStyle(r).getPropertyValue('--bg').trim()||'#07090f'}
function paintInfo(){applyTheme();
  $$('[data-info]').forEach(e=>{const k=e.dataset.info;e.textContent=k==='hours'?hoursTxt():k==='fulladdr'?fullAddr():(D.info[k]||'')});
  $$('[data-map]').forEach(e=>{if(fullAddr()){e.href=mapUrl();e.title='Открыть в 2ГИС'}else e.removeAttribute('href')});
  $$('[data-letter]').forEach(e=>e.textContent=letter());
  $$('[data-tel]').forEach(e=>{const d=phDigits(D.info.phone);if(d.length>=10)e.href='tel:+'+d;else e.removeAttribute('href')});
  const li=$('#logoImg');if(li){if(D.logo){li.src=D.logo;li.hidden=false}else{li.hidden=true;li.removeAttribute('src')}}}

// ---------- расписание ----------
const hrs=()=>{const a=[];for(let h=D.work.from;h<D.work.to;h++)a.push(h);return a};
const clientDays=()=>upcoming(D.work).filter(d=>!D.dayoff.includes(dk(d)));
// в демо часть часов «занята по телефону», чтобы расписание выглядело живым
function phList(k){if(!DEMO||!D.samples||D.phMade)return [];const d=parseDk(k);if((d-tomorrow())/864e5>6)return [];let s=d.getDate()*97+d.getMonth()*31+11;return hrs().filter(()=>{s=s*16807%2147483647;return s/2147483647<.3})}
function taken(k,h){if(phList(k).includes(h))return 'ph';if(((D.blocked||{})[k]||[]).includes(h))return 'cl';
  if(Array.isArray(D.reqs))return D.reqs.find(r=>r.dk===k&&r.status!=='cancel'&&r.status!=='mv'&&h>=r.h&&h<r.h+(r.len||1))||null;
  return ((D.busy||{})[k]||[]).includes(h)?'bz':null}

if(DEMO)seedPhone();
// ---------- цены ----------
const live=()=>D.svc.filter(s=>s.on);
const st={scr:'car',mode:'list',brand:BR.Kia?'Kia':Object.keys(BR)[0],model:'Rio',year:2014,sel:new Set(['oil','pads']),more:false,sym:new Set(),desc:'',day:null,slot:null,name:'',phone:'',ch:null,err:'',busy:false,z:null,zb:null};
const K=()=>{const [kl,kp]=BR[st.brand]||[1.1,1.2];const age=Y-st.year;const ka=age>15?1.25:age>8?1.12:1;return {kl:kl*ka,kp,ka}};
const ip=(s,c)=>{const lab=s.l*c.kl;return [r100(lab+s.p[0]*c.kp),r100(lab+s.p[1]*c.kp)]};
function calc(){const c=K();
  if(st.mode==='diag'){const lo=r100(D.diag*c.kl);return {lo,hi:r100(lo*1.8),h:1,items:[]}}
  const items=live().filter(s=>st.sel.has(s.id));let lo=0,hi=0,h=0;items.forEach(s=>{const p=ip(s,c);lo+=p[0];hi+=p[1];h+=s.h*c.ka});return {lo,hi,h,items}}
const carName=()=>(st.brand+' '+st.model.trim()).trim()+', '+st.year;
const need=()=>Math.max(1,Math.ceil(calc().h-1e-9));
const fits=(k,h)=>{const n=need();if(h+n>D.work.to)return false;for(let i=0;i<n;i++)if(taken(k,h+i))return false;return true};
function firstFree(){for(const d of clientDays()){const k=dk(d);for(const h of hrs())if(fits(k,h))return {k,h}}return null}
const ICON_Q='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M11 8v3M11 14h.01"/></svg>';
const ICON_OK='<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ICON_WAIT='<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>';
const ICON_NO='<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>';

// какими способами клиент может получить ответ
function chans(){if(SERVER)return D.channels||{call:true};const n=D.ntf;return {sms:n.sms,tg:n.tg?'demo':null,max:n.max?'demo':n.maxm!==false?'manual':null,call:true}}
// MAX без бота: мастер пишет клиенту сам
const maxManual=()=>chans().max==='manual';
const hasBot=ch=>(ch==='tg'||ch==='max')&&chans()[ch]&&chans()[ch]!=='manual';
const availCh=()=>{const c=chans();return CHORDER.filter(k=>c[k])};
const CHHINT={sms:'Ответ мастера придёт SMS на ваш номер.',tg:'После записи откройте нашего бота в Telegram — ответ придёт туда.',max:'После записи откройте нашего бота в MAX — ответ придёт туда.',maxm:'Мастер напишет вам в MAX на этот номер.',call:'Мастер перезвонит, чтобы подтвердить время.'};

// =====================================================================
// САЙТ КЛИЕНТА
// =====================================================================
const MINE='avtoservis-mine';
function mine(){try{const m=JSON.parse(localStorage.getItem(MINE)||'null');if(m&&m.t&&m.dk>=dk(today()))return m}catch(e){}return null}
function remember(t,k,h){try{localStorage.setItem(MINE,JSON.stringify({t,dk:k,h}))}catch(e){}}
// Запись по шагам: машина → что нужно (или диагностика) → день → время → контакты
const STEPS={car:1,work:2,diag:2,day:3,time:4,contact:5};
const BACK={work:'car',diag:'work',day:()=>st.mode==='diag'?'diag':'work',time:'day',contact:'time'};
function wzHead(title,sub){const n=STEPS[st.scr];const b=BACK[st.scr];const to=typeof b==='function'?b():b;
  return `<div class="wz">${to?`<button class="back" data-go="${to}">← Назад</button>`:'<span></span>'}<span class="wzn">Шаг ${n} из 5</span></div>
  <div class="wzbar" aria-hidden="true"><i data-sx="width:${n*20}%"></i></div><h2>${title}</h2>${sub?`<p class="note">${sub}</p>`:''}`}
const whatTxt=()=>st.mode==='diag'?'Диагностика':calc().items.map(s=>s.n).join(', ');
const dayName=d=>(dk(d)===dk(tomorrow())?'Завтра':WD[d.getDay()])+', '+dm(d);
function summary(){const c=calc();
  return `<div class="wzsum"><b>${esc(carName())}</b> · ${esc(whatTxt())} · <span class="nw">${rng(c.lo,c.hi)}</span> · ≈ ${st.mode==='diag'?'30–60 мин':dur(c.h)}</div>`}
function car(){const m=mine();
  return `${m?`<button class="mine" data-z="${esc(m.t)}"><span>Ваша заявка на ${whenTxt(m.dk,m.h)}</span><b>Статус →</b></button>`:''}
  ${wzHead('Ваша машина','Марка и год нужны, чтобы посчитать примерную цену.')}
  <label class="fl">Марка<select class="inp" id="brand">${Object.keys(BR).map(b=>`<option${b===st.brand?' selected':''}>${esc(b)}</option>`).join('')}</select></label>
  <label class="fl">Модель<input class="inp" id="model" value="${esc(st.model)}" autocomplete="off" maxlength="40" placeholder="Например: Rio"></label>
  <label class="fl">Год выпуска<select class="inp" id="year">${Array.from({length:Y-1979},(_,i)=>Y-i).map(y=>`<option${y===st.year?' selected':''}>${y}</option>`).join('')}</select></label>
  <div class="push"><button class="main b" data-go="work">Далее</button></div>`}
function work(){const c=calc();const cc=K();const pops=live().filter(s=>s.pop),rest=live().filter(s=>!s.pop);
  return `${wzHead('Что нужно сделать?','')}
  <button class="diagB" data-go="diag"><span class="ic">${ICON_Q}</span><span data-sx="flex:1"><b>Не знаю, что сломалось</b><small>Диагностика от ${rub(r100(D.diag*cc.kl))}, ≈ 30 мин</small></span><span aria-hidden="true">→</span></button>
  <div class="sub">Или выберите работы</div>
  <div class="chips" data-sx="margin-top:0">${pops.map(s=>`<button class="chip" data-s="${esc(s.id)}" aria-pressed="${st.sel.has(s.id)}">${esc(s.n)}</button>`).join('')}${rest.length?`<button class="chip" data-more="1" aria-pressed="${st.more}">${st.more?'Свернуть':'Ещё…'}</button>`:''}</div>
  ${st.more?`<div class="more">${rest.map(s=>`<label class="mi"><input type="checkbox" data-s="${esc(s.id)}"${st.sel.has(s.id)?' checked':''}><span>${esc(s.n)}</span><em>от ${rub(ip(s,cc)[0])}</em></label>`).join('')}</div>`:''}
  <div class="sum"><div><small>${c.items.length?'Примерно, для '+esc(carName()):'Цена появится здесь'}</small><span class="tot">${c.items.length?rng(c.lo,c.hi):'—'}</span></div><span data-sx="color:var(--mut);font-size:14px;white-space:nowrap">${c.items.length?'≈ '+dur(c.h):''}</span></div>
  <div class="push"><button class="main b" data-go="day" data-mode="list" ${c.items.length?'':'disabled'}>${c.items.length?'Далее':'Выберите хотя бы одну работу'}</button></div>`}
function diag(){const c=calc();
  return `${wzHead('Что вы замечаете?','Отметьте всё, что подходит. Мастеру будет проще найти причину.')}
  <div class="chips" data-sx="margin-top:0">${SY.map((n,i)=>`<button class="chip" data-y="${i}" aria-pressed="${st.sym.has(i)}">${esc(n)}</button>`).join('')}</div>
  <label class="fl">Опишите своими словами (необязательно)<textarea class="inp" id="desc" rows="3" maxlength="500" placeholder="Например: стучит спереди справа на неровностях" data-sx="resize:vertical">${esc(st.desc)}</textarea></label>
  <div class="box" data-sx="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><small data-sx="color:var(--dim);font-size:12.5px">Диагностика, ${esc(carName())}</small><div class="tot" data-sx="font-size:21px">${rng(c.lo,c.hi)}</div></div><span data-sx="color:var(--mut);font-size:13.5px;text-align:right">≈ 30–60 мин<br>ремонт после осмотра</span></div>
  <div class="push"><button class="main b" data-go="day" data-mode="diag">Далее</button></div>`}
function day(){const days=clientDays();
  if(!days.length)return wzHead('Выберите день','')+`<p class="note">Сейчас онлайн-запись закрыта. Позвоните: ${esc(D.info.phone)}</p>`;
  return `${wzHead('Выберите день','')}${summary()}
  <div class="dlist">${days.map(d=>{const k=dk(d);const n=hrs().filter(h=>fits(k,h)).length;
    return `<button class="dbtn" data-d="${k}" ${n?'':'disabled'} aria-pressed="${k===st.day}"><b>${dayName(d)}</b><small>${n?'свободно '+n+' '+pl(n):'всё занято'}</small><span aria-hidden="true">${n?'→':''}</span></button>`}).join('')}</div>`}
function time(){const k=st.day;const free=hrs().filter(h=>fits(k,h));
  return `${wzHead('Выберите время',dayName(parseDk(k)))}${summary()}
  ${free.length?`<div class="slots">${hrs().map(h=>`<button class="slot" data-h="${h}" ${fits(k,h)?'':'disabled'} aria-pressed="${h===st.slot}">${h}:00</button>`).join('')}</div>`
  :'<p class="note">На этот день время уже заняли. Нажмите «Назад» и выберите другой день.</p>'}`}
const LEGAL=SERVER?{p:'legal.php?d=privacy',c:'legal.php?d=consent'}:{p:'privacy.html',c:'consent.html'};
function contact(){const av=availCh();if(!av.includes(st.ch))st.ch=av[0];const c=calc();
  return `${wzHead('Ваши контакты','Осталось указать, как с вами связаться.')}
  <div class="box rows"><div><span>Когда</span><b>${whenTxt(st.day,st.slot)}</b></div><div><span>Машина</span><b>${esc(carName())}</b></div><div><span>Что</span><b>${esc(whatTxt())}</b></div><div><span>Примерно</span><b class="nw">${rng(c.lo,c.hi)}</b></div></div>
  <label class="fl">Имя<input class="inp" id="name" value="${esc(st.name)}" autocomplete="name" maxlength="60" placeholder="Как к вам обращаться"></label>
  <label class="fl">Телефон<input class="inp" id="phone" type="tel" value="${esc(st.phone)}" autocomplete="tel" maxlength="30" placeholder="+7 ..."></label>
  <div><div class="sub" data-sx="font-size:14.5px">Как сообщить вам ответ?</div>
  <div class="chs">${av.map(k=>`<button class="chip" data-ch="${k}" aria-pressed="${st.ch===k}">${CHI[k]}${CHN[k]}</button>`).join('')}</div>
  <p class="note" data-sx="font-size:13.5px;margin-top:6px">${CHHINT[st.ch==='max'&&maxManual()?'maxm':st.ch]||''}</p></div>
  <input class="hp" id="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
  <label class="agree"><input type="checkbox" id="agree"${st.agree?' checked':''}><span>Я даю <a href="${LEGAL.c}" target="_blank" rel="noopener">согласие на обработку персональных данных</a> и ознакомлен(а) с <a href="${LEGAL.p}" target="_blank" rel="noopener">политикой конфиденциальности</a></span></label>
  <p class="err">${esc(st.err)}</p>
  <div class="push"><button class="main b" data-send="1" ${st.busy?'disabled':''}>${st.busy?'Отправляем…':'Записаться'}</button>
  </div>`}
function connectBox(ch,link,after){const n=ch==='tg'?'Telegram':'MAX';
  const btn=DEMO?`<button class="main b" data-democonnect="${ch}">Открыть ${n}</button>`:`<a class="main b" href="${esc(link)}" target="_blank" rel="noopener">Открыть ${n}</a>`;
  return `<div class="connect"><b>${after?'Последний шаг: ':''}получите ответ в ${n}</b><p>Откройте бота и нажмите «Старт». Мастер подтвердит запись — сообщение придёт туда.</p>${btn}</div>`}
let last=null;
function done(){const q=last;const sms=chans().sms;
  const how={sms:'Мастер подтвердит запись — придёт SMS на ваш номер.',tg:'Мастер подтвердит запись сообщением в Telegram.',max:'Мастер подтвердит запись сообщением в MAX.',maxm:'Мастер напишет вам в MAX, обычно в течение часа.',call:'Мастер перезвонит вам, чтобы подтвердить время.'}[q.channel==='max'&&maxManual()?'maxm':q.channel]||'';
  const link=q.links&&q.links[q.channel];
  return `<div class="ok">${ICON_OK}</div>
  <h2 data-sx="text-align:center">Заявка отправлена</h2>
  <p class="note" data-sx="text-align:center">${how}${hasBot(q.channel)&&sms?' Если не откроете бота — ответ придёт SMS.':''}</p>
  ${hasBot(q.channel)&&(link||DEMO)?connectBox(q.channel,link,true):''}
  <div class="box rows"><div><span>Когда</span><b>${whenTxt(q.dk,q.h)}</b></div><div><span>Машина</span><b>${esc(q.car)}</b></div><div><span>Что</span><b>${esc(q.short)}</b></div><div><span>Примерно</span><b class="nw">${esc(q.price)}</b></div><div><span>Адрес</span><b>${esc(fullAddr())}</b></div></div>
  <div class="cact"><a href="${esc(mapUrl())}" target="_blank" rel="noopener">Как проехать</a>${phDigits(D.info.phone).length>=10?`<a href="tel:+${phDigits(D.info.phone)}">Позвонить</a>`:''}</div>
  <div class="push"><button class="ghost" data-z="${esc(q.token)}" data-sx="width:100%">Статус заявки</button>${DEMO?`<a class="peek" href="${CAB}">Посмотреть заявку глазами мастера →</a>`:''}<button class="ghost" data-again="1" data-sx="width:100%">Новая запись</button></div>`}
const ZT={new:['Ждём ответа мастера','wait',ICON_WAIT],ok:['Запись подтверждена','',ICON_OK],mv:['Мастер просит выбрать другое время','wait',ICON_WAIT],cancel:['Запись отменена','no',ICON_NO]};
function status(){const b=st.zb;
  if(!b)return `<button class="back" data-go="car">← На главную</button><p class="note">${st.err?esc(st.err):'Загружаем…'}</p>`;
  const z=ZT[b.status]||ZT.new;const link=b.links&&b.links[b.channel];
  return `<button class="back" data-go="car">← На главную</button><div class="ok ${z[1]}">${z[2]}</div><h2 data-sx="text-align:center">${z[0]}</h2>
  ${b.status==='new'?`<p class="note" data-sx="text-align:center">${{sms:'Ответ придёт SMS.',tg:'Ответ придёт в Telegram.',max:maxManual()?'Мастер напишет в MAX.':'Ответ придёт в MAX.',wa:'Мастер напишет в WhatsApp.',call:'Мастер перезвонит.'}[b.channel]||''}</p>`:''}
  ${b.status==='mv'?'<p class="note" data-sx="text-align:center">На это время записать не получается. Выберите другое — это займёт минуту.</p><button class="main b" data-go="car">Выбрать другое время</button>':''}
  ${b.status==='new'&&hasBot(b.channel)&&!b.linked&&(link||DEMO)?connectBox(b.channel,link,false):''}
  <div class="box rows"><div><span>Когда</span><b>${esc(b.when)}</b></div><div><span>Машина</span><b>${esc(b.car)}</b></div><div><span>Что</span><b>${esc(b.what)}</b></div>${b.price?`<div><span>Примерно</span><b class="nw">${esc(b.price)}</b></div>`:''}<div><span>Адрес</span><b>${esc(fullAddr())}</b></div></div>
  <div class="cact"><a href="${esc(mapUrl())}" target="_blank" rel="noopener">Как проехать</a>${phDigits(D.info.phone).length>=10?`<a href="tel:+${phDigits(D.info.phone)}">Позвонить</a>`:''}</div>
  <div class="push"><button class="ghost" data-zre="1">Обновить статус</button></div>`}
async function loadStatus(t){st.z=t;st.zb=null;st.err='';st.scr='status';renderClient();
  try{history.replaceState(null,'','?z='+encodeURIComponent(t))}catch(e){}
  if(DEMO){D=load();const r=D.reqs.find(x=>x.token===t||x.id===t);
    if(!r){st.err='Заявка не найдена. Возможно, демо было сброшено.';renderClient();return}
    st.zb={when:whenTxt(r.dk,r.h),car:r.car,what:r.kind==='diag'?'Диагностика':r.what,price:r.price,status:r.status,channel:r.channel,linked:!!r.linked,links:{}};renderClient();return}
  try{const j=await api('status&t='+encodeURIComponent(t));D=j.state;st.zb=j.b}catch(e){st.err=e.message}renderClient()}
function paintAbout(){const sec=$('#aboutSec');if(!sec)return;const a=(D.info.about||'').trim(),ph=D.photos||[];sec.hidden=!a&&!ph.length;if(sec.hidden)return;
  const el=$('#about');el.className='about'+(ph.length?'':' nophoto')+(a?'':' notext');
  el.innerHTML=(a?`<p>${esc(a)}</p>`:'')+(ph.length?`<div class="gal">${ph.slice(0,8).map(s=>`<img src="${esc(s)}" alt="Фото сервиса" loading="lazy">`).join('')}</div>`:'')}
function demoThemes(){const e=$('#demoTheme');if(!e)return;e.innerHTML='Тема: '+THEMES.map(t=>`<button data-dt="${t.id}" aria-pressed="${(D.theme||{}).id===t.id}">${t.name}</button>`).join('')}
const VIEWS={car,work,diag,day,time,contact,done,status};
// ---------- анимации ----------
const CALM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ORDER=['car','work','diag','day','time','contact','done','status'];
let shownScr=null,shownTot=null;
function animateStep(prev){const w=$('#w');
  w.classList.remove('go-f','go-b','still');
  if(prev===null)return;
  if(prev===st.scr){w.classList.add('still');return}
  void w.offsetWidth;w.classList.add(ORDER.indexOf(st.scr)>=ORDER.indexOf(prev)?'go-f':'go-b');
  const bar=w.querySelector('.wzbar i');const p=STEPS[prev];
  if(bar&&p&&!CALM){const to=bar.style.width;bar.style.transition='none';bar.style.width=p*20+'%';void bar.offsetWidth;bar.style.transition='';bar.style.width=to}}
function animateTotal(){const el=$('#w .tot');if(!el||!/\d/.test(el.textContent)){shownTot=null;return}
  const c=calc();const from=shownTot;shownTot={lo:c.lo,hi:c.hi};
  if(!from||CALM||(from.lo===c.lo&&from.hi===c.hi))return;
  const t0=performance.now(),T=450;
  (function f(t){const k=Math.min(1,Math.max(0,(t-t0)/T)),e=1-Math.pow(1-k,3);
    el.textContent=rng(Math.round((from.lo+(c.lo-from.lo)*e)/100)*100,Math.round((from.hi+(c.hi-from.hi)*e)/100)*100);
    if(k<1)requestAnimationFrame(f);else el.textContent=rng(c.lo,c.hi)})(t0)}
function popEl(sel,cls){cls=cls||'pop';const e=$('#w').querySelector(sel);if(e){e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls)}}
function initMotion(){
  const car=$('.car');if(car){const b=car.querySelector('.body');
    if(b)b.addEventListener('animationend',e=>{if(e.animationName==='drive')car.classList.add('parked')});
    car.addEventListener('click',()=>{if(CALM)return;car.classList.remove('parked');
      car.querySelectorAll('.body,.whl,.speed,.hl').forEach(x=>{x.style.animation='none';x.getBoundingClientRect();x.style.animation=''})})}
  const els=[...$$('main .sec'),...$$('.tiles,.steps,.contacts,.cta')];
  els.forEach(e=>e.classList.add('rv'));
  if(CALM||!('IntersectionObserver' in window)){els.forEach(e=>e.classList.add('in'));return}
  const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{rootMargin:'0px 0px -8% 0px'});
  els.forEach(e=>io.observe(e))}
function renderClient(){paintInfo();document.title='Автосервис «'+(D.info.name||'Автосервис')+'»'+(D.info.city?', '+D.info.city:'')+': ремонт и запись онлайн';
  if(!(st.scr in VIEWS))st.scr='car';
  if(st.scr==='contact'&&(st.slot===null||!fits(st.day,st.slot))){st.scr='time';st.slot=null}
  if(st.scr==='time'&&!clientDays().some(d=>dk(d)===st.day))st.scr='day';
  const prevScr=shownScr;$('#w').innerHTML=VIEWS[st.scr]();shownScr=st.scr;animateStep(prevScr);animateTotal();
  const f=firstFree();$('#freeTop').textContent=f?'Свободно '+whenTxt(f.k,f.h):'Свободных окон пока нет';
  const c=K();if($('#tilesNote'))$('#tilesNote').textContent='Цены для '+carName()+', примерные';
  const pops=live().filter(s=>s.pop);const show=pops.concat(live().filter(s=>!s.pop)).slice(0,6);
  if($('#tiles'))$('#tiles').innerHTML=show.map(s=>{const p=ip(s,c);return `<div class="tile"><div><b>${esc(s.n)}</b><small>≈ ${dur(s.h*c.ka)}</small></div><i>от ${rub(p[0])}</i></div>`}).join('');
  paintAbout();if(DEMO)demoThemes()}
async function refreshPublic(){if(!SERVER)return;try{const j=await api('public');D=j.state;if(st.scr!=='done'&&st.scr!=='status'&&!st.busy){const a=document.activeElement;if(!a||!a.matches('input,textarea,select'))renderClient()}}catch(e){}}

async function send(){
  if(st.slot===null){st.scr='time';renderClient();return}
  if(!st.agree){st.err='Отметьте согласие на обработку персональных данных — без него записать не получится';renderClient();popEl('.agree','shake');return}
  if(phDigits(st.phone).length!==11){st.err='Укажите телефон полностью, например +7 900 123-45-67';renderClient();$('#phone').focus();popEl('#phone','shake');return}
  const c=calc();const dg=st.mode==='diag';
  if(DEMO){D=load();if(!fits(st.day,st.slot)){st.slot=null;st.scr='time';renderClient();toast('Это время только что заняли, выберите другое');return}
    const tok='d'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
    const r={id:tok,token:tok,kind:dg?'diag':'list',dk:st.day,h:st.slot,len:need(),car:carName(),
      what:dg?([...st.sym].map(i=>SY[i]).join(', ')||'не указаны'):c.items.map(s=>s.n).join('; '),desc:dg?st.desc.trim():'',price:rng(c.lo,c.hi),
      name:st.name.trim(),phone:st.phone.trim(),status:'new',channel:st.ch,linked:false,notified:'',ts:Date.now()};
    D.reqs.unshift(r);save();
    last={...r,short:dg?'Диагностика':(c.items.length>2?c.items.length+' работы':c.items.map(s=>s.n).join(', ')),links:{}};
    remember(tok,r.dk,r.h);st.scr='done';renderClient();return}
  st.busy=true;st.err='';renderClient();
  try{const j=await api('book',{mode:st.mode,ids:[...st.sel],brand:st.brand,model:st.model.trim(),year:st.year,sym:[...st.sym],desc:st.desc.trim(),
      dk:st.day,h:st.slot,name:st.name.trim(),phone:st.phone.trim(),channel:st.ch,hp:($('#hp')||{}).value||'',ft:D.ft||'',consent:!!st.agree});
    D=j.state;last={kind:j.kind,dk:j.dk,h:j.h,car:j.car,short:j.short,price:j.price,token:j.token,channel:j.channel,links:j.links||{}};
    remember(j.token,j.dk,j.h);st.scr='done'}
  catch(e){st.err=e.message;if(e.code===412){try{D=(await api('public')).state}catch(x){}}if(e.code===409){st.slot=null;st.err='';st.scr='time';try{D=(await api('public')).state}catch(x){}toast(e.message)}}
  st.busy=false;renderClient()}

function initClient(){
  const SHEET=$('#pbody'); // новый сайт: запись открывается в окне поверх визитки (site.js)
  if(!SHEET)initMotion();
  if(DEMO){$('#demobar').hidden=false;if($('#demoFoot'))$('#demoFoot').hidden=false}
  const w=$('#w');
  const go=()=>{renderClient();if(SHEET){SHEET.scrollTo({top:0,behavior:CALM?'auto':'smooth'});return}
    const r=w.getBoundingClientRect();if(r.top<0||r.top>innerHeight*.6)w.scrollIntoView({block:'start'})};
  w.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.go){const g=b.dataset.go;if(b.dataset.mode)st.mode=b.dataset.mode;if(g==='diag')st.mode='diag';if(g==='work')st.mode='list';
      if(g==='car'&&(st.scr==='status'||st.scr==='done')){st.mode='list';st.z=null;st.slot=null;try{history.replaceState(null,'',location.pathname)}catch(x){}}
      st.scr=g;st.err='';if(g==='day')refreshPublic();go();return}
    if(b.dataset.s){const id=b.dataset.s;st.sel.has(id)?st.sel.delete(id):st.sel.add(id);renderClient();popEl('.chip[data-s="'+CSS.escape(id)+'"]');return}
    if(b.dataset.more){st.more=!st.more;renderClient();return}
    if(b.dataset.y){const i=+b.dataset.y;st.sym.has(i)?st.sym.delete(i):st.sym.add(i);renderClient();popEl('[data-y="'+i+'"]');return}
    if(b.dataset.d){st.day=b.dataset.d;st.slot=null;st.scr='time';go();return}
    if(b.dataset.h){st.slot=+b.dataset.h;st.err='';st.scr='contact';go();return}
    if(b.dataset.ch){st.ch=b.dataset.ch;renderClient();popEl('[data-ch="'+st.ch+'"]');return}
    if(b.dataset.send){if(!st.busy)send();return}
    if(b.dataset.z){loadStatus(b.dataset.z);w.scrollIntoView({block:'nearest'});return}
    if(b.dataset.zre){loadStatus(st.z);return}
    if(b.dataset.democonnect){const t=last?last.token:st.z;if(DEMO){D=load();const r=D.reqs.find(x=>x.token===t);if(r){r.linked=true;save()}}
      toast('В рабочей версии откроется бот сервиса. Клиент нажимает «Старт» — и ответ мастера придёт туда');if(st.scr==='status')loadStatus(st.z);return}
    if(b.dataset.again){Object.assign(st,{scr:'car',mode:'list',slot:null,sym:new Set(),desc:'',err:''});renderClient();return}
  });
  w.addEventListener('change',e=>{const t=e.target;
    if(t.id==='brand'){st.brand=t.value;renderClient()}
    else if(t.id==='year'){st.year=+t.value;renderClient()}
    else if(t.id==='agree'){st.agree=t.checked;if(t.checked&&st.err.startsWith('Отметьте')){st.err='';const e=w.querySelector('.err');if(e)e.textContent=''}}
    else if(t.matches('.mi input')){const id=t.dataset.s;t.checked?st.sel.add(id):st.sel.delete(id);renderClient()}});
  w.addEventListener('input',e=>{const t=e.target;
    if(t.id==='model'){st.model=t.value;const l=w.querySelector('.sum small');if(l&&calc().items.length)l.textContent='Примерно, для '+carName()}
    if(t.id==='desc')st.desc=t.value;if(t.id==='name')st.name=t.value;if(t.id==='phone')st.phone=t.value});
  $$('[data-top]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();$('#start').scrollIntoView()}));
  const dt=$('#demoTheme');if(dt)dt.addEventListener('click',e=>{const b=e.target.closest('[data-dt]');if(!b)return;D=load();D.theme={id:b.dataset.dt,accent:''};save();renderClient()});
  const z=new URLSearchParams(location.search).get('z');
  if(z)loadStatus(z);else renderClient();
  if(SERVER)document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPublic()});
}

// =====================================================================
// КАБИНЕТ МАСТЕРА
// =====================================================================
const os={tab:'req',filter:'new',day:null,lstep:'login',set:false,add:null,edit:null,bk:null,bkm:null,mvDay:null,push:null,sent:null,resetFile:false,wsec:'home',le:null,dr:null,md:null};
const IC={
 req:SVG('<path d="M4 5h16v11H8l-4 4z"/>',22),
 sch:SVG('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',22),
 pr:SVG('<path d="M3 12l9-9h8v8l-9 9z"/><circle cx="16" cy="8" r="1.5"/>',22),
 web:SVG('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/>',22),
 set:SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',22),
 site:SVG('<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',22),
 bell:SVG('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>'),
 mail:SVG('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>')};
const TABS=[['req','Заявки'],['sch','Расписание'],['pr','Цены'],['web','Мой сайт'],['set','Настройки']];
const newCount=()=>(D.reqs||[]).filter(r=>r.status==='new').length;
const ST={new:['Новая',''],ok:['Подтверждена','g'],mv:['Предложено другое время','m'],cancel:['Отменена','x']};
const clientUrl=()=>SERVER&&D.site?D.site:(()=>{try{return new URL('./',location.href).href}catch(e){return ''}})();
const authed=()=>DEMO?!!D.auth:!!(D&&D.csrf);

// действие мастера: в демо меняем данные в браузере, в рабочей версии — на сервере
let busy=false;
async function act(a,p,local,msg){if(busy)return false;
  if(DEMO){let m;try{m=local?local():undefined}catch(e){toast(e.message);return false}save();renderOwner();if(m!==null)toast(m||msg||'Сохранено');return true}
  busy=true;document.body.style.cursor='progress';
  try{const j=await api(a,p||{});if(j.state)D=j.state;renderOwner();toast(j.msg||msg||'Сохранено');return true}
  catch(e){if(e.code===401)loggedOut('Войдите снова');else toast(e.message);return false}
  finally{busy=false;document.body.style.cursor=''}}
function loggedOut(msg){D=Object.assign({},BOOT.state||D,{csrf:null});os.lstep='login';renderOwner();if(msg)toast(msg)}
const fail=m=>{throw new Error(m)};

// ----- вход -----
function renderLogin(){const L=$('#login');const tzs=BOOT.timezones||{};const s=os.lstep;
  const head=`<div class="appicon">${esc(letter())}</div><h1>${s==='setup'?'Настройка кабинета':'Кабинет мастера'}</h1>`;
  let body='';
  if(DEMO)body=`<p data-sx="margin:0;color:var(--mut)">${esc(D.info.name)} · заявки, расписание и цены в одном месте</p>
    <label class="fl" data-sx="font-size:13.5px">Пароль<input class="inp" id="lpass" type="password" autocomplete="current-password"></label>
    <button class="main b" data-l="in">Войти</button><p class="demo-hint">Это демо: подойдёт любой пароль.</p><a class="ghost" href="./">← Вернуться на сайт клиента</a>`;
  else if(s==='setup')body=`<p data-sx="margin:0;color:var(--mut)">Делается один раз. Код установки лежит в файле <b>core/data/setup-code.txt</b> на хостинге.</p>
    <label class="fl">Код установки<input class="inp" id="sCode" inputmode="numeric" maxlength="6" autocomplete="off"></label>
    <label class="fl">Название сервиса<input class="inp" id="sName" maxlength="80" placeholder="Например: Привод"></label>
    <div class="g2"><label class="fl">Город<input class="inp" id="sCity" maxlength="40"></label><label class="fl">Телефон<input class="inp" id="sPhone" type="tel" maxlength="30"></label></div>
    <label class="fl">Адрес (улица, дом, бокс)<input class="inp" id="sAddr" maxlength="120"></label>
    <label class="fl">Часовой пояс<select class="inp" id="sTz">${Object.entries(tzs).map(([k,v])=>`<option value="${esc(k)}"${k==='Europe/Moscow'?' selected':''}>${esc(v)}</option>`).join('')}</select></label>
    <div class="fl">Фирменный цвет сайта<div class="swatches" id="sAccs">${ACCENTS.map((c,i)=>`<button type="button" data-acc="${c}" data-sx="background:${c}" aria-label="${ACC_N[i]}" aria-pressed="${i===0}"></button>`).join('')}</div></div>
    <label class="fl">Пароль для входа (не короче 8 символов)<input class="inp" id="sPass" type="password" autocomplete="new-password"></label>
    <label class="fl">Пароль ещё раз<input class="inp" id="sPass2" type="password" autocomplete="new-password"></label>
    <p class="err" id="lerr"></p><button class="main b" data-l="setup">Сохранить и войти</button>`;
  else if(s==='reset')body=`<p data-sx="margin:0;color:var(--mut)">Пришлём код в Telegram, MAX, на почту или SMS — туда, что подключено в кабинете. Если ничего не подключено, код появится в файле на хостинге.</p>
    <p class="err" id="lerr"></p><button class="main b" data-l="rq">Прислать код</button><button class="ghost" data-l="rqf">Код через хостинг</button><button class="ghost" data-l="login">Назад</button>`;
  else if(s==='reset2')body=`${os.resetFile?`<p data-sx="margin:0;color:var(--mut)">Код записан в файл на хостинге. Он действует 30 минут.</p>
    <ol data-sx="margin:0;padding-left:20px;color:var(--mut)"><li>Панель Beget → «Файловый менеджер».</li><li>Папка <b>core/data</b> рядом с public_html.</li><li>Откройте файл <b>reset-code.txt</b> — в нём 6 цифр.</li></ol>`
    :'<p data-sx="margin:0;color:var(--mut)">Код отправлен: '+esc((os.sent||[]).join(', '))+'. Он действует 30 минут.</p>'}
    <label class="fl">Код<input class="inp" id="rCode" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></label>
    <label class="fl">Новый пароль<input class="inp" id="rPass" type="password" autocomplete="new-password"></label>
    <p class="err" id="lerr"></p><button class="main b" data-l="rset">Сменить пароль и войти</button><button class="ghost" data-l="login">Назад</button>`;
  else if(s==='nocode')body=`<p data-sx="margin:0;color:var(--mut)">В кабинете не подключено ни одного способа получить код. Сбросить пароль можно через хостинг:</p>
    <ol data-sx="margin:0;padding-left:20px;color:var(--mut)"><li>Зайдите в панель Beget → «Файловый менеджер».</li><li>Откройте папку <b>core/data</b> рядом с public_html.</li><li>Создайте пустой файл <b>reset-password.txt</b>.</li><li>Вернитесь сюда и нажмите «Прислать код» ещё раз.</li></ol>
    <button class="main b" data-l="rq">Прислать код</button><button class="ghost" data-l="login">Назад</button>`;
  else body=`<p data-sx="margin:0;color:var(--mut)">${esc(D.info.name)} · заявки, расписание и цены</p>
    <label class="fl" data-sx="font-size:13.5px">Пароль<input class="inp" id="lpass" type="password" autocomplete="current-password"></label>
    <p class="err" id="lerr"></p><button class="main b" data-l="in">Войти</button><button class="ghost" data-l="reset">Забыли пароль?</button>`;
  L.innerHTML=`<div class="lcard">${head}${body}</div>`;
  const f=L.querySelector('input');if(f)f.focus()}
async function loginAct(a){const v=id=>{const e=$('#'+id);return e?e.value:''};const err=m=>{const e=$('#lerr');if(e)e.textContent=m};
  if(DEMO){if(a==='in'){D.auth=true;save();renderOwner()}return}
  if(a==='login'||a==='reset'){os.lstep=a;renderLogin();return}
  if(busy)return;busy=true;
  try{
    if(a==='in'){const j=await api('login',{pass:v('lpass')});D=j.state;renderOwner()}
    else if(a==='setup'){if(v('sPass')!==v('sPass2'))throw new Error('Пароли не совпадают');
      const j=await api('setup',{code:v('sCode').trim(),name:v('sName'),city:v('sCity'),addr:v('sAddr'),phone:v('sPhone'),tz:v('sTz'),theme:'night',accent:(($('#sAccs [aria-pressed=true]')||{}).dataset||{}).acc||ACCENTS[0],pass:v('sPass')});
      BOOT.setup=true;D=j.state;os.tab='set';renderOwner();toast('Кабинет настроен. Подключите уведомления о заявках')}
    else if(a==='rq'){const j=await api('reset_request',{});
      os.resetFile=!!j.file;os.sent=j.sent||[];os.lstep='reset2';renderLogin()}
    else if(a==='rqf'){const j=await api('reset_request',{via:'file'});os.resetFile=!!j.file;os.sent=j.sent||[];os.lstep='reset2';renderLogin()}
    else if(a==='rset'){const j=await api('reset_confirm',{code:v('rCode').trim(),pass:v('rPass')});D=j.state;renderOwner();toast('Пароль изменён')}
  }catch(e){err(e.message)}finally{busy=false}}

// ----- веб-приложение (установка на экран «Домой») -----
let installEvt=null;
const isStandalone=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}};
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function installBody(){
  if(installEvt)return `<b>Установите кабинет как приложение</b><p>Иконка появится на экране телефона, кабинет будет открываться без браузера.</p><button class="main b" data-install="1" data-sx="margin-top:10px;min-height:46px;font-size:16px">Установить приложение</button>`;
  if(isIOS())return `<b>Добавьте кабинет на экран «Домой»</b><p>Откройте эту страницу в Safari → кнопка «Поделиться» (квадрат со стрелкой вверх) → «На экран Домой» → «Добавить».</p>`;
  return `<b>Добавьте кабинет на экран телефона</b><p>Откройте эту страницу в Chrome или Яндекс Браузере → меню ⋮ → «Установить приложение» или «Добавить на главный экран».</p>`}
function installBox(){if(isStandalone())return `<div class="box"><b>Приложение установлено</b><p class="note" data-sx="margin:4px 0 0;font-size:14px">Кабинет открывается с иконки на экране телефона.</p></div>`;
  return `<div class="box install" data-sx="margin:0"><div>${installBody()}</div></div>`}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(MODE==='owner'&&authed()&&os.add===null&&os.edit===null&&!os.bkm)renderOwner()});
window.addEventListener('appinstalled',()=>{installEvt=null;if(MODE==='owner'){toast('Готово: кабинет на экране телефона');renderOwner()}});

function navHtml(mobile){const n=newCount();return TABS.map(([k,t])=>`<button class="${mobile?'':'tab'}" data-tab="${k}" ${os.tab===k?'aria-current="page"':''}>${IC[k]}<span>${t}</span>${k==='req'&&n?`<span class="bd">${n}</span>`:''}</button>`).join('')}

// ----- Заявки -----
function waText(r){const hi='Здравствуйте'+(r.name?', '+r.name:'')+'! Это '+D.info.name+'. ';
  return r.status==='mv'?hi+'На '+whenTxt(r.dk,r.h)+' записать не получается. Когда вам ещё удобно приехать?'
  :hi+'Подтверждаю запись: '+whenTxt(r.dk,r.h)+'. Адрес: '+fullAddr()+'. Ждём вас!'}
function contactBtns(r){const d=phDigits(r.phone);if(d.length<10)return '';return `<a href="tel:+${d}">Позвонить</a>`}
function waBtn(r){const d=phDigits(r.phone);if(d.length<10)return '';
  return `<button class="wa" data-maxmsg="${esc(r.id)}">Написать в MAX</button>`}
async function maxMsg(r){const t=waText(r);let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){}
  window.open('https://web.max.ru/','_blank','noopener');
  toast(ok?'Текст скопирован. В MAX найдите клиента по номеру '+r.phone+' и вставьте сообщение':'Найдите клиента в MAX по номеру '+r.phone+'. Текст: '+t)}
const NOTIF={tg:'отправлено в Telegram ✓',max:'отправлено в MAX ✓',sms:'отправлено SMS ✓',manual:'напишите или позвоните сами',fail:'не доставлено — позвоните клиенту'};
function chLine(r){if(r.kind==='manual'||!r.channel)return '';let s='Ответ клиенту: '+(CHN[r.channel]||r.channel).toLowerCase().replace('sms','SMS').replace('telegram','Telegram').replace('whatsapp','WhatsApp').replace('max','MAX');
  if(r.channel==='max'&&!N().max.on&&!r.notified)s+=' (напишите сами)';
  if((r.channel==='tg'||(r.channel==='max'&&N().max.on))&&!r.linked&&r.status==='new')s+=' · клиент ещё не открыл бота'+(N().sms.client?' (тогда уйдёт SMS)':'');
  if(r.notified&&NOTIF[r.notified])s+=' · '+NOTIF[r.notified];
  return `<span class="chn${r.notified==='fail'?' warn':''}">${CHI[r.channel]||''}${esc(s)}</span>`}
function reqCard(r){const s=ST[r.status]||ST.new;
  const tg=r.status==='new'?(r.kind==='diag'?'<span class="tag y">Нужен осмотр</span>':'<span class="tag">Новая запись</span>'):r.kind==='manual'&&r.status==='ok'?'<span class="tag m">Записан вручную</span>':`<span class="tag ${s[1]}">${s[0]}</span>`;
  const manualMsg=r.channel==='wa'||r.channel==='call'||(r.channel==='max'&&!N().max.on)||r.notified==='fail'||r.notified==='manual';
  return `<div class="rq${r.status==='new'?' new':''}" data-id="${esc(r.id)}"><div class="top"><span class="when">${whenTxt(r.dk,r.h)}</span>${tg}</div>
  <span>${esc(r.car)}${r.len>1?` <span class="k">· ${r.len} ч</span>`:''}</span>${r.what?`<span>${r.kind==='diag'?'Диагностика. Симптомы: ':''}${esc(r.what)}</span>`:''}${r.desc?`<span class="k">«${esc(r.desc)}»</span>`:''}
  ${r.price?`<span><span class="k">Ориентир:</span> ${esc(r.price)}</span>`:''}<span><span class="k">Клиент:</span> ${esc(r.name||'Без имени')} · <span class="nw">${esc(r.phone||'—')}</span>${r.sample?' <span class="k">· пример</span>':''}</span>
  ${chLine(r)}
  ${r.status==='new'?`<div class="acts"><button class="p" data-a="ok">Подтвердить</button><button data-a="mv">Другое время</button>${contactBtns(r)}<button data-a="cancel">Отклонить</button></div>`
  :r.status!=='cancel'?`<div class="acts">${manualMsg||r.kind==='manual'?waBtn(r):''}${contactBtns(r)}${r.status==='ok'?`<button data-goedit="${esc(r.id)}">Перенести / изменить</button>`:''}<button data-a="cancel">Отменить запись</button></div>`:''}</div>`}
function pReq(){const list=(D.reqs||[]).filter(r=>os.filter==='new'?r.status==='new':os.filter==='ok'?r.status==='ok'||r.status==='mv':true).slice().sort((a,b)=>(a.dk+String(a.h).padStart(2,'0')).localeCompare(b.dk+String(b.h).padStart(2,'0')));
  const n=newCount();const nf=N();const noAlerts=SERVER&&!nf.push&&!nf.tg.owner&&!nf.max.owner&&!nf.sms.owner&&!nf.email.to;
  return `${D.hideInstall||isStandalone()?'':`<div class="install"><img src="icons/icon-192.png" alt="" width="40" height="40" data-sx="border-radius:12px;flex:none"><div>${installBody()}</div><button data-hide="1" aria-label="Скрыть подсказку">×</button></div>`}
  ${noAlerts?`<div class="install"><span class="ni" data-sx="flex:none">${IC.bell}</span><div><b>Уведомления о заявках выключены</b><p>Включите их, чтобы не пропустить клиента.</p><button class="main b" data-tab="set" data-sx="margin-top:10px;min-height:44px;font-size:16px">Включить</button></div></div>`:''}
  <div class="ptitle"><h2>Заявки</h2><span>${n?n+' ждут ответа':'Новых заявок нет'}</span></div>
  <div class="filt"><button class="chip" data-f="new" aria-pressed="${os.filter==='new'}">Новые ${n?'('+n+')':''}</button><button class="chip" data-f="ok" aria-pressed="${os.filter==='ok'}">Подтверждённые</button><button class="chip" data-f="all" aria-pressed="${os.filter==='all'}">Все</button></div>
  ${list.length?list.map(reqCard).join(''):`<p class="empty">${os.filter==='new'?'Новых заявок нет. Как только клиент запишется на сайте, она появится здесь.':'Пока пусто'}</p>`}`}
function demoNotified(r,s){if(r.kind==='manual')return '';if(r.channel==='max'&&!D.ntf.max)return D.ntf.sms?'sms':'manual';if(r.channel==='tg'||r.channel==='max')return r.linked?r.channel:(D.ntf.sms?'sms':'fail');if(r.channel==='sms')return 'sms';return 'manual'}
function statusMsg(n,s){const base={ok:'Подтверждено',mv:'Предложено другое время',cancel:'Запись отменена, время освободилось'}[s];
  const tail={tg:'Клиенту ушло сообщение в Telegram',max:'Клиенту ушло сообщение в MAX',sms:'Клиенту ушло SMS',manual:'Напишите клиенту: кнопка «Написать в MAX», текст уже готов',fail:'Сообщение не доставлено — позвоните клиенту'}[n];
  return base+(tail?'. '+tail:'')+(DEMO&&n&&n!=='manual'?' (в демо не отправляется)':'')}

// ----- Расписание -----
function settingsBox(){const w=D.work;
  if(!os.set)return `<div class="box setb"><div><b>Рабочее время</b><small>${esc(hoursTxt())} · запись на ${w.ahead} дней вперёд</small></div><button class="sbtn" data-set="1">Изменить</button></div>`;
  const opt=(a,b,v,f)=>{let s='';for(let i=a;i<=b;i++)s+=`<option value="${i}"${i===v?' selected':''}>${f(i)}</option>`;return s};
  return `<div class="box setb open"><b>Рабочие дни</b>
  <div class="chips">${WORDER.map(i=>`<button class="chip" data-wd="${i}" aria-pressed="${w.days.includes(i)}">${WD[i]}</button>`).join('')}</div>
  <div class="g3"><label class="fl">Начало дня<select class="inp" data-wf="from">${opt(5,22,w.from,i=>i+':00')}</select></label>
  <label class="fl">Конец дня<select class="inp" data-wf="to">${opt(w.from+1,24,w.to,i=>i+':00')}</select></label>
  <label class="fl">Запись вперёд<select class="inp" data-wf="ahead">${[7,14,21,30,60].map(n=>`<option value="${n}"${n===w.ahead?' selected':''}>${n} дней</option>`).join('')}</select></label></div>
  <p class="note" data-sx="margin-top:12px;font-size:14px">Отдельный выходной или отпуск: выберите день ниже и нажмите «Сделать выходным».</p>
  <button class="ghost" data-set="0">Готово</button></div>`}
function takenEx(k,h,id){if(((D.blocked||{})[k]||[]).includes(h))return true;
  return (D.reqs||[]).some(r=>String(r.id)!==String(id)&&r.dk===k&&r.status!=='cancel'&&r.status!=='mv'&&h>=r.h&&h<r.h+(r.len||1))}
function fitsEx(k,h,len,id){if(h<D.work.from||h+len>D.work.to)return false;for(let i=0;i<len;i++)if(takenEx(k,h+i,id))return false;return true}
function freeRun(k,h){let n=0;while(h+n<D.work.to&&!taken(k,h+n))n++;return n}
// панель действий с записью в расписании
function bkPanel(r){const id=esc(r.id);
  if(os.bkm==='edit'){const mx=Math.min(8,(r.len||1)+freeAfter(r));
    return `<div class="sr bkp" data-id="${id}"><span></span><div class="addform">
    <label class="fl">Машина<input class="inp" id="eCar" value="${esc(r.car)}" maxlength="80"></label>
    <label class="fl">Работа<input class="inp" id="eWhat" value="${esc(r.what||'')}" maxlength="200" placeholder="Например: замена масла"></label>
    <div class="g2"><label class="fl">Имя<input class="inp" id="eName" value="${esc(r.name||'')}" maxlength="60"></label><label class="fl">Телефон<input class="inp" id="ePhone" type="tel" value="${esc(r.phone||'')}" maxlength="30"></label></div>
    <label class="fl">Сколько займёт<select class="inp" id="eLen">${Array.from({length:mx},(_,i)=>`<option value="${i+1}"${i+1===(r.len||1)?' selected':''}>${i+1} ч</option>`).join('')}</select></label>
    <div class="acts"><button class="p" data-bksave="1">Сохранить</button><button data-bkm="">Отмена</button></div></div></div>`}
  if(os.bkm==='move'){const days=upcoming(D.work).filter(d=>!D.dayoff.includes(dk(d)));const len=r.len||1;
    if(!os.mvDay||!days.some(d=>dk(d)===os.mvDay))os.mvDay=r.dk;
    const hs=hrs().filter(h=>fitsEx(os.mvDay,h,len,r.id));
    return `<div class="sr bkp" data-id="${id}"><span></span><div class="addform">
    <b>Перенести запись</b>
    <div class="g2"><label class="fl">День<select class="inp" id="mvDay">${days.map(d=>`<option value="${dk(d)}"${dk(d)===os.mvDay?' selected':''}>${WD[d.getDay()]}, ${dm(d)}</option>`).join('')}</select></label>
    <label class="fl">Время<select class="inp" id="mvH">${hs.map(h=>`<option value="${h}"${os.mvDay===r.dk&&h===r.h?' selected':''}>${h}:00</option>`).join('')}</select></label></div>
    ${hs.length?'':'<p class="note" data-sx="font-size:14px;margin:0">В этот день нет свободного времени на '+len+' ч. Выберите другой день.</p>'}
    ${r.kind!=='manual'?'<p class="note" data-sx="font-size:14px;margin:0">Клиенту уйдёт сообщение с новым временем.</p>':''}
    <div class="acts"><button class="p" data-bkmove="1"${hs.length?'':' disabled'}>Перенести</button><button data-bkm="">Отмена</button></div></div></div>`}
  return `<div class="sr bkp" data-id="${id}"><span></span><div class="addform">
    <div class="bkinfo"><span><span class="k">Клиент:</span> ${esc(r.name||'Без имени')} · <span class="nw">${esc(r.phone||'—')}</span></span>${r.kind!=='manual'&&r.what?`<span><span class="k">${r.kind==='diag'?'Симптомы':'Работы'}:</span> ${esc(r.what)}</span>`:''}${r.desc?`<span class="k">«${esc(r.desc)}»</span>`:''}${r.price?`<span><span class="k">Ориентир:</span> ${esc(r.price)}</span>`:''}<span><span class="k">Время:</span> ${whenTxt(r.dk,r.h)}, ${r.len||1} ч</span>${chLine(r)}</div>
    <div class="acts">${r.status==='new'?'<button class="p" data-a="ok">Подтвердить</button><button data-a="mv">Другое время</button>':''}<button data-bkm="move">Перенести</button><button data-bkm="edit">Изменить</button>${(r.channel==='max'&&!N().max.on)||r.kind==='manual'||r.notified==='manual'||r.notified==='fail'?waBtn(r):''}${contactBtns(r)}<button data-a="cancel">Отменить запись</button></div></div></div>`}
function freeAfter(r){let n=0;const e=r.h+(r.len||1);while(e+n<D.work.to&&!takenEx(r.dk,e+n,r.id))n++;return n}
function schRow(k,h,j,off){const t=taken(k,h);
  if(t==='ph')return `<div class="sr ph"><span class="h">${h}:00</span><span class="t">${PHCARS[(j+parseDk(k).getDate())%PHCARS.length]}<small>записан по телефону · пример</small></span><span></span></div>`;
  if(t==='cl')return off?'':`<div class="sr cl"><span class="h">${h}:00</span><span class="t" data-sx="color:var(--dim)">Закрыто</span><button class="sbtn" data-open="${h}">Открыть</button></div>`;
  if(t&&t.id!==undefined){const s=ST[t.status]||ST.new;const lbl=t.kind==='manual'?esc(t.car)+(t.what?' · '+esc(t.what):''):esc(t.car.split(',')[0])+' · '+(t.kind==='diag'?'диагностика':esc(t.what.split(';')[0]));
    const first=h===t.h,open=first&&String(os.bk)===String(t.id);
    return `<div class="sr bk${open?' open':''}"><span class="h">${h}:00</span><span class="t">${lbl}<small>${esc(t.name||'Клиент')} · ${t.status==='new'?'ждёт подтверждения':t.kind==='manual'?'записан вручную':s[0].toLowerCase()}${first?'':' · продолжение'}</small></span>${first?`<button class="sbtn${t.status==='new'?' p':''}" data-bk="${esc(t.id)}" aria-expanded="${open}">${open?'Свернуть':'Действия'}</button>`:'<span></span>'}</div>${open?bkPanel(t):''}`}
  if(off)return '';
  if(os.add===h){const mx=Math.max(1,freeRun(k,h));
    return `<div class="sr"><span class="h">${h}:00</span><div class="addform">
    <input class="inp" id="mWhat" placeholder="Машина и работа: Kia Rio, замена масла" maxlength="80">
    <div class="g2"><input class="inp" id="mName" placeholder="Имя клиента" maxlength="60"><input class="inp" id="mPhone" type="tel" placeholder="Телефон" maxlength="30"></div>
    <label class="fl">Сколько займёт<select class="inp" id="mLen">${Array.from({length:Math.min(mx,8)},(_,i)=>`<option value="${i+1}">${i+1} ч</option>`).join('')}</select></label>
    <div class="acts"><button class="p" data-madd="${h}">Записать</button><button data-mcancel="1">Отмена</button></div></div></div>`}
  return `<div class="sr"><span class="h">${h}:00</span><span class="t" data-sx="color:var(--green)">Свободно</span><span class="sbs"><button class="sbtn" data-add="${h}">Записать</button><button class="sbtn" data-close="${h}">Закрыть</button></span></div>`}
function pSch(){const days=upcoming(D.work);
  const head=`<div class="ptitle"><h2>Расписание</h2><span>Закрытое время клиенты на сайте не видят</span></div>${settingsBox()}`;
  if(!days.length)return head+'<p class="empty">Нет рабочих дней. Нажмите «Изменить» и отметьте их.</p>';
  if(!days.some(d=>dk(d)===os.day))os.day=dk(days[0]);
  const k=os.day,cur=parseDk(k),off=D.dayoff.includes(k);
  const rows=hrs().map((h,j)=>schRow(k,h,j,off)).join('');
  return `${head}
  <div class="days">${days.map(x=>{const xk=dk(x);const isOff=D.dayoff.includes(xk);const n=isOff?0:hrs().filter(h=>!taken(xk,h)).length;return `<button class="day${isOff?' off':''}" data-day="${xk}" aria-pressed="${xk===k}"><b>${wd(x)}, ${x.getDate()}</b><small>${isOff?'выходной':n?n+' своб.':'всё занято'}</small></button>`}).join('')}</div>
  <div class="dayhead"><b>${WD[cur.getDay()]}, ${dm(cur)}${off?' · выходной':''}</b><button class="sbtn" data-off="1">${off?'Сделать рабочим':'Сделать выходным'}</button></div>
  ${off?`<div class="sched"><p class="empty">Выходной: на сайте этот день не показывается.</p>${rows}</div>`:`<div class="sched">${rows}</div>`}`}

// ----- Цены -----
function svcForm(s){const v=s||{n:'',l:1000,p:[0,0],h:1,pop:false};const durs=DURS.includes(v.h)?DURS:[...DURS,v.h].sort((a,b)=>a-b);
  return `<div class="svcf" data-sid="${s?esc(s.id):'new'}">
  <label class="fl">Название работы<input class="inp" data-ff="n" value="${esc(v.n)}" placeholder="Например: Замена ремня ГРМ" maxlength="60"></label>
  <div class="g3"><label class="fl">Работа, ₽<input class="inp" data-ff="l" type="number" min="0" step="50" value="${v.l}"></label>
  <label class="fl">Запчасти от, ₽<input class="inp" data-ff="p0" type="number" min="0" step="100" value="${v.p[0]}"></label>
  <label class="fl">Запчасти до, ₽<input class="inp" data-ff="p1" type="number" min="0" step="100" value="${v.p[1]}"></label></div>
  <label class="fl">Сколько длится<select class="inp" data-ff="h">${durs.map(d=>`<option value="${d}"${d===v.h?' selected':''}>${dur(d)}</option>`).join('')}</select></label>
  <label class="mi"><input type="checkbox" data-ff="pop"${v.pop?' checked':''}><span>Показывать в быстрых кнопках на сайте</span></label>
  <div class="acts"><button class="p" data-svsave="1">Сохранить</button><button data-svcancel="1">Отмена</button>${s?'<button data-svdel="1">Удалить</button>':''}</div></div>`}
function svcRow(s){if(os.edit===s.id)return svcForm(s);
  return `<div class="pr2"><div><b>${esc(s.n)}</b><small>работа ${rub(s.l)}${s.p[1]?' · запчасти '+rng(s.p[0],s.p[1]):''} · ≈ ${dur(s.h)}${s.pop?' · быстрая кнопка':''}</small></div>
  <button class="sbtn" data-edit="${esc(s.id)}">Изменить</button><input class="sw" type="checkbox" data-on="${esc(s.id)}" ${s.on?'checked':''} aria-label="Показывать на сайте: ${esc(s.n)}"></div>`}
function pPr(){return `<div class="ptitle"><h2>Цены</h2><span>Меняются на сайте сразу</span></div>
  <p class="note" data-sx="margin-bottom:14px">Укажите стоимость работы и примерную цену запчастей. Сайт сам учтёт марку и возраст машины клиента.</p>
  <div class="box" data-sx="padding:0;margin-bottom:14px"><div class="pr"><div><b>Диагностика</b><small>кнопка «Не знаю, что сломалось»</small></div><input class="inp" type="number" min="0" step="50" data-diag="1" value="${D.diag}" aria-label="Цена диагностики"><span></span></div></div>
  <div class="box" data-sx="padding:0"><div class="phead"><span>Работа</span><span>На сайте</span></div>${D.svc.map(svcRow).join('')}${os.edit==='new'?svcForm(null):''}${D.svc.length||os.edit==='new'?'':'<p class="empty">Прайс пуст. Добавьте первую работу.</p>'}</div>
  <div data-sx="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px"><button class="ghost" data-newsvc="1">+ Добавить работу</button><button class="ghost" data-reset="1">Вернуть прайс по умолчанию</button></div>`}

// ----- Мой сайт: всё, что видит клиент на главной странице -----
const WSECS=[['home','Главный экран'],['works','Работы'],['master','О мастере'],['reviews','Отзывы'],['faq','Вопросы'],['contacts','Контакты']];
const PG=()=>D.page||{};
const KINDS=['Сварка','Покраска','Рихтовка','Кузовной ремонт','Ходовая','Тормоза','Двигатель','ТО','Автоэлектрика','Диагностика','Шиномонтаж','Развал-схождение'];
const UPL_ACCEPT='image/png,image/jpeg,image/webp';
// сохраняем наполнение целиком: в демо — в браузере, в рабочей версии — на сервере (он сам проверяет каждое поле)
function savePage(fn,msg){const pg=clone(PG());fn(pg);return act('page',{page:pg},()=>{D.page=pg},msg||'Сохранено. На сайте уже видно')}
function imgField(f,label,v,attr){return `<div class="fl">${label}<div class="imgf">${v?`<img src="${esc(v)}" alt="">`:''}<label class="upl">${v?'Заменить':'Загрузить фото'}<input type="file" accept="${UPL_ACCEPT}" data-${attr}="${f}"></label>${v?`<button type="button" class="sbtn" data-${attr}del="${f}">Убрать</button>`:''}</div></div>`}
const stars=n=>'★'.repeat(n)+'☆'.repeat(5-n);
const LS={
  works:{max:12,add:'+ Добавить работу',empty:'Пока нет работ. Добавьте 3–5 примеров: вид работ, одна фраза и фото результата.',
    blank:()=>({kind:'',text:'',photo:'',before:''}),
    row:w=>`${w.photo?`<img class="lth" src="${esc(w.photo)}" alt="">`:'<span class="lth"></span>'}<div><b>${esc(w.kind)}</b><small>${esc(w.text||'')}${w.photo?'':' · нет фото'}${w.before&&w.photo?' · есть «до»':''}</small></div>`,
    form:w=>`<label class="fl">Вид работ<input class="inp" data-lf="kind" list="kinds" value="${esc(w.kind)}" maxlength="40" placeholder="Например: Сварка"></label><datalist id="kinds">${KINDS.map(k=>`<option value="${k}">`).join('')}</datalist>
     <label class="fl">Что сделали — одной фразой, без терминов<input class="inp" data-lf="text" value="${esc(w.text)}" maxlength="140" placeholder="Например: Заварили прогнивший порог, шва не видно"></label>
     <div class="g2">${imgField('photo','Фото результата',w.photo,'limg')}${imgField('before','Фото «до» — необязательно',w.before,'limg')}</div>
     <p class="note" data-sx="font-size:13.5px">Если добавить фото «до», на сайте появится переключатель «До / После» — клиент сам увидит разницу.</p>`,
    check:w=>!w.kind.trim()?'Напишите вид работ, например «Сварка»':''},
  reviews:{max:30,add:'+ Добавить отзыв',empty:'Отзывов пока нет. Перенесите сюда настоящие отзывы клиентов, например из 2ГИС или Яндекс Карт.',
    blank:()=>({name:'',car:'',stars:5,text:''}),
    row:r=>`<div><b>${esc(r.name||'Клиент')} <span class="k">${stars(r.stars||5)}</span></b><small>${esc(r.text)}</small></div>`,
    form:r=>`<div class="g2"><label class="fl">Имя клиента<input class="inp" data-lf="name" value="${esc(r.name)}" maxlength="40"></label><label class="fl">Машина — необязательно<input class="inp" data-lf="car" value="${esc(r.car||'')}" maxlength="60" placeholder="Kia Rio"></label></div>
     <label class="fl">Оценка<select class="inp" data-lf="stars">${[5,4,3,2,1].map(n=>`<option value="${n}"${n===(+r.stars||5)?' selected':''}>${stars(n)}</option>`).join('')}</select></label>
     <label class="fl">Текст отзыва<textarea class="inp" data-lf="text" rows="4" maxlength="800" data-sx="resize:vertical">${esc(r.text)}</textarea></label>`,
    check:r=>!r.text.trim()?'Вставьте текст отзыва':''},
  faq:{max:15,add:'+ Добавить вопрос',empty:'Вопросов пока нет. Добавьте то, что клиенты чаще всего спрашивают по телефону.',
    blank:()=>({q:'',a:''}),
    row:f=>`<div><b>${esc(f.q)}</b><small>${esc(f.a)}</small></div>`,
    form:f=>`<label class="fl">Вопрос<input class="inp" data-lf="q" value="${esc(f.q)}" maxlength="160" placeholder="Например: Можно со своими запчастями?"></label>
     <label class="fl">Ответ<textarea class="inp" data-lf="a" rows="3" maxlength="800" data-sx="resize:vertical">${esc(f.a)}</textarea></label>`,
    check:f=>!f.q.trim()||!f.a.trim()?'Заполните вопрос и ответ':''}};
const lActs=ex=>`<div class="acts"><button class="p" data-lsave="1">Сохранить</button><button data-lcancel="1">Отмена</button>${ex?'<button data-ldel="1">Удалить</button>':''}</div>`;
function listBox(k){const L=LS[k],arr=PG()[k]||[];const ed=os.le&&os.le.k===k?os.le.i:null;
  return `<div class="box lst">${arr.map((it,i)=>ed===i?`<div class="lform">${L.form(os.dr)}${lActs(true)}</div>`
    :`<div class="lrow">${L.row(it)}<span class="lbtns">${i?`<button class="sbtn" data-lmv="${k}:${i}:-1" aria-label="Выше">↑</button>`:''}${i<arr.length-1?`<button class="sbtn" data-lmv="${k}:${i}:1" aria-label="Ниже">↓</button>`:''}<button class="sbtn" data-led="${k}:${i}">Изменить</button></span></div>`).join('')}
  ${ed==='new'?`<div class="lform">${L.form(os.dr)}${lActs(false)}</div>`:''}
  ${!arr.length&&ed!=='new'?`<p class="empty">${L.empty}</p>`:''}</div>
  ${arr.length<L.max&&ed===null?`<button class="ghost" data-lnew="${k}" data-sx="justify-self:start">${L.add}</button>`:''}`}
function grabDraft(){if(!os.dr)return;$$('#oc [data-lf]').forEach(e=>{os.dr[e.dataset.lf]=e.dataset.lf==='stars'?+e.value||5:e.value})}
function wHome(){const p=PG(),photos=D.photos||[];
  return `<div class="sect">Логотип</div>
   <div class="logoprev">${D.logo?`<img src="${esc(D.logo)}" alt="Логотип">`:'<span class="note" data-sx="font-size:14px">Без логотипа на сайте показывается первая буква названия.</span>'}
   <label class="upl">${D.logo?'Заменить':'Загрузить логотип'}<input type="file" accept="${UPL_ACCEPT}" data-up="logo"></label>${D.logo?'<button class="sbtn" data-logodel="1">Убрать</button>':''}</div>
   <div class="sect">Фото на первом экране</div>
   <p class="note" data-sx="font-size:14px">Листаются на первом экране сайта. Бокс, подъёмник, вы за работой — можно взять фото из своей карточки в 2ГИС. До 8 фото, первое показывается сразу.</p>
   ${photos.length?`<div class="phs">${photos.map((p,i)=>`<div class="ph"><img src="${esc(p)}" alt=""><div><span>${i?`<button data-phmv="${i}" data-dir="-1" aria-label="Левее">←</button>`:''}${i<photos.length-1?`<button data-phmv="${i}" data-dir="1" aria-label="Правее">→</button>`:''}</span><button data-phdel="${i}" aria-label="Удалить фото">×</button></div></div>`).join('')}</div>`:'<p class="note" data-sx="font-size:14px">Пока фото нет, на сайте нарисованная машина.</p>'}
   ${photos.length<8?`<label class="upl">+ Добавить фото<input type="file" accept="${UPL_ACCEPT}" multiple data-up="photo"></label>`:''}
   <div class="sect">Под названием</div>
   <label class="fl">Одна фраза о вашем сервисе<input class="inp" data-pg="tagline" value="${esc(p.tagline||'')}" maxlength="140" placeholder="Например: Ремонт без сюрпризов в чеке: сначала цена, потом работа"></label>
   <label class="fl">Сколько машин берёте в работу одновременно<select class="inp" data-pg="posts"><option value="0">Не показывать</option>${[1,2,3,4,5,6].map(n=>`<option value="${n}"${+p.posts===n?' selected':''}>${n}</option>`).join('')}</select></label>`}
function wWorks(){return `<p class="note" data-sx="font-size:14.5px">Покажите, что умеете. Подписывайте понятно человеку, который не разбирается в машинах: вид работ и что получилось.</p>${listBox('works')}`}
function wReviews(){const p=PG();return `<p class="note" data-sx="font-size:14.5px">Переносите только настоящие отзывы ваших клиентов — например, из 2ГИС или Яндекс Карт. Придуманные отзывы запрещены законом о рекламе.</p>
  <label class="fl">Ваша оценка в 2ГИС или Яндекс Картах — необязательно<input class="inp" data-pg="rating" value="${esc(p.rating||'')}" maxlength="3" inputmode="decimal" placeholder="4,9" data-sx="max-width:140px"></label>${listBox('reviews')}`}
function wFaq(){return listBox('faq')}
function wMaster(){const m=PG().master;
  if(!m&&!os.md)return `<div class="box"><b>Блок «О мастере» не показывается</b><p class="note" data-sx="font-size:14.5px;margin:6px 0 14px">Расскажите о себе: сколько лет чините машины, чем занимаетесь, почему вам можно доверять. К человеку, которого видели, ехать спокойнее.</p><button class="main b" data-mon="1">Заполнить</button></div>`;
  if(!os.md)os.md=clone(m);const d=os.md,f=d.facts||[];
  return `<div class="box lform">
   ${imgField('photo','Ваше фото — необязательно',d.photo,'mimg')}
   <div class="g2"><label class="fl">Имя<input class="inp" data-mf="name" value="${esc(d.name||'')}" maxlength="60" placeholder="Алексей Кузнецов"></label>
   <label class="fl">Кто вы<input class="inp" data-mf="role" value="${esc(d.role||'')}" maxlength="80" placeholder="Мастер и владелец сервиса"></label></div>
   <label class="fl">О себе<textarea class="inp" data-mf="text" rows="5" maxlength="800" data-sx="resize:vertical" placeholder="Сколько лет чините машины, где учились, как работаете с клиентами">${esc(d.text||'')}</textarea></label>
   <div class="fl">Цифры о вас — до трёх, необязательно<div class="facts">${[0,1,2].map(i=>{const x=f[i]||{};return `<input class="inp" data-mfn="${i}" value="${x.t?esc(String(x.n)+(x.suf||'')):''}" maxlength="8" placeholder="${['14','3200+','6'][i]}" inputmode="numeric"><input class="inp" data-mft="${i}" value="${esc(x.t||'')}" maxlength="40" placeholder="${['лет чиню машины','машин отремонтировал','месяцев гарантии'][i]}">`}).join('')}</div></div>
   <label class="fl">Чем занимаетесь — через запятую<input class="inp" data-mf="tags" value="${esc((d.tags||[]).join(', '))}" maxlength="300" placeholder="Ходовая, Автоэлектрика, ТО"></label>
   <div class="acts"><button class="p" data-msave="1">Сохранить</button>${m?'<button data-moff="1">Убрать блок с сайта</button>':'<button data-mcancel2="1">Отмена</button>'}</div></div>`}
function grabMaster(){const d=os.md;if(!d)return;const v=s=>{const e=$('#oc '+s);return e?e.value:''};
  d.name=v('[data-mf=name]').trim();d.role=v('[data-mf=role]').trim();d.text=v('[data-mf=text]').trim();
  d.tags=v('[data-mf=tags]').split(/[,;\n]/).map(x=>x.trim()).filter(Boolean).slice(0,8);
  d.facts=[0,1,2].map(i=>{const raw=v('[data-mfn="'+i+'"]').trim(),t=v('[data-mft="'+i+'"]').trim();return {n:+raw.replace(/\D/g,'')||0,suf:/\+$/.test(raw)?'+':'',t}}).filter(x=>x.t)}
function wContacts(){const u=clientUrl();return `<label class="fl">Название сервиса<input class="inp" data-i="name" value="${esc(D.info.name)}" maxlength="80"></label>
   <label class="fl">Город<input class="inp" data-i="city" value="${esc(D.info.city)}" maxlength="40"></label>
   <label class="fl">Адрес (улица, дом, бокс)<input class="inp" data-i="addr" value="${esc(D.info.addr)}" maxlength="120"></label>
   <label class="fl">Ссылка на ваш сервис в 2ГИС (необязательно)<input class="inp" data-i="map" value="${esc(D.info.map||'')}" placeholder="https://2gis.ru/… — из кнопки «Поделиться» в 2ГИС" maxlength="300"></label>
   <p class="note" data-sx="font-size:14px">По адресу на сайте клиент одним нажатием откроет 2ГИС${okMap(D.info.map)?', сразу на карточке вашего сервиса':''}. <a href="${esc(mapUrl())}" target="_blank" rel="noopener" data-sx="color:var(--acc-txt)">Проверить →</a></p>
   <label class="fl">Телефон для клиентов<input class="inp" data-i="phone" type="tel" value="${esc(D.info.phone)}" maxlength="30"></label>
   <div class="box"><b>Ссылка на сайт для клиентов</b><p class="note" data-sx="margin:4px 0 10px;font-size:14px">Поставьте её в профиль на Яндекс Картах и 2ГИС, в мессенджеры и на табличку у бокса.</p>
    <div class="linkrow"><code>${esc(u)}</code><button class="ghost" data-copy="1">Копировать</button></div></div>`}
function pWeb(){const s=os.wsec;const anchor={home:'',works:'#works',master:'#master',reviews:'#reviews',faq:'#faq',contacts:'#contacts'}[s]||'';
  return `<div class="ptitle"><h2>Мой сайт</h2><a class="sbtn" href="./${anchor}" target="_blank" rel="noopener">Открыть сайт ↗</a></div>
  <div class="wsecs" role="tablist">${WSECS.map(([k,t])=>`<button class="chip" role="tab" data-wsec="${k}" aria-pressed="${s===k}" aria-selected="${s===k}">${t}</button>`).join('')}</div>
  <div class="form">${({home:wHome,works:wWorks,master:wMaster,reviews:wReviews,faq:wFaq,contacts:wContacts})[s]()}</div>`}
// ----- Настройки: уведомления, приложение, безопасность -----
function N(){if(SERVER)return D.notify||{push:0,tg:{},max:{},sms:{},email:{},maxm:true,remind:true};const n=D.ntf;
  return {push:0,tg:{on:n.tg,user:'privod_zapis_bot',owner:n.tg,link:''},max:{on:n.max,user:'privod_bot',owner:n.max,link:''},
    sms:{on:n.sms,provider:'smsru',client:n.sms,owner:n.smsOwner,sender:'',login:''},email:{to:n.email||''},maxm:n.maxm!==false,remind:n.remind}}
const b64u8=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');s+='='.repeat((4-s.length%4)%4);const r=atob(s);return Uint8Array.from(r,c=>c.charCodeAt(0))};
async function checkPush(){let v='na';try{if('serviceWorker' in navigator&&'PushManager' in window){const reg=await navigator.serviceWorker.getRegistration();const s=reg&&await reg.pushManager.getSubscription();v=s?'on':'off'}}catch(e){}
  if(os.push!==v){os.push=v;if(os.tab==='set'&&authed())renderOwner()}}
async function pushOn(){if(DEMO){toast('В рабочей версии уведомление о заявке придёт на телефон мастера, как сообщение');return}
  if(!('serviceWorker' in navigator)||!('PushManager' in window)){toast(isIOS()?'На iPhone сначала установите кабинет на экран «Домой» и откройте его с иконки':'Этот браузер не поддерживает уведомления. Откройте кабинет в Chrome');return}
  try{const p=await Notification.requestPermission();if(p!=='granted'){toast('Уведомления запрещены. Разрешите их в настройках браузера для этого сайта');return}
    const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u8(N().vapid||'')});
    os.push='on';await act('push_sub',{endpoint:sub.endpoint})}catch(e){toast('Не получилось включить: '+(e.message||e))}}
async function pushOff(){try{const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription();if(sub){await act('push_unsub',{endpoint:sub.endpoint});await sub.unsubscribe()}}catch(e){}os.push='off';renderOwner()}
function nbox(icon,title,status,on,body){return `<div class="box nbox"><div class="top"><span class="ni">${icon}</span><div><b>${title}</b><small>${status}</small></div>${on?'<span class="tag g st">Работает</span>':''}</div>${body}</div>`}
function pushBox(){const n=N();const st=os.push;
  const body=st==='on'?`<div class="row"><button class="ghost" data-pushtest="1">Проверить</button><button class="sbtn" data-pushoff="1">Выключить на этом устройстве</button></div>`
    :`<button class="main b" data-pushon="1">Включить на этом телефоне</button>${isIOS()&&!isStandalone()?'<p class="note" data-sx="font-size:14px">На iPhone: сначала установите кабинет на экран «Домой» (ниже), откройте его с иконки и нажмите эту кнопку там.</p>':''}`;
  return nbox(IC.bell,'Уведомления приложения',(st==='on'?'Включены на этом устройстве':'Пришлёт уведомление, как сообщение')+(SERVER&&n.push?' · устройств: '+n.push:''),st==='on',body)}
function botBox(k){const n=N()[k]||{};const name=k==='tg'?'Telegram':'MAX';
  let body;
  if(!n.on)body=`<ol>${k==='tg'?'<li>Откройте в Telegram <b>@BotFather</b> и отправьте <b>/newbot</b>.</li><li>Придумайте имя и адрес бота (адрес должен заканчиваться на «bot»).</li><li>BotFather пришлёт токен — длинную строку с двоеточием. Скопируйте и вставьте сюда.</li>'
    :'<li>Зайдите на <b>business.max.ru</b> → «Чат-боты» → создайте бота (нужна проверка ИП или организации).</li><li>В разделе «Интеграция» получите токен.</li><li>Скопируйте токен и вставьте сюда.</li>'}</ol>
    <div class="row"><input class="inp" id="tok_${k}" placeholder="Токен бота" autocomplete="off" spellcheck="false"><button class="ghost" data-bot="${k}">Подключить</button></div>`;
  else if(!n.owner)body=`<p class="note" data-sx="font-size:14.5px">Бот @${esc(n.user)} подключён. Остался один шаг: откройте его и нажмите «Старт» — так бот узнает, куда присылать заявки.</p>
    <div class="row">${n.link?`<a class="main b" href="${esc(n.link)}" target="_blank" rel="noopener" data-sx="flex:1 1 220px">Получать заявки в ${name}</a>`:''}<button class="ghost" data-refresh="1">Я нажал «Старт»</button></div><button class="sbtn" data-botoff="${k}" data-sx="justify-self:start">Отключить бота</button>`;
  else body=`<p class="note" data-sx="font-size:14.5px">Заявки приходят вам в ${name} с кнопками «Подтвердить», «Другое время», «Отклонить». Клиенты могут выбрать ${name}, чтобы получать ответы.</p>
    <div class="row"><button class="ghost" data-bottest="${k}">Проверить</button><button class="sbtn" data-botunlink="${k}">Не присылать мне заявки</button><button class="sbtn" data-botoff="${k}">Отключить бота</button></div>`;
  return nbox(CHI[k],name,n.on?'Бот @'+esc(n.user||'')+(n.owner?' · заявки приходят вам':' · нужно нажать «Старт»'):k==='tg'?'Бесплатно. Заявки с кнопками, ответы клиентам':'Бесплатно. Нужна проверка ИП в MAX',n.on&&n.owner,body)}
function smsBox(){const s=N().sms||{};
  const body=`<p class="note" data-sx="font-size:14px">Зарегистрируйтесь на <b>sms.ru</b> или <b>smsc.ru</b> и пополните баланс (одно SMS ≈ 3–6 ₽). Ключ: SMS.ru → «Программистам» → api_id; SMSC → «Настройки» → пароль API.</p>
   <div class="g2"><label class="fl">Сервис<select class="inp" id="smsProv"><option value="smsru"${s.provider!=='smsc'?' selected':''}>SMS.ru</option><option value="smsc"${s.provider==='smsc'?' selected':''}>SMSC.ru</option></select></label>
   <label class="fl">Логин (только для SMSC)<input class="inp" id="smsLogin" value="${esc(s.login||'')}" autocomplete="off"></label></div>
   <label class="fl">Ключ API<input class="inp" id="smsKey" type="password" autocomplete="off" placeholder="${s.on?'сохранён — оставьте пустым, чтобы не менять':'вставьте ключ'}"></label>
   <label class="fl">Имя отправителя (необязательно, нужно согласовать в сервисе)<input class="inp" id="smsSender" value="${esc(s.sender||'')}" maxlength="11"></label>
   <label class="mi"><input type="checkbox" id="smsClient"${s.client||!s.on?' checked':''}><span>Отправлять клиентам ответ и напоминание (если клиент выбрал SMS или не открыл бота)</span></label>
   <label class="mi"><input type="checkbox" id="smsOwner"${s.owner?' checked':''}><span>Присылать мне SMS о каждой новой заявке</span></label>
   <div class="row"><button class="ghost" data-smssave="1">Сохранить</button>${s.on?'<button class="ghost" data-smstest="1">Отправить проверку себе</button><button class="sbtn" data-smsoff="1">Отключить SMS</button>':''}</div>`;
  return nbox(CHI.sms,'SMS',s.on?(s.client?'Клиентам — да':'Клиентам — нет')+' · мне — '+(s.owner?'да':'нет'):'Платно, через SMS.ru или SMSC',s.on,body)}
function mailBox(){const e=N().email||{};
  return nbox(IC.mail,'Почта',e.to?'Заявки приходят на '+esc(e.to):'Копия каждой заявки на почту',!!e.to,
   `<div class="row"><input class="inp" id="mailTo" type="email" value="${esc(e.to||'')}" placeholder="mail@example.ru" autocomplete="email"><button class="ghost" data-mailsave="1">Сохранить</button>${e.to?'<button class="sbtn" data-mailtest="1">Проверить</button>':''}</div>
   <p class="note" data-sx="font-size:13.5px">Письма с сайта иногда попадают в «Спам» — проверьте эту папку и отметьте «Не спам».</p>`)}
function pSet(){const n=N();if(os.push===null)checkPush();
  return `<div class="ptitle"><h2>Настройки</h2></div><div class="form">
  <div class="sect">Уведомления о новых заявках</div>
  <p class="note" data-sx="font-size:14.5px;margin-top:-4px">Включите хотя бы один способ. Можно несколько сразу.</p>
  ${pushBox()}${botBox('tg')}${botBox('max')}${smsBox()}${mailBox()}
  <div class="sect">Ответы клиентам</div>
  <div class="box nbox"><p class="note" data-sx="font-size:14.5px">Клиент сам выбирает, куда прислать ответ. Когда вы нажимаете «Подтвердить», сайт отправит ему сообщение в Telegram или MAX, а если не получилось — SMS. Если бот MAX не подключён или клиент выбрал звонок, в заявке будет кнопка «Написать в MAX» с готовым текстом и «Позвонить».</p>
   <label class="tgl"><span>MAX без бота<small>Если бот MAX не подключён, всё равно предлагать клиентам MAX. Пишете вы сами — по кнопке с готовым текстом</small></span><input class="sw" type="checkbox" data-flag="maxm"${n.maxm?' checked':''}></label>
   <label class="tgl"><span>Напоминание накануне<small>Днём перед визитом клиенту придёт напоминание (Telegram, MAX или SMS)</small></span><input class="sw" type="checkbox" data-flag="remind"${n.remind?' checked':''}></label></div>
  <div class="sect">Приложение на телефоне</div>${installBox()}
  ${SERVER?`<div class="sect">Часовой пояс</div><select class="inp" data-tz="1">${Object.entries(D.timezones||{}).map(([k,v])=>`<option value="${esc(k)}"${k===D.tz?' selected':''}>${esc(v)}</option>`).join('')}</select>`:''}
  <div class="sect">Персональные данные клиентов</div>${legalBox()}
  ${SERVER?`<div class="sect">Защита и обслуживание</div>${secBox()}${siteBox()}${cronBox()}<div class="sect">Резервные копии</div>${backupBox()}`:''}
  <div class="sect">Безопасность</div>
  ${SERVER?`<div class="box nbox"><b>Сменить пароль</b><div class="g2"><input class="inp" id="pOld" type="password" placeholder="Текущий пароль" autocomplete="current-password"><input class="inp" id="pNew" type="password" placeholder="Новый: от 8 символов, буквы и цифры" autocomplete="new-password"></div><button class="ghost" data-pass="1" data-sx="justify-self:start">Сменить пароль</button></div>`:''}
  <div data-sx="display:flex;flex-wrap:wrap;gap:8px"><button class="ghost" data-out="1">Выйти</button>${SERVER?'<button class="ghost" data-outall="1">Выйти на всех устройствах</button>':''}${DEMO&&D.samples?'<button class="ghost" data-nosamples="1">Убрать примеры</button>':''}${DEMO?'<button class="ghost" data-wipe="1">Сбросить демо</button>':''}</div>
  </div>`}

// ----- настройки: защита, копии, персональные данные -----
const dts=t=>t?new Date(t*1000).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
function secBox(){const s=D.security||{};const it=s.items||[];const bad=it.filter(i=>i.l==='bad').length,warn=it.filter(i=>i.l==='warn').length;
  const sum=bad?'Есть проблемы: '+bad:warn?'Есть советы: '+warn:'Всё в порядке';
  return `<div class="box nbox"><div class="top"><div><b>Проверка защиты</b><small>${s.ts?'Проверено '+dts(s.ts):'Ещё не проверялось'}</small></div><span class="tag st ${bad?'x':warn?'y':'g'}">${sum}</span></div>
   <ul class="chk">${it.map(i=>`<li class="k-${i.l}"><i aria-hidden="true">${i.l==='ok'?'✓':i.l==='warn'?'!':'✕'}</i><span>${esc(i.t)}</span></li>`).join('')}</ul>
   <div class="row"><button class="ghost" data-selfcheck="1">Проверить сейчас</button></div></div>`}
function siteBox(){const diff=D.here&&D.site!==D.here;
  return `<div class="box nbox"><b>Адрес сайта</b><p class="note" data-sx="font-size:14.5px">${esc(D.site||'')}<br>По этому адресу сайт отправляет ссылки клиентам, ботам и в напоминаниях.</p>
   ${diff?`<p class="note warnline">Сейчас кабинет открыт по адресу <b>${esc(D.here)}</b>. Если это новый адрес сайта (например, подключили свой домен) — сохраните его.</p><div class="row"><button class="ghost" data-siteurl="1">Сохранить ${esc(D.here)}</button></div>`:''}</div>`}
function cronBox(){const cmd='curl -s "'+(D.cron||'')+'" > /dev/null';
  return `<div class="box nbox"><b>Задание по расписанию (cron)</b><p class="note" data-sx="font-size:14.5px">Нужно, чтобы напоминания, резервные копии и удаление старых данных шли вовремя, даже когда на сайт никто не заходит. В панели хостинга откройте «Cron» и добавьте задание «каждые 10 минут» с этой командой:</p>
   <input class="inp mono" readonly value="${esc(cmd)}" aria-label="Команда для cron"><div class="row"><button class="ghost" data-copytxt="${esc(cmd)}">Скопировать команду</button></div>
   <p class="note" data-sx="font-size:13.5px">Ссылка секретная — не публикуйте её.</p></div>`}
function backupBox(){
  return `<div class="box nbox"><b>Резервные копии</b><p class="note" data-sx="font-size:14.5px">Сайт каждый день сам сохраняет копию всех записей, цен, настроек и фото и хранит последние 7. ${D.backup_last?'Последняя копия: '+dts(D.backup_last)+'.':'Копий ещё не было.'}<br>Раз в месяц скачайте копию себе на компьютер или в облако — на случай, если что-то случится с хостингом.</p>
   <div class="row"><button class="ghost" data-bkdl="1">Скачать полную копию</button><label class="ghost upl2">Восстановить из копии<input type="file" accept=".zip,application/zip" data-restore="1" hidden></label></div>
   <p class="note" data-sx="font-size:13.5px">При восстановлении текущие данные заменятся данными из копии. Перед этим сайт сам сохранит копию текущего состояния.</p></div>`}
function legalBox(){const l=Object.assign({op:'',inn:'',ogrn:'',addr:'',email:'',keep:12,date:''},D.legal_cfg||{});
  const P=SERVER?'legal.php?d=privacy':'privacy.html',C=SERVER?'legal.php?d=consent':'consent.html';
  return `<div class="box nbox"><b>Политика конфиденциальности</b><p class="note" data-sx="font-size:14.5px">По закону 152-ФЗ на сайте должна быть политика обработки персональных данных, а клиент должен дать согласие. Тексты уже готовы — впишите ваши данные, они подставятся сами.</p>
   <label class="fl">ФИО или название (оператор данных)<input class="inp" id="lgOp" maxlength="160" value="${esc(l.op)}" placeholder="ИП Иванов Иван Иванович"></label>
   <div class="g2"><label class="fl">ИНН<input class="inp" id="lgInn" inputmode="numeric" maxlength="12" value="${esc(l.inn)}" placeholder="12 цифр"></label><label class="fl">ОГРНИП / ОГРН<input class="inp" id="lgOgrn" inputmode="numeric" maxlength="15" value="${esc(l.ogrn)}" placeholder="15 цифр"></label></div>
   <label class="fl">Адрес регистрации<input class="inp" id="lgAddr" maxlength="200" value="${esc(l.addr)}" placeholder="г. Город, ул. Улица, д. 1"></label>
   <label class="fl">Почта для обращений клиентов<input class="inp" id="lgEmail" type="email" maxlength="120" value="${esc(l.email)}" placeholder="mail@example.ru"></label>
   <label class="fl">Сколько хранить данные клиентов после визита<select class="inp" id="lgKeep">${[6,12,24,36].map(m=>`<option value="${m}"${+l.keep===m?' selected':''}>${m} мес.</option>`).join('')}</select></label>
   <p class="note" data-sx="font-size:13.5px">После этого срока имя, телефон и описание в старых записях стираются автоматически. ${l.date?'Редакция политики от '+esc(l.date.split('-').reverse().join('.'))+'.':''}</p>
   <div class="row"><button class="main" data-legal="1">Сохранить</button><a class="ghost" href="${P}" target="_blank" rel="noopener">Открыть политику</a><a class="ghost" href="${C}" target="_blank" rel="noopener">Открыть согласие</a></div></div>
  <div class="box nbox"><b>Удалить данные клиента</b><p class="note" data-sx="font-size:14.5px">Если клиент просит удалить его данные — введите его телефон. Будущие записи отменятся, а имя и телефон сотрутся из всех записей.</p>
   <div class="g2"><input class="inp" id="fgPhone" type="tel" inputmode="tel" placeholder="+7 900 123-45-67"><button class="ghost" data-forget="1">Удалить данные</button></div></div>`}
async function backupDl(){if(busy)return;if(DEMO){toast('В демо данные хранятся в браузере — копию делает только настоящий сайт');return}
  busy=true;toast('Готовим копию…');
  try{const r=await fetch('api.php?a=backup_download',{method:'POST',credentials:'same-origin',headers:{'X-CSRF':D.csrf||''}});
    if(!r.ok){if(r.status===401){loggedOut('Войдите снова');return}let m='Не удалось сделать копию';try{m=(await r.json()).error||m}catch(e){}toast(m);return}
    const b=await r.blob();const n=((r.headers.get('Content-Disposition')||'').match(/filename="?([^";]+)/)||[])[1]||'kopiya.zip';
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
    D.backup_last=Math.floor(Date.now()/1000);renderOwner();toast('Копия скачана: '+n)}
  catch(e){toast('Нет связи с интернетом. Попробуйте ещё раз.')}finally{busy=false}}
async function restoreFrom(f){if(DEMO){toast('В демо восстановление недоступно');return}
  if(!/\.zip$/i.test(f.name)){toast('Нужен файл копии .zip');return}
  if(!confirm('Заменить все текущие данные данными из копии «'+f.name+'»?\nСайт сначала сохранит копию текущего состояния.'))return;
  const fd=new FormData();fd.append('file',f);busy=true;toast('Восстанавливаем…');
  try{const j=await api('restore',fd,true);D=j.state;renderOwner();toast(j.msg||'Данные восстановлены')}
  catch(e){if(e.code===401)loggedOut('Войдите снова');else toast(e.message)}finally{busy=false}}

function renderOwner(){paintInfo();document.title='Кабинет · '+(D.info.name||'Автосервис');
  if(!authed()){$('#login').hidden=false;$('#app').hidden=true;renderLogin();return}
  $('#login').hidden=true;$('#app').hidden=false;
  $('#side').innerHTML=`<div class="brand"><span class="lt">${esc(letter())}</span><div><b>${esc(D.info.name)}</b><small>кабинет мастера</small></div></div>`+navHtml(false)+`<a class="tab site" href="./" target="_blank" rel="noopener">${IC.site}<span>Сайт для клиентов</span></a>`;
  $('#bnav').innerHTML=navHtml(true);
  $('#oc').innerHTML=({req:pReq,sch:pSch,pr:pPr,web:pWeb,set:pSet})[os.tab]()}

// уменьшаем картинку в браузере (для демо, где всё хранится в браузере)
function shrink(file,max,type){return new Promise((ok,no)=>{const u=URL.createObjectURL(file);const im=new Image();
  im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL(type,.8))};
  im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('Не удалось прочитать картинку'))};im.src=u})}
async function upload(kind,files){
  for(const f of files){
    if(DEMO){try{const url=await shrink(f,kind==='logo'?320:900,kind==='logo'?'image/png':'image/jpeg');
        if(kind==='logo')D.logo=url;else{if(D.photos.length>=8){toast('Можно до 8 фото');break}D.photos.push(url)}save()}catch(e){toast(e.message)}continue}
    if(f.size>12*1024*1024){toast('Файл больше 12 МБ: '+f.name);continue}
    const fd=new FormData();fd.append('kind',kind);fd.append('file',f);toast('Загружаем…');
    try{const j=await api('upload',fd,true);D=j.state}catch(e){if(e.code===401){loggedOut('Войдите снова');return}toast(e.message);break}}
  renderOwner();toast(kind==='logo'?'Логотип на сайте':'Фото на сайте')}

// фото для «Моего сайта» (работы, мастер): сначала загружаем, сохраняется вместе с формой
async function uploadImg(f){if(!/^image\//.test(f.type))throw new Error('Нужна картинка JPG, PNG или WEBP');
  if(DEMO)return shrink(f,1000,'image/jpeg');
  if(f.size>12*1024*1024)throw new Error('Файл больше 12 МБ');
  const fd=new FormData();fd.append('kind','img');fd.append('file',f);const j=await api('upload',fd,true);return j.url}

let pollT=null;
async function poll(){if(!SERVER||!authed()||document.hidden||busy)return;
  const a=document.activeElement;if(os.add!==null||os.edit!==null||os.bkm||os.le||os.md||(a&&a.matches('input,textarea,select')))return;
  try{const before=newCount();const j=await api('state');D=j.state;renderOwner();if(newCount()>before)toast('Новая заявка!')}catch(e){if(e.code===401)loggedOut()}}

function initOwner(){
  const L=$('#login');
  if(SERVER&&BOOT.setup===false)os.lstep='setup';
  L.addEventListener('click',e=>{const c=e.target.closest('[data-acc]');if(c){$$('#sAccs [data-acc]').forEach(x=>x.setAttribute('aria-pressed',x===c));document.documentElement.style.setProperty('--acc',c.dataset.acc);return}
    const b=e.target.closest('[data-l]');if(b)loginAct(b.dataset.l)});
  L.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();const b=L.querySelector('.main[data-l]');if(b)b.click()}});

  const app=$('#app');
  app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const ds=b.dataset;
    if(ds.tab){os.tab=ds.tab;os.add=null;os.edit=null;os.le=null;os.dr=null;os.md=null;renderOwner();window.scrollTo(0,0);return}
    if(ds.f){os.filter=ds.f;renderOwner();return}
    if(ds.hide){D.hideInstall=true;if(DEMO)save();renderOwner();toast('Установить приложение можно позже во вкладке «Настройки»');return}
    if(ds.install){if(!installEvt)return;installEvt.prompt();installEvt.userChoice.finally(()=>{installEvt=null;renderOwner()});return}
    if(ds.a){const id=b.closest('[data-id]').dataset.id;const r=(D.reqs||[]).find(x=>String(x.id)===id);if(!r)return;const s=ds.a;
      if(s==='cancel'&&r.status!=='new'&&!confirm('Отменить запись? Клиент получит сообщение, время освободится.'))return;
      if(s!=='ok')os.bk=null;act('set_status',{id:r.id,status:s},()=>{r.status=s;r.notified=demoNotified(r,s);return statusMsg(r.notified,s)});return}
    if(ds.goedit){const r=(D.reqs||[]).find(x=>String(x.id)===ds.goedit);if(!r)return;os.tab='sch';os.day=r.dk;os.bk=r.id;os.bkm=null;os.add=null;renderOwner();const p=$('.sr.bkp');if(p)p.scrollIntoView({block:'center'});return}
    if(ds.bk!==undefined){os.bk=String(os.bk)===ds.bk?null:ds.bk;os.bkm=null;os.add=null;renderOwner();return}
    if(ds.bkm!==undefined){os.bkm=ds.bkm||null;os.mvDay=null;renderOwner();return}
    if(ds.bksave||ds.bkmove){const id=b.closest('[data-id]').dataset.id;const r=(D.reqs||[]).find(x=>String(x.id)===id);if(!r)return;
      if(ds.bksave){const p={id:r.id,car:$('#eCar').value.trim(),what:$('#eWhat').value.trim(),name:$('#eName').value.trim(),phone:$('#ePhone').value.trim(),len:+$('#eLen').value||1};
        if(!p.car){$('#eCar').focus();toast('Напишите машину');return}
        os.bkm=null;act('edit_booking',p,()=>{if(!fitsEx(r.dk,r.h,p.len,r.id))fail('Не хватает свободного времени');Object.assign(r,{car:p.car,what:p.what,name:p.name,phone:p.phone,len:p.len})},'Запись изменена');return}
      const k=$('#mvDay').value,h=+$('#mvH').value;if(!k||isNaN(h))return;
      os.bkm=null;os.day=k;act('move_booking',{id:r.id,dk:k,h},()=>{if(!fitsEx(k,h,r.len||1,r.id))fail('Это время уже занято');r.dk=k;r.h=h;if(r.kind!=='manual'){r.status='ok';r.notified=demoNotified(r,'ok')}
        return 'Запись перенесена на '+whenTxt(k,h)+(r.kind!=='manual'&&r.notified?'. '+statusMsg(r.notified,'ok').replace(/^Подтверждено\. ?/,''):'')});return}
    // расписание
    if(ds.set){os.set=ds.set==='1';renderOwner();return}
    if(ds.wd){const i=+ds.wd;const w=D.work;const days=w.days.includes(i)?w.days.filter(x=>x!==i):[...w.days,i];
      act('work',{...w,days},()=>{if(!days.length)fail('Отметьте хотя бы один рабочий день');w.days=days},'Сохранено. На сайте уже новое расписание');return}
    if(ds.day){os.day=ds.day;os.add=null;os.bk=null;os.bkm=null;renderOwner();return}
    if(ds.off){const k=os.day;const wasOff=D.dayoff.includes(k);const has=(D.reqs||[]).some(r=>r.dk===k&&r.status!=='cancel'&&r.status!=='mv');
      act('dayoff',{dk:k},()=>{if(wasOff)D.dayoff=D.dayoff.filter(x=>x!==k);else D.dayoff.push(k)}).then(ok=>{if(ok&&!wasOff)toast(has?'Выходной. В этот день есть записи — предупредите клиентов':'Выходной. Клиенты не смогут записаться на этот день')});return}
    if(ds.close){const h=+ds.close;act('block',{dk:os.day,h},()=>{(D.blocked[os.day]=D.blocked[os.day]||[]).push(h)},'Время закрыто для записи');return}
    if(ds.open){const h=+ds.open;act('block',{dk:os.day,h},()=>{D.blocked[os.day]=(D.blocked[os.day]||[]).filter(x=>x!==h)},'Время снова доступно клиентам');return}
    if(ds.add){os.add=+ds.add;os.bk=null;renderOwner();const f=$('#mWhat');if(f)f.focus();return}
    if(ds.mcancel){os.add=null;renderOwner();return}
    if(ds.madd){const h=+ds.madd;const what=$('#mWhat').value.trim();if(!what){$('#mWhat').focus();toast('Напишите машину и работу');return}
      const p={dk:os.day,h,len:+$('#mLen').value||1,car:what,what:'',name:$('#mName').value.trim(),phone:$('#mPhone').value.trim()};os.add=null;
      act('manual_add',p,()=>{D.reqs.unshift({id:'m'+Date.now(),kind:'manual',...p,price:'',status:'ok',channel:'call',notified:'',ts:Date.now()})},'Записано. На сайте это время уже занято');return}
    // цены
    if(ds.edit){os.edit=ds.edit;renderOwner();return}
    if(ds.newsvc){os.edit='new';renderOwner();const f=document.querySelector('.svcf [data-ff=n]');if(f){f.focus();f.scrollIntoView({block:'center'})}return}
    if(ds.svcancel){os.edit=null;renderOwner();return}
    if(ds.svsave){const f=b.closest('.svcf');const g=n=>f.querySelector(`[data-ff=${n}]`);
      const n=g('n').value.trim();if(!n){g('n').focus();toast('Напишите название работы');return}
      let p0=num(g('p0').value),p1=num(g('p1').value);if(p1<p0)[p0,p1]=[p1,p0];
      const v={n,l:num(g('l').value),p:[p0,p1],h:+g('h').value||1,pop:g('pop').checked};const sid=f.dataset.sid;os.edit=null;
      act('svc_save',{id:sid==='new'?'':sid,n:v.n,l:v.l,p0,p1,h:v.h,pop:v.pop},()=>{if(sid==='new')D.svc.push({id:'c'+Date.now(),on:true,...v});else Object.assign(D.svc.find(s=>s.id===sid)||{},v)},'Сохранено. На сайте уже новая цена');return}
    if(ds.svdel){const f=b.closest('.svcf');const s=D.svc.find(x=>x.id===f.dataset.sid);if(!s)return;
      if(!confirm('Удалить «'+s.n+'» из прайса?'))return;os.edit=null;act('svc_delete',{id:s.id},()=>{D.svc=D.svc.filter(x=>x!==s)},'Работа удалена');return}
    if(ds.reset){if(!confirm('Вернуть стандартный прайс? Ваши цены и добавленные работы пропадут.'))return;os.edit=null;
      act('svc_reset',{},()=>{D.svc=DEF_SVC()},'Прайс вернулся к исходному');return}
    // мой сайт
    if(ds.wsec){os.wsec=ds.wsec;os.le=null;os.dr=null;os.md=null;renderOwner();return}
    if(ds.lnew){os.le={k:ds.lnew,i:'new'};os.dr=LS[ds.lnew].blank();os.md=null;renderOwner();const f=$('#oc .lform .inp');if(f){f.focus();f.scrollIntoView({block:'center'})}return}
    if(ds.led){const [k,i]=ds.led.split(':');os.le={k,i:+i};os.dr=clone((PG()[k]||[])[+i]||LS[k].blank());renderOwner();const f=$('#oc .lform');if(f)f.scrollIntoView({block:'center'});return}
    if(ds.lcancel){os.le=null;os.dr=null;renderOwner();return}
    if(ds.lsave){grabDraft();const {k,i}=os.le,d=os.dr;const err=LS[k].check(d);if(err){toast(err);return}
      savePage(pg=>{const a=pg[k]||(pg[k]=[]);if(i==='new')a.push(d);else a[i]=d}).then(ok=>{if(ok){os.le=null;os.dr=null;renderOwner()}});return}
    if(ds.ldel){const {k,i}=os.le;if(!confirm('Удалить с сайта?'))return;
      savePage(pg=>{(pg[k]||[]).splice(i,1)},'Удалено с сайта').then(ok=>{if(ok){os.le=null;os.dr=null;renderOwner()}});return}
    if(ds.lmv){const [k,i,d]=ds.lmv.split(':');const a=+i,c=a+(+d);savePage(pg=>{const x=pg[k]||[];if(x[c])[x[a],x[c]]=[x[c],x[a]]},'Порядок изменён');return}
    if(ds.limgdel){grabDraft();os.dr[ds.limgdel]='';renderOwner();return}
    if(ds.mon){os.md={name:'',role:'Мастер и владелец сервиса',text:D.info.about||'',photo:'',facts:[],tags:[]};renderOwner();const f=$('#oc [data-mf=name]');if(f)f.focus();return}
    if(ds.mcancel2){os.md=null;renderOwner();return}
    if(ds.mimgdel){grabMaster();os.md.photo='';renderOwner();return}
    if(ds.msave){grabMaster();const d=os.md;if(!d.name){toast('Напишите, как вас зовут');$('#oc [data-mf=name]').focus();return}
      savePage(pg=>{pg.master=clone(d)}).then(ok=>{if(ok){os.md=null;renderOwner()}});return}
    if(ds.moff){if(!confirm('Убрать блок «О мастере» с сайта? Текст и фото удалятся.'))return;
      savePage(pg=>{pg.master=null},'Блок убран с сайта').then(ok=>{if(ok){os.md=null;renderOwner()}});return}
    // сайт
    if(ds.maxmsg){const r=(D.reqs||[]).find(x=>String(x.id)===ds.maxmsg);if(r)maxMsg(r);return}
    if(ds.logodel){act('logo_delete',{},()=>{D.logo=null},'Логотип убран');return}
    if(ds.phdel){const i=+ds.phdel;const p=D.photos[i];if(!confirm('Удалить фото с сайта?'))return;act('photo_delete',{f:String(p).split('/').pop()},()=>{D.photos.splice(i,1)},'Фото удалено');return}
    if(ds.phmv){const i=+ds.phmv,d=+ds.dir;const p=D.photos[i];act('photo_move',{f:String(p).split('/').pop(),dir:d},()=>{const j=i+d;[D.photos[i],D.photos[j]]=[D.photos[j],D.photos[i]];return null});return}
    if(ds.copy){const u=clientUrl();try{navigator.clipboard.writeText(u).then(()=>toast('Ссылка скопирована'),()=>toast('Скопируйте ссылку вручную'))}catch(x){toast('Скопируйте ссылку вручную')}return}
    // уведомления
    if(ds.pushon){pushOn();return}
    if(ds.pushoff){pushOff();return}
    if(ds.pushtest){act('push_test',{},()=>'В демо не отправляется');return}
    if(ds.bot){const k=ds.bot;const tok=($('#tok_'+k)||{}).value||'';if(!tok.trim()&&SERVER){toast('Вставьте токен бота');return}
      act(k==='tg'?'notify_tg':'notify_max',{token:tok.trim()},()=>{D.ntf[k]=true;return 'Бот подключён (демо). В рабочей версии нажмите «Получать заявки» и «Старт» в боте'});return}
    if(ds.botoff){const k=ds.botoff;if(!confirm('Отключить бота? Заявки и ответы клиентам через него перестанут приходить.'))return;act(k==='tg'?'notify_tg':'notify_max',{token:''},()=>{D.ntf[k]=false},'Бот отключён');return}
    if(ds.botunlink){act('bot_unlink',{bot:ds.botunlink},()=>{D.ntf[ds.botunlink]=false},'Бот больше не присылает вам заявки');return}
    if(ds.bottest){act('bot_test',{bot:ds.bottest},()=>'В демо не отправляется');return}
    if(ds.refresh){if(DEMO)return;act('state',null,null,'Обновлено').then(()=>{const n=N();if(!n.tg.owner&&!n.max.owner)toast('Бот пока не получил «Старт». Откройте его по кнопке и нажмите «Старт»')});return}
    if(ds.smssave){const p={provider:$('#smsProv').value,key:$('#smsKey').value.trim(),login:$('#smsLogin').value.trim(),sender:$('#smsSender').value.trim(),client:$('#smsClient').checked,owner:$('#smsOwner').checked};
      if(SERVER&&!N().sms.on&&!p.key){toast('Вставьте ключ API');return}
      act('sms',p,()=>{D.ntf.sms=true;D.ntf.smsOwner=p.owner;return 'Сохранено (демо)'});return}
    if(ds.smstest){act('sms_test',{},()=>'В демо SMS не отправляются');return}
    if(ds.smsoff){if(!confirm('Отключить SMS?'))return;act('sms',{clear:1},()=>{D.ntf.sms=false;D.ntf.smsOwner=false},'SMS выключены');return}
    if(ds.mailsave){const to=$('#mailTo').value.trim();act('email',{to},()=>{if(to&&!/^\S+@\S+\.\S+$/.test(to))fail('Проверьте адрес почты');D.ntf.email=to});return}
    if(ds.mailtest){act('email_test',{},()=>'В демо письма не отправляются');return}
    // безопасность
    if(ds.pass){act('password',{old:$('#pOld').value,new:$('#pNew').value});return}
    if(ds.selfcheck){act('selfcheck',{});return}
    if(ds.siteurl){if(confirm('Сохранить '+D.here+' как адрес сайта? Ссылки для клиентов и ботов поменяются на него.'))act('site_url',{});return}
    if(ds.copytxt!==undefined){const v=ds.copytxt;try{navigator.clipboard.writeText(v).then(()=>toast('Скопировано'),()=>toast('Выделите и скопируйте вручную'))}catch(x){toast('Выделите и скопируйте вручную')}return}
    if(ds.bkdl){backupDl();return}
    if(ds.legal){const p={op:$('#lgOp').value.trim(),inn:$('#lgInn').value.replace(/\D/g,''),ogrn:$('#lgOgrn').value.replace(/\D/g,''),addr:$('#lgAddr').value.trim(),email:$('#lgEmail').value.trim(),keep:+$('#lgKeep').value};
      act('legal',p,()=>{if(p.inn&&![10,12].includes(p.inn.length))fail('ИНН — 10 или 12 цифр');if(p.ogrn&&![13,15].includes(p.ogrn.length))fail('ОГРН — 13 цифр, ОГРНИП — 15 цифр');if(p.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email))fail('Проверьте адрес почты');D.legal_cfg=Object.assign({},p,{date:new Date().toISOString().slice(0,10)})},'Сохранено. Политика на сайте обновлена');return}
    if(ds.forget){const ph=$('#fgPhone').value.trim();if(phDigits(ph).length!==11){toast('Введите телефон полностью');return}
      if(!confirm('Удалить данные клиента '+ph+'? Его будущие записи отменятся. Это нельзя отменить.'))return;
      act('forget',{phone:ph},()=>{let n=0;for(const r of D.reqs||[])if(phDigits(r.phone||'')===phDigits(ph)){n++;if(r.status==='new'||r.status==='ok')r.status='cancel';r.name='удалено';r.phone=''}return n?'Данные клиента удалены из записей: '+n:'Записей с таким номером нет'});return}
    if(ds.out){if(DEMO){D.auth=false;save();renderOwner();return}api('logout',{}).catch(()=>{}).finally(()=>loggedOut());return}
    if(ds.outall){if(!confirm('Выйти на всех телефонах и компьютерах?'))return;api('logout_all',{}).catch(()=>{}).finally(()=>loggedOut());return}
    if(ds.nosamples){D.samples=false;D.reqs=D.reqs.filter(r=>!r.sample);save();renderOwner();toast('Примеры убраны');return}
    if(ds.wipe){if(!confirm('Сбросить все демо-данные?'))return;D=defaults();D.auth=true;save();Object.assign(os,{tab:'req',filter:'new',day:null,add:null,edit:null,set:false});renderOwner();toast('Демо-данные сброшены');return}
  });
  app.addEventListener('change',e=>{const t=e.target;
    if(t.dataset.diag){const v=num(t.value,D.diag);act('diag',{price:v},()=>{D.diag=v},'Цена диагностики сохранена')}
    else if(t.dataset.on){const s=D.svc.find(x=>x.id===t.dataset.on);if(s){const on=t.checked;act('svc_toggle',{id:s.id},()=>{s.on=on},on?'Работа снова на сайте':'Работа скрыта с сайта')}}
    else if(t.dataset.wf){const w={...D.work,[t.dataset.wf]:+t.value};if(w.to<=w.from)w.to=Math.min(24,w.from+1);act('work',w,()=>{Object.assign(D.work,w)},'Сохранено. На сайте уже новое расписание')}
    else if(t.dataset.i){const k=t.dataset.i,v=t.value.trim();const info={...D.info,[k]:v};
      act('info',info,()=>{if(k==='map'&&v&&!okMap(v))fail('Это не ссылка 2ГИС. Скопируйте её в 2ГИС через «Поделиться»');if((k==='name'||k==='phone')&&!v)fail('Название и телефон обязательны');D.info[k]=v},'Сохранено')}
    else if(t.dataset.pg){const k=t.dataset.pg,v=t.value.trim();
      if(k==='rating'&&v&&!/^[0-5]([.,]\d)?$/.test(v)){toast('Оценка — число до 5, например 4,9');return}
      savePage(pg=>{pg[k]=k==='posts'?+v:k==='rating'?v.replace('.',','):v})}
    else if(t.dataset.limg||t.dataset.mimg){const f=t.files[0];t.value='';if(!f)return;const isM=!!t.dataset.mimg,fld=t.dataset.limg||t.dataset.mimg;
      if(isM)grabMaster();else grabDraft();toast('Загружаем фото…');
      uploadImg(f).then(url=>{if(isM){if(os.md)os.md[fld]=url}else if(os.dr)os.dr[fld]=url;renderOwner();toast('Фото на месте. Нажмите «Сохранить», чтобы оно появилось на сайте')})
        .catch(e=>{if(e.code===401){loggedOut('Войдите снова');return}toast(e.message)})}
    else if(t.dataset.restore){const f=t.files[0];t.value='';if(f)restoreFrom(f)}
    else if(t.dataset.up){const files=[...t.files];t.value='';if(files.length)upload(t.dataset.up,t.dataset.up==='logo'?files.slice(0,1):files)}
    else if(t.id==='mvDay'){os.mvDay=t.value;renderOwner()}
    else if(t.dataset.flag){const n=N();const p={maxm:n.maxm,remind:n.remind,[t.dataset.flag]:t.checked};act('flags',p,()=>{D.ntf.maxm=p.maxm;D.ntf.remind=p.remind})}
    else if(t.dataset.tz){act('tz',{tz:t.value},null,'Часовой пояс сохранён')}
  });
  if(SERVER){
    if(BOOT.setup===false){renderOwner()}
    else{renderOwner();api('state').then(j=>{D=j.state;renderOwner()}).catch(()=>{})}
    pollT=setInterval(poll,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
  }else renderOwner();
}

// ---------- запуск ----------
// мост для site.js (визитка на той же странице): данные и цены без копирования логики
if(MODE==='client')window.AS={get D(){return D},get st(){return st},DEMO,SERVER,save,load:()=>{D=load();return D},live,rub,r100,dur,hoursTxt,
  render:()=>renderClient(),openStatus:t=>loadStatus(t),reset:()=>{if(st.scr==='done'||st.scr==='status'){Object.assign(st,{scr:'car',mode:'list',slot:null,z:null,err:''});try{history.replaceState(null,'',location.pathname+location.hash)}catch(e){}renderClient()}}};
if(MODE==='owner')initOwner();else initClient();
if(MODE==='owner'&&'serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='refresh')poll()})}
// демо: если сайт и кабинет открыты в соседних вкладках, они обновляют друг друга
if(DEMO)window.addEventListener('storage',e=>{if(e.key!==KEY)return;D=load();
  if(MODE==='owner'){if(os.add===null&&os.edit===null&&!os.bkm&&!os.le&&!os.md)renderOwner()}else if(st.scr!=='contact'&&st.scr!=='done')renderClient()});
})();
