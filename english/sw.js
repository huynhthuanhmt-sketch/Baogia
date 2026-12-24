const version='thuan-english-64-entry30.bin',folder=new URL('./',self.location.href);
const shell=['./','./icon.png','./study.css','./web.js','./manifest.webmanifest','./entry30.bin'];
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(shell))));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==folder.origin||!url.pathname.startsWith(folder.pathname))return;
 const rel=url.pathname.slice(folder.pathname.length);
 if(!shell.includes('./'+rel)&&!/^p\d+\.bin$/.test(rel))return;
 e.respondWith((async()=>{
   const cache=await caches.open(version),match=await cache.match(url.href);
   if(match)return match;
   const r=await fetch(e.request);
   if(r.ok)try{await cache.put(url.href,r.clone())}catch{}
   return r;
 })());
});
