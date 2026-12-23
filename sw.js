/* 弦起 service worker：第一次上線開啟後，之後離線也能用 */
const V='xianqi-v16';
const SHELL=['./','index.html','css/app.css','js/data.js','js/core.js','js/guitar3d.js','js/metro.js','js/tools.js','js/songs.js','js/practice.js','js/progress.js','js/check.js','js/rhythm.js','js/advanced.js','js/skills.js','js/coach.js','js/app.js','js/vendor/three.min.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url),cdn=/fonts\.(googleapis|gstatic)\.com/.test(u.host);
  if(u.origin===location.origin){ /* 自己的檔案：先用網路拿最新版，失敗再用快取 */
    /* 快取一律存成不含 ?v= 的網址，避免每次改版快取越堆越多 */
    const key=u.origin+u.pathname;
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(key,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))));}
  else if(cdn){ /* 字型：快取優先 */
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res})));}
});
