/* Сайт записи в автосервис + кабинет мастера.
   Демо-версия: все данные хранятся в браузере (localStorage), поэтому сайт и кабинет
   «видят» друг друга, если открыты на одном устройстве. */
(()=>{
'use strict';
const DEMO=true; // в рабочей версии для клиента будет false
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MODE=document.body.dataset.mode==='owner'?'owner':'client';

// ---------- справочники ----------
// id, название, работа ₽, запчасти [мин,макс] ₽, часы, быстрая кнопка
const DEF_SVC=[
['oil','Замена масла',900,[3200,5500],.5,1],['pads','Тормозные колодки',1400,[2200,5000],.75,1],['susp','Диагностика ходовой',800,[0,0],.5,1],['align','Развал-схождение',2000,[0,0],.75,1],['filt','Замена фильтров',700,[1300,2900],.5,1],
['rpad','Задние колодки',1600,[2000,4500],1],['disc','Передние диски и колодки',3200,[6500,14000],1.5],['fluid','Тормозная жидкость',1200,[600,1200],.5],['plug','Свечи зажигания',1200,[1600,4000],.75],
['stab','Стойки стабилизатора',1400,[1600,4000],.75],['ball','Шаровая опора',1800,[1500,4500],1],['silent','Сайлентблоки рычага',2500,[1800,5000],1.5],['tie','Рулевой наконечник',1200,[1000,3000],.75],
['shock','Передние амортизаторы',4000,[7000,18000],2],['comp','Компьютерная диагностика',1200,[0,0],.5],['bat','Замена аккумулятора',500,[6000,14000],.25]
].map(([id,n,l,p,h,pop])=>({id,n,l,p,h,pop:!!pop,on:true}));
// коэффициенты марки: [работа, запчасти]
const BR={Lada:[.85,.7],Chery:[1,1],Chevrolet:[.95,.95],Ford:[1,1.05],Geely:[1,1.05],Haval:[1.05,1.1],Hyundai:[1,1],Kia:[1,1],Nissan:[1,1.05],Renault:[1,1],Skoda:[1,1.1],Toyota:[1.05,1.15],Volkswagen:[1,1.1],Honda:[1.1,1.2],Mazda:[1.1,1.2],Mitsubishi:[1.1,1.15],Subaru:[1.2,1.3],Volvo:[1.3,1.5],Audi:[1.4,1.7],BMW:[1.5,1.8],'Mercedes-Benz':[1.5,1.8],Lexus:[1.4,1.6]};
const SY=['Стук или скрип','Вибрация на руле','Тянет в сторону','Горит лампа','Плохо тормозит','Не заводится','Посторонний шум','Течёт жидкость'];
const WD=['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const WORDER=[1,2,3,4,5,6,0];
const DURS=[.25,.5,.75,1,1.5,2,2.5,3,4,5,6,8];
const PHCARS=['Lada Vesta · ТО','Kia Ceed · колодки','Toyota Camry · ходовая','Renault Logan · диагностика','Skoda Octavia · масло','Hyundai Creta · развал'];
const Y=new Date().getFullYear();

// ---------- даты и форматирование ----------
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parseDk=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const tomorrow=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+1);return d};
const wd=d=>WD[d.getDay()].toLowerCase();
const dm=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'}).replace('.','');
const whenTxt=(k,h)=>{const d=parseDk(k);return (k===dk(tomorrow())?'завтра':wd(d)+', '+dm(d))+' в '+h+':00'};
const pl=n=>n%10===1&&n%100!==11?'окно':[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?'окна':'окон';
const r100=x=>Math.round(x/100)*100;
const rub=x=>x.toLocaleString('ru-RU')+' ₽';
const rng=(a,b)=>a===b?rub(a):a.toLocaleString('ru-RU')+'–'+rub(b);
const dur=h=>{const m=Math.round(h*60/5)*5;const a=Math.floor(m/60),b=m%60;return (a?a+' ч':'')+(a&&b?' ':'')+(b?b+' мин':'')};
const num=(v,def=0)=>{const n=Math.round(+String(v).replace(/\s/g,'').replace(',','.'));return Number.isFinite(n)&&n>=0?n:def};

// ---------- хранилище ----------
const KEY='avtoservis-demo-v3';
function upcoming(work){const out=[];const d=tomorrow();for(let i=0;i<work.ahead;i++){if(work.days.includes(d.getDay()))out.push(new Date(d));d.setDate(d.getDate()+1)}return out}
function defaults(){
  const work={days:[1,2,3,4,5,6],from:9,to:19,ahead:14};
  const ds=upcoming(work);const a=dk(ds[0]),b=dk(ds[1]||ds[0]);
  return {v:3,info:{name:'Привод',city:'Москва',addr:'ул. Заводская, 12, бокс 4',phone:'8 900 000-00-00'},
    svc:DEF_SVC.map(s=>({...s,p:[...s.p]})),diag:800,work,dayoff:[],blocked:{},samples:true,auth:false,hideInstall:false,fromUrl:'',
    reqs:[
     {id:'s1',kind:'list',dk:a,h:10,len:1,car:'Hyundai Solaris, 2016',what:'Замена масла; Замена фильтров',price:'5 200–9 000 ₽',name:'Андрей',phone:'+7 900 111-22-33',status:'new',sample:1,ts:Date.now()-3600e3},
     {id:'s2',kind:'diag',dk:b,h:15,len:1,car:'Volkswagen Polo, 2012',what:'Стук или скрип, посторонний шум',desc:'Стучит спереди справа на неровностях, примерно месяц',price:'900–1 600 ₽',name:'Ольга',phone:'+7 900 444-55-66',status:'new',sample:1,ts:Date.now()-7200e3},
     {id:'s3',kind:'list',dk:a,h:14,len:1,car:'Lada Granta, 2019',what:'Тормозные колодки',price:'2 700–4 700 ₽',name:'Сергей',phone:'+7 900 777-88-99',status:'ok',sample:1,ts:Date.now()-86400e3}
    ]}}
function load(){try{const s=localStorage.getItem(KEY);if(s){const o=JSON.parse(s);if(o&&o.v===3&&o.info&&Array.isArray(o.reqs)&&Array.isArray(o.svc)&&o.work)return o}}catch(e){}return defaults()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}}
let D=load();
// Персональное демо: ?name=Название&city=Город&addr=Адрес&phone=Телефон подставляется в сайт
(function fromUrl(){const K4=['name','city','addr','phone'];try{const q=new URLSearchParams(location.search);if(![...q.keys()].some(k=>K4.includes(k)))return;
  if(D.fromUrl===location.search)return;K4.forEach(k=>{const v=(q.get(k)||'').trim();if(v)D.info[k]=v.slice(0,80)});D.fromUrl=location.search;save()}catch(e){}})();

let tt;function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,2800)}
const letter=()=>(D.info.name||'А').trim().charAt(0).toUpperCase()||'А';
function hoursTxt(){const w=D.work;const on=WORDER.map(i=>w.days.includes(i));const runs=[];let s=-1;
  for(let i=0;i<=7;i++){if(i<7&&on[i]){if(s<0)s=i}else if(s>=0){runs.push([s,i-1]);s=-1}}
  if(!runs.length)return 'Нет рабочих дней';
  const ds=runs.map(([a,b])=>a===b?WD[WORDER[a]]:b===a+1?WD[WORDER[a]]+', '+WD[WORDER[b]]:WD[WORDER[a]]+'–'+WD[WORDER[b]]).join(', ');
  return ds+' '+w.from+':00–'+w.to+':00'}
