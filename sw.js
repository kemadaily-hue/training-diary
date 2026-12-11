/* 离线缓存:页面优先走网络,断网时用缓存;Firebase SDK 和字体缓存后直接用 */
const C="td-v26";
const CORE=["./","./index.html","./fb.js","./manifest.webmanifest","./icon-192.png","./icon-512.png","./css/0-patches.css","./css/1-app.css","./css/2-app.css","./css/3-app.css","./css/4-app.css","./css/5-app.css","./js/1-core.js","./js/2-train.js","./js/3-progress.js","./js/4-body.js","./js/5-muscles.js","./js/6-settings.js","./js/7-chat.js","./js/8-app.js","./js/9-keyboard.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  if(u.origin===location.origin){e.respondWith(fetch(r,{cache:"no-cache"}).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match("./index.html"))));return}
  if(u.host==="www.gstatic.com"&&u.pathname.startsWith("/firebasejs/")||u.host==="fonts.googleapis.com"||u.host==="fonts.gstatic.com"){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})))}});
