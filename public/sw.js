const NAME='mordrix-v46-complete-bestiary';
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(NAME);
 const r=await fetch('./');const html=await r.clone().text();await c.put('./',r);
 const files=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]).filter(x=>x.startsWith('./'));
 const manifest=await fetch('./art/manifest.json');if(!manifest.ok)throw Error('Missing bundled art manifest');
 const entries=await manifest.clone().json();await c.put('./art/manifest.json',manifest);
 await c.addAll([...new Set([...files,'./icon.svg','./manifest.webmanifest',...Object.values(entries.entries).map(x=>'./'+x.path)])]);
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;e.respondWith((async()=>{const c=await caches.open(NAME);try{const r=await fetch(e.request);if(r.status===200&&!e.request.headers.has('range'))await c.put(e.request,r.clone());return r}catch{return await c.match(e.request)||(e.request.mode==='navigate'?await c.match('./'):undefined)||Response.error()}})())});
