// Cache-first: everything is stored on install, so the app opens with no network. Bump V when files change.
const V='shanghai-4',FILES=['./','index.html','app.js','style.css','top.js','entry.js','rides.js','maps.js','data.js','fonts/urbanist-latin.woff2','fonts/urbanist-latin-ext.woff2','pinyin.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('shanghai-')&&x!=V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method=='GET'&&new URL(e.request.url).origin==location.origin)e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