const phDigits=p=>{let d=String(p||'').replace(/\D/g,'');if(d.length===11&&d[0]==='8')d='7'+d.slice(1);if(d.length===10)d='7'+d;return d};
const fullAddr=()=>{const c=(D.info.city||'').trim(),a=(D.info.addr||'').trim();return c&&a&&!a.toLowerCase().includes(c.toLowerCase())?c+', '+a:(a||c)};
const okMap=u=>/^https:\/\/(([a-z0-9-]+\.)?2gis\.(ru|com)|go\.2gis\.com)\//i.test(String(u||'').trim());
const mapUrl=()=>okMap(D.info.map)?D.info.map.trim():'https://2gis.ru/search/'+encodeURIComponent(fullAddr());
function paintInfo(){
  document.querySelectorAll('[data-info]').forEach(e=>{const k=e.dataset.info;e.textContent=k==='hours'?hoursTxt():k==='fulladdr'?fullAddr():(D.info[k]||'')});
  document.querySelectorAll('[data-map]').forEach(e=>{if(fullAddr()){e.href=mapUrl();e.title='Открыть в 2ГИС'}else e.removeAttribute('href')});
  document.querySelectorAll('[data-letter]').forEach(e=>e.textContent=letter());
  document.querySelectorAll('[data-tel]').forEach(e=>{const d=phDigits(D.info.phone);if(d.length>=10)e.href='tel:+'+d;else e.removeAttribute('href')})}

// ---------- расписание ----------
const hrs=()=>{const a=[];for(let h=D.work.from;h<D.work.to;h++)a.push(h);return a};
const clientDays=()=>upcoming(D.work).filter(d=>!D.dayoff.includes(dk(d)));
// в демо часть часов «занята по телефону», чтобы расписание выглядело живым
function phList(k){if(!D.samples)return [];const d=parseDk(k);if((d-tomorrow())/864e5>6)return [];let s=d.getDate()*97+d.getMonth()*31+11;return hrs().filter(()=>{s=s*16807%2147483647;return s/2147483647<.3})}
function taken(k,h){if(phList(k).includes(h))return 'ph';if((D.blocked[k]||[]).includes(h))return 'cl';
  return D.reqs.find(r=>r.dk===k&&r.status!=='cancel'&&h>=r.h&&h<r.h+(r.len||1))||null}

// ---------- цены ----------
const live=()=>D.svc.filter(s=>s.on);
const st={scr:'home',mode:'list',brand:'Kia',model:'Rio',year:2014,sel:new Set(['oil','pads']),more:false,sym:new Set(),desc:'',day:null,slot:null,name:'',phone:'',err:''};
const K=()=>{const [kl,kp]=BR[st.brand]||[1,1];const age=Y-st.year;const ka=age>15?1.25:age>8?1.12:1;return {kl:kl*ka,kp,ka}};
const ip=(s,c)=>{const lab=s.l*c.kl;return [r100(lab+s.p[0]*c.kp),r100(lab+s.p[1]*c.kp)]};
function calc(){const c=K();
  if(st.mode==='diag'){const lo=r100(D.diag*c.kl);return {lo,hi:r100(lo*1.8),h:1,items:[]}}
  const items=live().filter(s=>st.sel.has(s.id));let lo=0,hi=0,h=0;items.forEach(s=>{const p=ip(s,c);lo+=p[0];hi+=p[1];h+=s.h*c.ka});return {lo,hi,h,items}}
const carName=()=>(st.brand+' '+st.model.trim()).trim()+', '+st.year;
const need=()=>Math.max(1,Math.ceil(calc().h-1e-9));
const fits=(k,h)=>{const n=need();if(h+n>D.work.to)return false;for(let i=0;i<n;i++)if(taken(k,h+i))return false;return true};
function firstFree(){for(const d of clientDays()){const k=dk(d);for(const h of hrs())if(fits(k,h))return {k,h}}return null}
const ICON_Q='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M11 8v3M11 14h.01"/></svg>';

