// Pulsar service worker: offline play. The build id is replaced at deploy time so each release gets a fresh cache.
const VERSION='pulsar-__BUILD__';
const CORE=['./','index.html','manifest.webmanifest','css/style.css',
  ...['core','theme','meta','tracks','audio','modes','boss','game','render','post','trans','tutorial','rank','screens','ui','main'].map(n=>'js/'+n+'.js'),
  'img/favicon.svg','img/favicon-32.png','img/apple-touch-icon.png','img/icon-192.png','img/icon-512.png','img/icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url),font=/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if(url.origin!==location.origin&&!font)return;
  // stale-while-revalidate: answer from cache at once, refresh it in the background
  e.respondWith(caches.open(VERSION).then(async c=>{
    const hit=await c.match(req,{ignoreSearch:!font});
    const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r}).catch(()=>hit);
    return hit||net;
  }));
});
