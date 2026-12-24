'use strict';
(async()=>{
const el=id=>document.getElementById(id),first='entry30.bin',store='te.beta1.invite';
const enc=new TextEncoder(),recent=new Map(),audio=new Map(),images=new Map();
let key,files,ctx,playing,ticket=0;
const normal=t=>t.normalize('NFC').trim().replace(/\s+/g,' ');
const packed=async id=>{
  const r=await fetch(id);
  if(!r.ok)throw Error('load');
  const b=new Uint8Array(await r.arrayBuffer());
  return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:enc.encode(id)},key,b.subarray(12)));
};
async function extract(name){
  const [id,start,len]=files[name];
  if(!recent.has(id)){
    if(recent.size>=5)recent.delete(recent.keys().next().value);
    recent.set(id,packed(id).catch(e=>{recent.delete(id);throw e}));
  }
  return (await recent.get(id)).slice(start,start+len);
}
const gunzip=b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')));
function unlock(){
  ctx??=new AudioContext();
  return ctx.state==='running'?Promise.resolve():ctx.resume();
}
function stop(){ticket++;if(playing){playing.onended=null;try{playing.stop()}catch{}playing.disconnect();playing=null}}
function play(text,lang,rate,done){
  const name=audio.get(lang+'|'+normal(String(text)));
  if(!name)return false;
  stop();
  const t=ticket;
  (async()=>{
    await unlock();
    const data=await extract(name);
    const clip=await ctx.decodeAudioData(data.buffer);
    if(t!==ticket)return;
    const src=ctx.createBufferSource();src.buffer=clip;src.connect(ctx.destination);
    src.onended=()=>{src.disconnect();if(ticket===t){playing=null;done(true)}};
    playing=src;src.start();
  })().catch(()=>{if(t===ticket)done(false)});
  return true;
}
const install=()=>el('install').showModal();
el('show').onclick=install;el('done').onclick=()=>el('install').close();
el('hide').onclick=()=>{el('hint').hidden=true;try{localStorage.setItem('te.hide','1')}catch{}};
window.ThuanWeb={install,play,stop,unlock,picture:name=>images.get(name),read:async name=>gunzip(await extract(name)),
 translate:()=>window.open('https://translate.google.com/?sl=en&tl=vi','_blank','noopener,noreferrer')};
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
function ask(msg){el('status').textContent=msg;el('unlock').hidden=false;el('code').value=''}
async function openInvite(line){
  const value=(line||'').trim().split('#').pop();
  if(!/^[A-Za-z0-9_-]{43}$/.test(value))return ask('Mở liên kết mời của Thuận English hoặc dán liên kết vào đây.');
  el('unlock').hidden=true;el('status').textContent='Đang mở bài học…';
  try{
    const raw=Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0));
    key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
    const meta=await gunzip(await packed(first)).json();
    files=meta.index;
    try{localStorage.setItem(store,value)}catch{}
    if(location.hash)history.replaceState(null,'',new URL('.',document.baseURI).pathname);
    for(const [text,lang,path] of meta.sounds)audio.set(lang+'|'+normal(text),path);
    await Promise.all(Object.keys(files).filter(n=>n.startsWith('road-signs/')).map(async n=>{
      images.set(n,URL.createObjectURL(new Blob([await extract(n)],{type:'image/png'})));
    }));
    const tag=document.createElement('script');
    tag.src=URL.createObjectURL(new Blob([meta.code],{type:'text/javascript'}));
    tag.onload=()=>{
      URL.revokeObjectURL(tag.src);
      el('invite').remove();document.body.classList.remove('pending');
      el('hint').hidden=!!navigator.standalone||matchMedia('(display-mode: standalone)').matches||get('te.hide')==='1';
    };
    tag.onerror=()=>ask('Không mở được ứng dụng. Mở lại liên kết trong Safari.');
    document.body.append(tag);
  }catch(e){
    ask(e.name==='OperationError'?'Liên kết không hợp lệ. Hãy dùng liên kết mời mới.':'Chưa tải được bài học. Mở lại liên kết bằng Safari khi có mạng.');
  }
}
el('unlock').onsubmit=e=>{e.preventDefault();openInvite(el('code').value)};
openInvite(location.hash||get(store));
})();