// =====================================================================
// САЙТ КЛИЕНТА
// =====================================================================
function home(){const c=calc();const cc=K();const f=firstFree();
  const pops=live().filter(s=>s.pop),rest=live().filter(s=>!s.pop);
  return `<button class="diagB" data-go="diag"><span class="ic">${ICON_Q}</span><span style="flex:1"><b>Не знаю, что сломалось</b><small>Диагностика от ${rub(r100(D.diag*cc.kl))}, ≈ 30 мин</small></span><span aria-hidden="true">→</span></button>
  <div class="box"><div class="sub">Или запишитесь сами</div>
   <div class="g3"><label class="fl">Марка<select class="inp" id="brand">${Object.keys(BR).map(b=>`<option${b===st.brand?' selected':''}>${b}</option>`).join('')}</select></label>
   <label class="fl">Модель<input class="inp" id="model" value="${esc(st.model)}" autocomplete="off"></label>
   <label class="fl">Год<select class="inp" id="year">${Array.from({length:Y-1994},(_,i)=>Y-i).map(y=>`<option${y===st.year?' selected':''}>${y}</option>`).join('')}</select></label></div>
   <div class="q">Что нужно?</div>
   <div class="chips">${pops.map(s=>`<button class="chip" data-s="${esc(s.id)}" aria-pressed="${st.sel.has(s.id)}">${esc(s.n)}</button>`).join('')}${rest.length?`<button class="chip" data-more="1" aria-pressed="${st.more}">${st.more?'Свернуть':'Ещё…'}</button>`:''}</div>
   ${st.more?`<div class="more">${rest.map(s=>`<label class="mi"><input type="checkbox" data-s="${esc(s.id)}"${st.sel.has(s.id)?' checked':''}><span>${esc(s.n)}</span><em>от ${rub(ip(s,cc)[0])}</em></label>`).join('')}</div>`:''}
   <div class="sum"><div><small>${c.items.length?'Примерно, для '+esc(carName()):'Цена появится здесь'}</small><span class="tot">${c.items.length?rng(c.lo,c.hi):'—'}</span></div><span style="color:var(--mut);font-size:14px;white-space:nowrap">${c.items.length?'≈ '+dur(c.h):''}</span></div>
  </div>
  <div class="push"><p class="note" style="display:flex;gap:8px;justify-content:center;align-items:center;font-size:14px"><span class="dot"></span>${f?'Свободно '+whenTxt(f.k,f.h).replace(' в ',' с '):'Свободных окон пока нет'}</p>
  <button class="main" data-go="time" ${c.items.length?'':'disabled'}>Выбрать время</button></div>`}
function diag(){const c=calc();
  return `<button class="back" data-go="home">← Назад</button><h2>Что вы замечаете?</h2><p class="note">Отметьте всё, что подходит. Мастеру будет проще найти причину.</p>
  <div class="chips">${SY.map((n,i)=>`<button class="chip" data-y="${i}" aria-pressed="${st.sym.has(i)}">${n}</button>`).join('')}</div>
  <label class="fl">Опишите своими словами (необязательно)<textarea class="inp" id="desc" rows="3" placeholder="Например: стучит спереди справа на неровностях" style="resize:vertical">${esc(st.desc)}</textarea></label>
  <div class="box" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><small style="color:var(--dim);font-size:12.5px">Диагностика, ${esc(carName())}</small><div class="tot" style="font-size:21px">${rng(c.lo,c.hi)}</div></div><span style="color:var(--mut);font-size:13.5px;text-align:right">≈ 30–60 мин<br>ремонт после осмотра</span></div>
  <div class="push"><button class="main b" data-go="time">Выбрать время</button></div>`}
function time(){const c=calc();const days=clientDays();
  const what=st.mode==='diag'?'Диагностика'+(st.sym.size?': '+[...st.sym].map(i=>SY[i].toLowerCase()).join(', '):''):c.items.map(s=>s.n).join(', ');
  const back=`<button class="back" data-go="${st.mode==='diag'?'diag':'home'}">← Назад</button>`;
  if(!days.length)return back+`<h2>Когда удобно?</h2><p class="note">Сейчас онлайн-запись закрыта. Позвоните: ${esc(D.info.phone)}</p>`;
  if(!days.some(d=>dk(d)===st.day)){const f=firstFree();st.day=f?f.k:dk(days[0])}
  if(st.slot===null||!fits(st.day,st.slot)){const a=hrs().find(h=>fits(st.day,h));st.slot=a===undefined?null:a}
  const cur=parseDk(st.day);
  return `${back}<h2>Когда удобно?</h2>
  <div class="box" style="padding:10px 14px;font-size:14px;color:#c4cad8">${esc(what)} · ${rng(c.lo,c.hi)} · ≈ ${dur(c.h)}</div>
  <div class="days">${days.map(d=>{const k=dk(d);const n=hrs().filter(h=>fits(k,h)).length;return `<button class="day" data-d="${k}" aria-pressed="${k===st.day}"><b>${wd(d)}, ${d.getDate()}</b><small>${n?n+' '+pl(n):'занято'}</small></button>`}).join('')}</div>
  <div class="slots">${hrs().map(h=>`<button class="slot" data-h="${h}" ${fits(st.day,h)?'':'disabled'} aria-pressed="${h===st.slot}">${h}:00</button>`).join('')}</div>
  <div class="g2"><label class="fl">Имя<input class="inp" id="name" value="${esc(st.name)}" autocomplete="name" placeholder="Как к вам обращаться"></label>
  <label class="fl">Телефон<input class="inp" id="phone" type="tel" value="${esc(st.phone)}" autocomplete="tel" placeholder="+7 ..."></label></div>
  <p class="err">${esc(st.err)}</p>
  <div class="push"><button class="main b" data-send="1">${st.slot===null?'В этот день всё занято':'Записаться на '+wd(cur)+' '+dm(cur)+', '+st.slot+':00'}</button>
  <p class="consent">Нажимая кнопку, вы соглашаетесь на обработку имени и телефона для записи.</p></div>`}
