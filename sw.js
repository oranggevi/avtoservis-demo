/* Сервис-воркер кабинета: кабинет открывается как приложение, работает без интернета
   и показывает уведомления о новых заявках.
   Стратегия «сначала сеть»: есть интернет — берём свежую версию, нет — сохранённую.
   Запросы к api.php не кэшируются никогда. */
const CACHE='kabinet-cf546e3d';
const CAB='./master.html';
const FILES=[CAB,'./app.js?v=cf546e3d','./style.css?v=cf546e3d','./fonts.css?v=cf546e3d','./fonts/inter-cyrillic.woff2','./fonts/inter-latin.woff2','./manifest.webmanifest',
  './icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png','./icons/favicon-32.png'];

self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).catch(()=>{}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;const u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('/api.php'))return;
  e.respondWith(fetch(r).then(res=>{if(res.ok&&res.type==='basic'){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy))}return res})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match(CAB))));
});

// уведомление о новой заявке: сервер присылает пустой «толчок», текст забираем сами
self.addEventListener('push',e=>{
  e.waitUntil(fetch('./api.php?a=push_latest',{credentials:'same-origin',cache:'no-store'}).then(r=>r.json()).catch(()=>null).then(j=>{
    const n=(j&&j.ok&&j.n)||{title:'Новая заявка',body:'Откройте кабинет, чтобы посмотреть'};
    return self.registration.showNotification(n.title||'Новая заявка',{body:n.body||'',icon:'./icons/icon-192.png',badge:'./icons/favicon-32.png',tag:'zayavka',renotify:true,data:{url:CAB}});
  }));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    for(const c of list){if(c.url.includes('master.html')&&'focus' in c){c.postMessage('refresh');return c.focus()}}
    return self.clients.openWindow(CAB);
  }));
});
