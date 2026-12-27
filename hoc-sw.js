const {version,files}={"version":"bf254a3084f261","files":["/hoc-f813453bffad0.bin","/hoc-0cf30b229c0b3.bin","/hoc-6981bc49e60b5.bin","/hoc-663af42c8b2fb.bin","/hoc-1eabe89c431ce.bin","/hoc-425f345924249.bin","/hoc-f4f2349cf9410.bin","/hoc-7ff69ad35c20e.bin","/hoc-b29b87531bc64.bin","/hoc-bf3e7b5c79d42.bin","/hoc-ea9c8343d7a2c.bin","/hoc-6ec65ec6aa0fb.bin","/hoc-629f4c1ca49a0.bin","/hoc-91871af90fed0.bin","/hoc-dd6a51380a0aa.bin","/hoc-0da7f46566086.bin","/hoc-fedc30c9cd5f5.bin","/hoc-544fb62307b72.bin","/hoc-47086d824ca02.bin","/hoc-7ada02cfcb476.bin","/hoc-6da10c0f251c7.bin","/hoc-7ff6e767d936e.bin","/hoc-8cc022cf56f2b.bin","/hoc-c0aafc9a5878c.bin","/hoc-174871c8c2361.bin","/hoc-3974ecb198486.bin","/hoc-7cbf99c4e1f91.bin","/hoc-934449ba32e8a.bin","/hoc-97d36c92158b9.bin","/hoc-2b71a56d11de8.bin","/hoc-c300b678999b3.bin","/hoc-d96350f4cfd27.bin","/hoc-2eb35fe538c06.bin","/hoc-68cdfe9523908.bin","/hoc-cd243a7eb78e2.bin","/hoc-ed0bfabe7daaf.bin","/hoc-f078b65757c0d.bin","/hoc-702deae522d39.bin","/hoc-e79022218390e.bin","/hoc-f632340a07bde.bin","/hoc.css","/hoc","/","/hoc.webmanifest","/hoc.js","/english/icon.png","/te-listen-1583f62c67.json","/te-listen0-7cda10999c.bin","/te-listen1-1119681048.bin","/te-listen2-b4429ab553.bin","/te-listen3-a279e00533.bin","/te-listen4-bdde464e2f.bin","/te-listen5-e0235dccb2.bin","/te-notices.txt","/te-speak-ece389598f.json","/te-speak0-d64062b7ae.bin","/te-speak1-f4f3b16b54.bin","/te-talk-fe98f47557.json","/te-talk0-7ba28b3d1e.bin","/te-word-e996fea542.json","/te-word0-1c9289e5b0.bin"]}, cacheName='te-study-'+version;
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
      // One batch has three workers. Let all in-flight requests finish before enabling Resume.
      let stopped=false;
      async function saveOne(path){
        for(let attempt=0;attempt<3;attempt++){
          if(stopped)return false;
          if(attempt)await new Promise(resolve=>setTimeout(resolve,attempt===1?350:1000));
          if(stopped)return false;
          try{
            const r=await load(path,cache,attempt>0);
            if(r.ok&&await cache.match(path))return true;
            if(!r.ok&&r.status<500&&![408,429].includes(r.status))return false;
          }catch{}
        }
        return false;
      }
      async function run(){
        while(!stopped&&i<files.length){
          const path=files[i++];
          if(!await saveOne(path)){stopped=true;return}
          port.postMessage({done:++done,total:files.length});
        }
      }
      await Promise.all([run(),run(),run()]);
      if(done!==files.length)port.postMessage({error:true});
    }catch{port.postMessage({error:true})}
  })());
});