let last=null;
function done(){const q=last;
  return `<div class="ok"><svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
  <h2 style="text-align:center">Заявка отправлена</h2>
  <p class="note" style="text-align:center">${q.kind==='diag'?'Мастер посмотрит описание, при необходимости перезвонит и подтвердит время.':'Мастер подтвердит запись сообщением, обычно в течение часа.'}</p>
  <div class="box rows"><div><span>Когда</span><b>${whenTxt(q.dk,q.h)}</b></div><div><span>Машина</span><b>${esc(q.car)}</b></div><div><span>Что</span><b>${esc(q.short)}</b></div><div><span>Примерно</span><b class="nw">${esc(q.price)}</b></div><div><span>Адрес</span><b>${esc(fullAddr())}</b></div></div>
  <div class="cact"><a href="${esc(mapUrl())}" target="_blank" rel="noopener">Как проехать</a>${phDigits(D.info.phone).length>=10?`<a href="tel:+${phDigits(D.info.phone)}">Позвонить</a>`:''}</div>
  <div class="push">${DEMO?'<a class="peek" href="master.html">Посмотреть заявку глазами мастера →</a>':''}<button class="ghost" data-again="1" style="width:100%">Новая запись</button></div>`}
function renderClient(){paintInfo();document.title=(D.info.name||'Автосервис')+': запись онлайн';
  $('#w').innerHTML=({home,diag,time,done})[st.scr]();
  const f=firstFree();$('#freeTop').textContent=f?'Ближайшее свободное окно: '+whenTxt(f.k,f.h):'Свободных окон пока нет';
  const c=K();$('#tilesNote').textContent='Цены для '+carName()+', примерные';
  const pops=live().filter(s=>s.pop);const show=pops.concat(live().filter(s=>!s.pop)).slice(0,6);
  $('#tiles').innerHTML=show.map(s=>{const p=ip(s,c);return `<div class="tile"><div><b>${esc(s.n)}</b><small>≈ ${dur(s.h*c.ka)}</small></div><i>от ${rub(p[0])}</i></div>`}).join('')}

function initClient(){
  if(DEMO){$('#demobar').hidden=false;$('#demoFoot').hidden=false}
  const w=$('#w');
  w.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.go){const g=b.dataset.go;if(g==='diag')st.mode='diag';if(g==='time'&&st.scr==='home')st.mode='list';if(g==='home')st.mode='list';st.scr=g;st.slot=null;st.err='';if(g==='time'){const f=firstFree();if(f)st.day=f.k}renderClient();w.scrollIntoView({block:'nearest'});return}
    if(b.dataset.s){const id=b.dataset.s;st.sel.has(id)?st.sel.delete(id):st.sel.add(id);renderClient();return}
    if(b.dataset.more){st.more=!st.more;renderClient();return}
    if(b.dataset.y){const i=+b.dataset.y;st.sym.has(i)?st.sym.delete(i):st.sym.add(i);renderClient();return}
    if(b.dataset.d){st.day=b.dataset.d;st.slot=null;renderClient();return}
    if(b.dataset.h){st.slot=+b.dataset.h;st.err='';renderClient();return}
    if(b.dataset.send){if(st.slot===null){st.err='В этот день нет свободных окон, выберите другой';renderClient();return}
      if(phDigits(st.phone).length<10){st.err='Укажите телефон, чтобы мастер подтвердил запись';renderClient();$('#phone').focus();return}
      D=load();if(!fits(st.day,st.slot)){st.err='Это время только что заняли, выберите другое';st.slot=null;renderClient();return}
      const c=calc();const dg=st.mode==='diag';
      last={id:'r'+Date.now(),kind:dg?'diag':'list',dk:st.day,h:st.slot,len:need(),car:carName(),
        what:dg?([...st.sym].map(i=>SY[i]).join(', ')||'не указаны'):c.items.map(s=>s.n).join('; '),
        short:dg?'Диагностика':(c.items.length>2?c.items.length+' работы':c.items.map(s=>s.n).join(', ')),desc:dg?st.desc.trim():'',price:rng(c.lo,c.hi),name:st.name.trim(),phone:st.phone.trim(),status:'new',ts:Date.now()};
      D.reqs.unshift(last);save();st.scr='done';renderClient();return}
    if(b.dataset.again){Object.assign(st,{scr:'home',mode:'list',slot:null,sym:new Set(),desc:'',err:''});renderClient();return}
  });
  w.addEventListener('change',e=>{const t=e.target;
    if(t.id==='brand'){st.brand=t.value;renderClient()}
    else if(t.id==='year'){st.year=+t.value;renderClient()}
    else if(t.matches('.mi input')){const id=t.dataset.s;t.checked?st.sel.add(id):st.sel.delete(id);renderClient()}});
  w.addEventListener('input',e=>{const t=e.target;
    if(t.id==='model'){st.model=t.value;const l=w.querySelector('.sum small');if(l&&calc().items.length)l.textContent='Примерно, для '+carName()}
    if(t.id==='desc')st.desc=t.value;if(t.id==='name')st.name=t.value;if(t.id==='phone')st.phone=t.value});
  document.querySelector('[data-top]').addEventListener('click',e=>{e.preventDefault();$('#start').scrollIntoView()});
  renderClient();
}

