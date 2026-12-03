const NAME='mordrix-v65-__BUILD_ID__';
const BUILD_ASSETS=/*__BUILD_ASSETS__*/[];
// An individual transient fetch failure must not abandon the whole offline
// catalogue. Keep the concurrency bounded and fail installation if retries fail.
async function cacheAsset(cache,path){
 let error;
 for(let attempt=0;attempt<3;attempt++){
  try{
   const response=await fetch(path,{cache:'reload'});
   if(!response.ok)throw Error('HTTP '+response.status);
   await cache.put(path,response);return;
  }catch(cause){error=cause;if(attempt<2)await new Promise(resolve=>setTimeout(resolve,100*(attempt+1)))}
 }
 throw Error('Offline precache failed for '+path+': '+error);
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(NAME);
 const r=await fetch('./',{cache:'reload'});if(!r.ok)throw Error('Missing app shell');const html=await r.clone().text();await c.put('./',r);
 const files=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]).filter(x=>x.startsWith('./'));
 const manifest=await fetch('./art/manifest.json',{cache:'reload'});if(!manifest.ok)throw Error('Missing bundled art manifest');
 const entries=await manifest.clone().json();await c.put('./art/manifest.json',manifest);
 const paths=[...new Set([...files,...BUILD_ASSETS,'./icon.svg','./manifest.webmanifest',...Object.values(entries.entries).map(x=>'./'+x.path)])];
 for(let i=0;i<paths.length;i+=6)await Promise.all(paths.slice(i,i+6).map(path=>cacheAsset(c,path)));
 await self.skipWaiting();
})().catch(error=>{console.error('Mordrix offline installation failed',error);throw error})));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 for(const key of await caches.keys())if(key.startsWith('mordrix-v')&&key!==NAME)await caches.delete(key);
})()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==self.location.origin||e.request.headers.has('range'))return;
 e.respondWith((async()=>{
  const c=await caches.open(NAME);
  const immutable=e.request.mode!=='navigate'&&(url.pathname.includes('/art/')||url.pathname.includes('/assets/'));
  if(immutable){const cached=await c.match(e.request);if(cached)return cached;}
  try{const r=await fetch(e.request);if(r.status===200)await c.put(e.request,r.clone());return r}
  catch{return await c.match(e.request)||(e.request.mode==='navigate'?await c.match('./'):undefined)||Response.error()}
 })());
});
