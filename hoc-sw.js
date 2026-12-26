const {version,files}={"version":"f96d6e1b43a1e5","files":["/hoc-193f572588bda.bin","/hoc-cdc3d551d1a9f.bin","/hoc-5a01b8b81a488.bin","/hoc-663af42c8b2fb.bin","/hoc-1eabe89c431ce.bin","/hoc-425f345924249.bin","/hoc-f4f2349cf9410.bin","/hoc-8b0b6167bc772.bin","/hoc-87b5d54c2272f.bin","/hoc-bf3e7b5c79d42.bin","/hoc-ea9c8343d7a2c.bin","/hoc-bb1d34c720252.bin","/hoc-18ef97cf8606e.bin","/hoc-91871af90fed0.bin","/hoc-36f6166284948.bin","/hoc-2762fa27bfdf8.bin","/hoc-fedc30c9cd5f5.bin","/hoc-544fb62307b72.bin","/hoc-47086d824ca02.bin","/hoc-f632340a07bde.bin","/hoc.css","/hoc","/","/hoc.webmanifest","/hoc.js","/english/icon.png","/te-listen-1583f62c67.json","/te-listen0-7cda10999c.bin","/te-listen1-1119681048.bin","/te-listen2-b4429ab553.bin","/te-listen3-a279e00533.bin","/te-listen4-bdde464e2f.bin","/te-listen5-e0235dccb2.bin","/te-notices.txt","/te-speak-ece389598f.json","/te-speak0-d64062b7ae.bin","/te-speak1-f4f3b16b54.bin","/te-talk-fe98f47557.json","/te-talk0-7ba28b3d1e.bin","/te-word-e996fea542.json","/te-word0-1c9289e5b0.bin"]}, cacheName='te-study-'+version;
const base=self.location.origin;
const paths=new Set(files);
const docs=new Set(['/','/hoc','/hoc.js','/hoc.css','/hoc.webmanifest']);
self.addEventListener('install',ev=>ev.waitUntil(self.skipWaiting()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('te-study-')&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
async function load(path,cache,force=false){
  const saved=await cache.match(path);
  if(saved&&!force)return saved;
  try{
    const r=await fetch(path,{cache:force?'reload':'default',credentials:'omit',redirect:'error'});
    if(!r.ok){if(saved&&r.status>=500)return saved;return r}
    try{await cache.put(path,r.clone())}catch{}
    return r;
  }catch(e){if(saved)return saved;throw e}
}
self.addEventListener('fetch',ev=>{
  const url=new URL(ev.request.url),path=url.pathname;
  if(url.origin!==base||ev.request.method!=='GET'||url.search||!paths.has(path)||ev.request.headers.has('range'))return;
  ev.respondWith(caches.open(cacheName).then(c=>load(path,c,docs.has(path))).catch(()=>fetch(ev.request)));
});
self.addEventListener('message',ev=>{
  if(ev.data?.type!=='save'||!ev.ports[0])return;
  const port=ev.ports[0];
  ev.waitUntil((async()=>{
    let i=0,done=0;
    try{
      if(ev.data.version!==version)throw Error();
      const cache=await caches.open(cacheName);
      async function run(){
        while(i<files.length){
          const path=files[i++];
          const r=await load(path,cache);
          if(!r.ok||!await cache.match(path))throw Error();
          port.postMessage({done:++done,total:files.length});
        }
      }
      await Promise.all([run(),run(),run()]);
    }catch{port.postMessage({error:true})}
  })());
});