// =====================================================================
// КАБИНЕТ МАСТЕРА
// =====================================================================
const os={tab:'req',filter:'new',day:null,step:'phone',set:false,add:null,edit:null};
const IC={
 req:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/></svg>',
 sch:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
 pr:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12l9-9h8v8l-9 9z"/><circle cx="16" cy="8" r="1.5"/></svg>',
 me:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
 site:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>'};
const TABS=[['req','Заявки'],['sch','Расписание'],['pr','Цены'],['me','Профиль']];
const newCount=()=>D.reqs.filter(r=>r.status==='new').length;
const ST={new:['Новая',''],ok:['Подтверждена','g'],mv:['Предложено другое время','m'],cancel:['Отменена','x']};
const clientUrl=()=>{try{return new URL('./',location.href).href}catch(e){return ''}};

function renderLogin(){const L=$('#login');
  L.innerHTML=`<div class="lcard"><div class="appicon">${esc(letter())}</div><h1>Кабинет мастера</h1><p style="margin:0;color:var(--mut)">${esc(D.info.name)} · заявки, расписание и цены в одном месте</p>
  ${os.step==='phone'?`<label class="fl" style="font-size:13.5px">Телефон<input class="inp" id="lphone" type="tel" value="${esc(D.info.phone)}" autocomplete="tel"></label>
    <button class="main b" data-l="code">Получить код</button>`
  :`<label class="fl" style="font-size:13.5px">Код<input class="inp" id="lcode" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="one-time-code" style="font-size:22px;letter-spacing:.4em;text-align:center"></label>
    <p class="err" id="lerr"></p><button class="main b" data-l="in">Войти</button><button class="ghost" data-l="phone">Изменить номер</button>`}
  ${DEMO?'<p class="demo-hint">Это демо: код никуда не отправляется, он всегда <b style="color:var(--ink)">1234</b>.</p>':''}
  ${DEMO?'<a class="ghost" href="./">← Вернуться на сайт клиента</a>':''}</div>`;
  const c=$('#lcode');if(c)c.focus()}

// ----- веб-приложение (установка на экран «Домой») -----
let installEvt=null;
const isStandalone=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}};
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function installBody(){
  if(installEvt)return `<b>Установите кабинет как приложение</b><p>Иконка появится на экране телефона, кабинет будет открываться без браузера.</p><button class="main b" data-install="1" style="margin-top:10px;min-height:46px;font-size:16px">Установить приложение</button>`;
  if(isIOS())return `<b>Добавьте кабинет на экран «Домой»</b><p>Откройте эту страницу в Safari → кнопка «Поделиться» (квадрат со стрелкой вверх) → «На экран Домой» → «Добавить».</p>`;
  return `<b>Добавьте кабинет на экран телефона</b><p>Откройте эту страницу в Chrome или Яндекс Браузере → меню ⋮ → «Установить приложение» или «Добавить на главный экран».</p>`}
function installBox(){if(isStandalone())return `<div class="box"><b>Приложение установлено</b><p class="note" style="margin:4px 0 0;font-size:14px">Кабинет открывается с иконки на экране телефона.</p></div>`;
  return `<div class="box install" style="margin:0">${'<div>'+installBody()+'</div>'}</div>`}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(MODE==='owner'&&D.auth&&os.add===null&&os.edit===null)renderOwner()});
window.addEventListener('appinstalled',()=>{installEvt=null;if(MODE==='owner'){toast('Готово: кабинет на экране телефона');renderOwner()}});

function navHtml(mobile){const n=newCount();return TABS.map(([k,t])=>`<button class="${mobile?'':'tab'}" data-tab="${k}" ${os.tab===k?'aria-current="page"':''}>${IC[k]}<span>${t}</span>${k==='req'&&n?`<span class="bd">${n}</span>`:''}</button>`).join('')}

function waText(r){const hi='Здравствуйте'+(r.name?', '+r.name:'')+'! Это '+D.info.name+'. ';
  return r.status==='mv'?hi+'На '+whenTxt(r.dk,r.h)+' записать не получается. Когда вам ещё удобно приехать?'
  :hi+'Подтверждаю запись: '+whenTxt(r.dk,r.h)+'. Адрес: '+fullAddr()+'. Ждём вас!'}
function contactBtns(r){const d=phDigits(r.phone);if(d.length<10)return '';
  return `<a href="tel:+${d}">Позвонить</a>`}
function waBtn(r){const d=phDigits(r.phone);if(d.length<10)return '';
  return `<a class="wa" href="https://wa.me/${d}?text=${encodeURIComponent(waText(r))}" target="_blank" rel="noopener">Написать в WhatsApp</a>`}
function reqCard(r){const s=ST[r.status]||ST.new;
  const tg=r.status==='new'?(r.kind==='diag'?'<span class="tag y">Нужен осмотр</span>':'<span class="tag">Новая запись</span>'):r.kind==='manual'&&r.status==='ok'?'<span class="tag m">Записан вручную</span>':`<span class="tag ${s[1]}">${s[0]}</span>`;
  return `<div class="rq${r.status==='new'?' new':''}" data-id="${esc(r.id)}"><div class="top"><span class="when">${whenTxt(r.dk,r.h)}</span>${tg}</div>
  <span>${esc(r.car)}${r.len>1?` <span class="k">· ${r.len} ч</span>`:''}</span>${r.what?`<span>${r.kind==='diag'?'Диагностика. Симптомы: ':''}${esc(r.what)}</span>`:''}${r.desc?`<span class="k">«${esc(r.desc)}»</span>`:''}
  ${r.price?`<span><span class="k">Ориентир:</span> ${esc(r.price)}</span>`:''}<span><span class="k">Клиент:</span> ${esc(r.name||'Без имени')} · <span class="nw">${esc(r.phone||'—')}</span>${r.sample?' <span class="k">· пример</span>':''}</span>
  ${r.status==='new'?`<div class="acts"><button class="p" data-a="ok">Подтвердить</button><button data-a="mv">Другое время</button>${contactBtns(r)}<button data-a="cancel">Отклонить</button></div>`
  :r.status!=='cancel'?`<div class="acts">${waBtn(r)}${contactBtns(r)}<button data-a="cancel">Отменить запись</button></div>`:''}</div>`}
function pReq(){const list=D.reqs.filter(r=>os.filter==='new'?r.status==='new':os.filter==='ok'?r.status==='ok'||r.status==='mv':true).slice().sort((a,b)=>(a.dk+String(a.h).padStart(2,'0')).localeCompare(b.dk+String(b.h).padStart(2,'0')));
  const n=newCount();
  return `${D.hideInstall||isStandalone()?'':`<div class="install"><img src="icons/icon-192.png" alt="" width="40" height="40" style="border-radius:12px;flex:none"><div>${installBody()}</div><button data-hide="1" aria-label="Скрыть подсказку">×</button></div>`}
  <div class="ptitle"><h2>Заявки</h2><span>${n?n+' ждут ответа':'Новых заявок нет'}</span></div>
  <div class="filt"><button class="chip" data-f="new" aria-pressed="${os.filter==='new'}">Новые ${n?'('+n+')':''}</button><button class="chip" data-f="ok" aria-pressed="${os.filter==='ok'}">Подтверждённые</button><button class="chip" data-f="all" aria-pressed="${os.filter==='all'}">Все</button></div>
  ${list.length?list.map(reqCard).join(''):`<p class="empty">${os.filter==='new'?'Новых заявок нет. Как только клиент запишется на сайте, она появится здесь.':'Пока пусто'}</p>`}`}

// ----- Расписание -----
function settingsBox(){const w=D.work;
  if(!os.set)return `<div class="box setb"><div><b>Рабочее время</b><small>${esc(hoursTxt())} · запись на ${w.ahead} дней вперёд</small></div><button class="sbtn" data-set="1">Изменить</button></div>`;
  const opt=(a,b,v,f)=>{let s='';for(let i=a;i<=b;i++)s+=`<option value="${i}"${i===v?' selected':''}>${f(i)}</option>`;return s};
  return `<div class="box setb open"><b>Рабочие дни</b>
  <div class="chips">${WORDER.map(i=>`<button class="chip" data-wd="${i}" aria-pressed="${w.days.includes(i)}">${WD[i]}</button>`).join('')}</div>
  <div class="g3"><label class="fl">Начало дня<select class="inp" data-wf="from">${opt(5,22,w.from,i=>i+':00')}</select></label>
  <label class="fl">Конец дня<select class="inp" data-wf="to">${opt(w.from+1,24,w.to,i=>i+':00')}</select></label>
  <label class="fl">Запись вперёд<select class="inp" data-wf="ahead">${[7,14,21,30,60].map(n=>`<option value="${n}"${n===w.ahead?' selected':''}>${n} дней</option>`).join('')}</select></label></div>
  <p class="note" style="margin-top:12px;font-size:14px">Отдельный выходной или отпуск: выберите день ниже и нажмите «Сделать выходным».</p>
  <button class="ghost" data-set="0">Готово</button></div>`}
function freeRun(k,h){let n=0;while(h+n<D.work.to&&!taken(k,h+n))n++;return n}
function schRow(k,h,j,off){const t=taken(k,h);
  if(t==='ph')return `<div class="sr ph"><span class="h">${h}:00</span><span class="t">${PHCARS[(j+parseDk(k).getDate())%PHCARS.length]}<small>записан по телефону · пример</small></span><span></span></div>`;
  if(t==='cl')return off?'':`<div class="sr cl"><span class="h">${h}:00</span><span class="t" style="color:var(--dim)">Закрыто</span><button class="sbtn" data-open="${h}">Открыть</button></div>`;
  if(t&&t.id){const s=ST[t.status]||ST.new;const lbl=t.kind==='manual'?esc(t.car):esc(t.car.split(',')[0])+' · '+(t.kind==='diag'?'диагностика':esc(t.what.split(';')[0]));
    return `<div class="sr bk"><span class="h">${h}:00</span><span class="t">${lbl}<small>${esc(t.name||'Клиент')} · ${t.status==='new'?'ждёт подтверждения':s[0].toLowerCase()}${h>t.h?' · продолжение':''}</small></span><span class="tag ${t.status==='new'?'':t.kind==='manual'?'m':s[1]}">${t.status==='new'?'новая':t.kind==='manual'?'вручную':'с сайта'}</span></div>`}
  if(off)return '';
  if(os.add===h){const mx=Math.max(1,freeRun(k,h));
    return `<div class="sr"><span class="h">${h}:00</span><div class="addform">
    <input class="inp" id="mWhat" placeholder="Машина и работа: Kia Rio, замена масла">
    <div class="g2" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px"><input class="inp" id="mName" placeholder="Имя клиента"><input class="inp" id="mPhone" type="tel" placeholder="Телефон"></div>
    <label class="fl">Сколько займёт<select class="inp" id="mLen">${Array.from({length:Math.min(mx,8)},(_,i)=>`<option value="${i+1}">${i+1} ч</option>`).join('')}</select></label>
    <div class="acts"><button class="p" data-madd="${h}">Записать</button><button data-mcancel="1">Отмена</button></div></div></div>`}
  return `<div class="sr"><span class="h">${h}:00</span><span class="t" style="color:var(--green)">Свободно</span><span class="sbs"><button class="sbtn" data-add="${h}">Записать</button><button class="sbtn" data-close="${h}">Закрыть</button></span></div>`}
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
  <p class="note" style="margin-bottom:14px">Укажите стоимость работы и примерную цену запчастей. Сайт сам учтёт марку и возраст машины клиента.</p>
  <div class="box" style="padding:0;margin-bottom:14px"><div class="pr"><div><b>Диагностика</b><small>кнопка «Не знаю, что сломалось»</small></div><input class="inp" type="number" min="0" step="50" data-diag="1" value="${D.diag}" aria-label="Цена диагностики"><span></span></div></div>
  <div class="box" style="padding:0"><div class="phead"><span>Работа</span><span>На сайте</span></div>${D.svc.map(svcRow).join('')}${os.edit==='new'?svcForm(null):''}${D.svc.length||os.edit==='new'?'':'<p class="empty">Прайс пуст. Добавьте первую работу.</p>'}</div>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px"><button class="ghost" data-newsvc="1">+ Добавить работу</button><button class="ghost" data-reset="1">Вернуть прайс по умолчанию</button></div>`}

// ----- Профиль -----
function pMe(){const u=clientUrl();return `<div class="ptitle"><h2>Профиль</h2></div>
  <div class="form">
   <label class="fl">Название сервиса<input class="inp" data-i="name" value="${esc(D.info.name)}" maxlength="80"></label>
   <label class="fl">Город<input class="inp" data-i="city" value="${esc(D.info.city)}" maxlength="40"></label>
   <label class="fl">Адрес (улица, дом, бокс)<input class="inp" data-i="addr" value="${esc(D.info.addr)}" maxlength="120"></label>
   <label class="fl">Ссылка на ваш сервис в 2ГИС (необязательно)<input class="inp" data-i="map" value="${esc(D.info.map)}" placeholder="https://2gis.ru/… — из кнопки «Поделиться» в 2ГИС" maxlength="300"></label>
   <p class="note" style="font-size:14px">По адресу на сайте клиент одним нажатием откроет 2ГИС${okMap(D.info.map)?', сразу на карточке вашего сервиса':''}. <a href="${esc(mapUrl())}" target="_blank" rel="noopener" style="color:#a9bcff">Проверить →</a>${D.info.map&&!okMap(D.info.map)?'<br><span style="color:#ff8a7a">Это не ссылка 2ГИС, поэтому используется поиск по адресу.</span>':''}</p>
   <label class="fl">Телефон для клиентов<input class="inp" data-i="phone" type="tel" value="${esc(D.info.phone)}" maxlength="30"></label>
   <p class="note" style="font-size:14px">Часы работы и выходные настраиваются во вкладке «Расписание».</p>
   ${installBox()}
   <div class="box"><b>Ссылка на сайт для клиентов</b><p class="note" style="margin:4px 0 10px;font-size:14px">Поставьте её в профиль на Яндекс Картах и 2ГИС, в мессенджеры и на табличку у бокса.</p>
    <div class="linkrow"><code>${esc(u)}</code><button class="ghost" data-copy="1">Копировать</button></div></div>
   <div style="display:flex;flex-wrap:wrap;gap:8px"><button class="ghost" data-out="1">Выйти</button>${D.samples?'<button class="ghost" data-nosamples="1">Убрать примеры</button>':''}${DEMO?'<button class="ghost" data-wipe="1">Сбросить демо</button>':''}</div>
  </div>`}

function renderOwner(){paintInfo();document.title='Кабинет · '+(D.info.name||'Автосервис');
  if(!D.auth){$('#login').hidden=false;$('#app').hidden=true;renderLogin();return}
  $('#login').hidden=true;$('#app').hidden=false;
  $('#side').innerHTML=`<div class="brand"><span class="lt">${esc(letter())}</span><div><b>${esc(D.info.name)}</b><small>кабинет мастера</small></div></div>`+navHtml(false)+`<a class="tab site" href="./" target="_blank" rel="noopener">${IC.site}<span>Сайт для клиентов</span></a>`;
  $('#bnav').innerHTML=navHtml(true);
  $('#oc').innerHTML=({req:pReq,sch:pSch,pr:pPr,me:pMe})[os.tab]()}

function initOwner(){
  const L=$('#login');
  L.addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b)return;const a=b.dataset.l;
    if(a==='code'){os.step='code';renderLogin()}else if(a==='phone'){os.step='phone';renderLogin()}
    else if(a==='in'){if($('#lcode').value.trim()==='1234'){D.auth=true;save();os.step='phone';renderOwner()}else{$('#lerr').textContent='Неверный код'+(DEMO?'. В демо код 1234':'')}}});
  L.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='lcode'){e.preventDefault();$('[data-l=in]').click()}});

  const app=$('#app');
  app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const ds=b.dataset;
    if(ds.tab){os.tab=ds.tab;os.add=null;os.edit=null;renderOwner();window.scrollTo(0,0);return}
    if(ds.f){os.filter=ds.f;renderOwner();return}
    if(ds.hide){D.hideInstall=true;save();renderOwner();toast('Установить приложение можно позже во вкладке «Профиль»');return}
    if(ds.install){if(!installEvt)return;installEvt.prompt();installEvt.userChoice.finally(()=>{installEvt=null;renderOwner()});return}
    if(ds.a){const r=D.reqs.find(x=>x.id===b.closest('.rq').dataset.id);if(!r)return;
      if(ds.a==='ok'){r.status='ok';toast('Подтверждено. Напишите клиенту: текст уже готов')}
      else if(ds.a==='mv'){r.status='mv';toast('Напишите клиенту и предложите другое время')}
      else if(ds.a==='cancel'){r.status='cancel';toast('Запись отменена, время освободилось')}
      save();renderOwner();return}
    // расписание
    if(ds.set){os.set=ds.set==='1';renderOwner();return}
    if(ds.wd){const i=+ds.wd;const w=D.work;w.days=w.days.includes(i)?w.days.filter(x=>x!==i):[...w.days,i];save();renderOwner();toast('Сохранено. На сайте уже новое расписание');return}
    if(ds.day){os.day=ds.day;os.add=null;renderOwner();return}
    if(ds.off){const k=os.day;if(D.dayoff.includes(k)){D.dayoff=D.dayoff.filter(x=>x!==k);toast('День снова рабочий')}
      else{D.dayoff.push(k);const has=D.reqs.some(r=>r.dk===k&&r.status!=='cancel');toast(has?'Выходной. В этот день есть записи, предупредите клиентов':'Выходной. Клиенты не смогут записаться на этот день')}
      save();renderOwner();return}
    if(ds.close){(D.blocked[os.day]=D.blocked[os.day]||[]).push(+ds.close);save();renderOwner();toast('Время закрыто для записи');return}
    if(ds.open){D.blocked[os.day]=(D.blocked[os.day]||[]).filter(h=>h!==+ds.open);save();renderOwner();toast('Время снова доступно клиентам');return}
    if(ds.add){os.add=+ds.add;renderOwner();const f=$('#mWhat');if(f)f.focus();return}
    if(ds.mcancel){os.add=null;renderOwner();return}
    if(ds.madd){const h=+ds.madd;const what=$('#mWhat').value.trim();if(!what){$('#mWhat').focus();toast('Напишите машину и работу');return}
      D.reqs.unshift({id:'m'+Date.now(),kind:'manual',dk:os.day,h,len:+$('#mLen').value||1,car:what,what:'',price:'',name:$('#mName').value.trim(),phone:$('#mPhone').value.trim(),status:'ok',ts:Date.now()});
      os.add=null;save();renderOwner();toast('Записано. На сайте это время уже занято');return}
    // цены
    if(ds.edit){os.edit=ds.edit;renderOwner();return}
    if(ds.newsvc){os.edit='new';renderOwner();const f=document.querySelector('.svcf [data-ff=n]');if(f){f.focus();f.scrollIntoView({block:'center'})}return}
    if(ds.svcancel){os.edit=null;renderOwner();return}
    if(ds.svsave){const f=b.closest('.svcf');const g=n=>f.querySelector(`[data-ff=${n}]`);
      const n=g('n').value.trim();if(!n){g('n').focus();toast('Напишите название работы');return}
      let p0=num(g('p0').value),p1=num(g('p1').value);if(p1<p0)[p0,p1]=[p1,p0];
      const v={n,l:num(g('l').value),p:[p0,p1],h:+g('h').value||1,pop:g('pop').checked};
      if(f.dataset.sid==='new')D.svc.push({id:'c'+Date.now(),on:true,...v});else Object.assign(D.svc.find(s=>s.id===f.dataset.sid)||{},v);
      os.edit=null;save();renderOwner();toast('Сохранено. На сайте уже новая цена');return}
    if(ds.svdel){const f=b.closest('.svcf');const s=D.svc.find(x=>x.id===f.dataset.sid);if(!s)return;
      if(!confirm('Удалить «'+s.n+'» из прайса?'))return;D.svc=D.svc.filter(x=>x!==s);os.edit=null;save();renderOwner();toast('Работа удалена');return}
    if(ds.reset){if(!confirm('Вернуть стандартный прайс? Ваши цены и добавленные работы пропадут.'))return;D.svc=DEF_SVC.map(s=>({...s,p:[...s.p]}));D.diag=800;os.edit=null;save();renderOwner();toast('Прайс вернулся к исходному');return}
    // профиль
    if(ds.copy){const u=clientUrl();try{navigator.clipboard.writeText(u).then(()=>toast('Ссылка скопирована'),()=>toast('Скопируйте ссылку вручную'))}catch(x){toast('Скопируйте ссылку вручную')}return}
    if(ds.out){D.auth=false;save();renderOwner();return}
    if(ds.nosamples){D.samples=false;D.reqs=D.reqs.filter(r=>!r.sample);save();renderOwner();toast('Примеры убраны');return}
    if(ds.wipe){if(!confirm('Сбросить все демо-данные?'))return;D=defaults();D.auth=true;save();Object.assign(os,{tab:'req',filter:'new',day:null,add:null,edit:null,set:false});renderOwner();toast('Демо-данные сброшены');return}
  });
  app.addEventListener('change',e=>{const t=e.target;
    if(t.dataset.diag){D.diag=num(t.value,D.diag);save();toast('Цена диагностики сохранена')}
    else if(t.dataset.on){const s=D.svc.find(x=>x.id===t.dataset.on);if(s){s.on=t.checked;save();toast(t.checked?'Работа снова на сайте':'Работа скрыта с сайта')}}
    else if(t.dataset.wf){const w=D.work;w[t.dataset.wf]=+t.value;if(w.to<=w.from)w.to=Math.min(24,w.from+1);save();renderOwner();toast('Сохранено. На сайте уже новое расписание')}
    else if(t.dataset.i){D.info[t.dataset.i]=t.value.trim();save();renderOwner();toast('Сохранено')}});
  renderOwner();
}

// ---------- запуск ----------
if(MODE==='owner')initOwner();else initClient();
if(MODE==='owner'&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
// если сайт и кабинет открыты в соседних вкладках, они обновляют друг друга
window.addEventListener('storage',e=>{if(e.key!==KEY)return;D=load();
  if(MODE==='owner'){if(os.add===null&&os.edit===null)renderOwner()}else if(st.scr!=='time'&&st.scr!=='done')renderClient()});
})();
