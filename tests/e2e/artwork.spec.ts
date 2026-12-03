import {audioKeys} from '../../packages/presentation/sound-synthesis.ts';
import {test,expect} from '@playwright/test';
import {start,policy,legal,transition,dungeonPolicy} from '../../packages/engine/index.ts';
import {isolatedOrigin} from './isolated-origin.ts';
test('bundled artwork loads on actual meshes and every bundled illustration decodes',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL mesh validation on desktop and mobile Chromium');
 const initial=start(42,16);
 await page.goto('/?rules=16&renderDiagnostics=1');const canvas=page.locator('canvas[data-renderer="three-webgl"]');
 await expect(canvas).toHaveAttribute('data-artwork-count',String(initial.ring.length),{timeout:30000});
 await expect(page.locator('img[data-relic-art="emberlight"]')).toHaveAttribute("src",/art\/painted\/relics\/emberlight\.webp/);
 const decoded=await page.evaluate(async()=>{
  const manifest=await (await fetch('./art/manifest.json')).json();
  const paths=Object.values(manifest.entries).filter((x:any)=>/\.(svg|webp)$/.test(x.path)) as {path:string;width?:number;height?:number}[];
  const results:boolean[]=[];for(let i=0;i<paths.length;i+=12)results.push(...await Promise.all(paths.slice(i,i+12).map(async entry=>{const image=new Image();image.src='./'+entry.path;try{await image.decode();return image.naturalWidth===(entry.width??384)&&image.naturalHeight===(entry.height??384)}catch{return false}})));
  return {count:paths.length,valid:results.filter(Boolean).length,painted:paths.filter(p=>p.path.includes('/painted/')).length};
 });
 expect(decoded.count).toBeGreaterThanOrEqual(296);expect(decoded.painted).toBeGreaterThanOrEqual(209);expect(decoded.valid).toBe(decoded.count);
});
test('new art and audio remain available after actual offline reload',async({page})=>{
 test.setTimeout(120000); // expanded catalogue: offline cache + decode, including Windows software runners
 const {origin,stop,failures}=await isolatedOrigin({failOnce:'/art/enemies/dusk-oracle.svg'});
 await page.addInitScript(()=>{const start=AudioBufferSourceNode.prototype.start;(window as unknown as {offlineAudioStarts:number}).offlineAudioStarts=0;AudioBufferSourceNode.prototype.start=function(...args:Parameters<typeof start>){start.apply(this,args);(window as unknown as {offlineAudioStarts:number}).offlineAudioStarts++}});
 try{
  await page.goto(origin+'?rules=16');
  await page.getByRole('button',{name:/Settings/}).first().click();
  await page.getByLabel('Disable 3D').check();
  await page.getByLabel('Sound effects',{exact:true}).check();
  await page.getByRole('slider',{name:'Effects volume'}).fill('0.25');
  await page.getByRole('button',{name:'Preview audio'}).click();
  await page.getByRole('button',{name:'Close settings'}).click();
  await expect.poll(()=>page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return r?.active?.state??r?.installing?.state??'not registered'}),{timeout:90000,message:'Offline worker must finish precaching and activate'}).toBe('activated');
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  expect(failures()).toBe(1);
  await stop();
  await expect(fetch(origin,{cache:'no-store'})).rejects.toThrow();
  await page.reload();
  await expect(page.locator('img[data-relic-art="emberlight"]')).toBeVisible();
  const offline=await page.evaluate(async()=>{
   const image=new Image();image.src='./art/enemies/dusk-oracle.svg';await image.decode();
   const manifest=await (await fetch('./art/manifest.json')).json();
   const paths=Object.values(manifest.entries).filter((e:any)=>e.path.endsWith('.webp')) as {path:string;width?:number;height?:number}[];
   const painted:boolean[]=[];for(let i=0;i<paths.length;i+=12){painted.push(...await Promise.all(paths.slice(i,i+12).map(async p=>{const im=new Image();im.src='./'+p.path;await im.decode();return im.naturalWidth===(p.width??384)&&im.naturalHeight===(p.height??384)})));}
   return {cues:manifest.audioCues,art:image.naturalWidth,painted:painted.every(Boolean)};
  });
  expect(offline).toEqual({cues:audioKeys,art:384,painted:true});
  await page.getByRole('button',{name:/Settings/}).first().click();
  await expect(page.getByLabel('Sound effects',{exact:true})).toBeChecked();
  await expect(page.getByRole('slider',{name:'Effects volume'})).toHaveValue('0.25');
  await page.getByRole('button',{name:'Preview audio'}).click();
  await expect.poll(()=>page.evaluate(()=>(window as unknown as {offlineAudioStarts:number}).offlineAudioStarts)).toBeGreaterThan(0);
  await page.getByLabel('Disable 3D').check();await page.getByRole('button',{name:'Close settings'}).click();
  const initial=start(42,16),open=policy(initial);
  await page.getByRole('button',{name:/^Open reward/}).click();
  const opened=transition(initial,open).state,choose=legal(opened).find(c=>c.action==='reward-choose')!;
  const dialog=page.getByRole('dialog',{name:'Stray Relic'});await expect(dialog.locator('img[data-relic-art]')).toBeVisible();
  await dialog.locator('[data-offer]').click();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v16')!))).toEqual(JSON.parse(JSON.stringify(transition(opened,choose).state)));
 }finally{await stop()}
});
test('missing art keeps the card and equipment usable',async({page})=>{
 await page.route('**/art/relics/emberlight.svg',route=>route.abort());
 await page.route('**/art/painted/relics/emberlight.webp',route=>route.abort());
 await page.route('**/art/rendered/relics/emberlight.webp',route=>route.abort());
 await page.goto('/?rules=16');
 await expect(page.getByRole('button',{name:/^Light: Ember Lantern/})).toBeVisible();
 await expect(page.getByRole('button',{name:/^Light: Ember Lantern/}).locator('svg.artifact-art')).toBeVisible();
 await page.getByRole('button',{name:/Settings/}).first().click();
 await page.getByLabel('Disable 3D').check();await page.getByRole('button',{name:'Close settings'}).click();
 await page.getByRole('button',{name:/^Open reward/}).click();
 await expect(page.getByRole('dialog',{name:'Stray Relic'})).toBeVisible();
});

test('effects and loop actually decode and start only after user audio activation',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Web Audio start instrumentation');
 await page.addInitScript(()=>{
  const original=AudioBufferSourceNode.prototype.start;
  const originalStop=AudioBufferSourceNode.prototype.stop;
  const audioLog:{started:boolean;loop:boolean}[]=[];
  (window as unknown as {mordrixAudioLog:typeof audioLog}).mordrixAudioLog=audioLog;
  AudioBufferSourceNode.prototype.start=function(...args:Parameters<typeof original>){original.apply(this,args);audioLog.push({started:true,loop:this.loop})};
  AudioBufferSourceNode.prototype.stop=function(...args:Parameters<typeof originalStop>){originalStop.apply(this,args);audioLog.push({started:false,loop:this.loop})};
 });
 await page.goto('/?rules=16');
 const log=()=>page.evaluate(()=>(window as unknown as {mordrixAudioLog:{started:boolean;loop:boolean}[]}).mordrixAudioLog);
 expect(await log()).toEqual([]);
 await page.getByRole('button',{name:/Settings/}).first().click();
 await page.getByLabel('Sound effects',{exact:true}).check();
 await page.getByRole('button',{name:'Preview audio'}).click();
 await expect.poll(async()=>(await log()).some(x=>x.started&&!x.loop)).toBe(true);
 await page.getByLabel('Ambient sound',{exact:true}).check();
 await expect.poll(async()=>(await log()).some(x=>x.started&&x.loop)).toBe(true);
 await page.getByLabel('Ambient sound',{exact:true}).uncheck();
 await expect.poll(async()=>(await log()).some(x=>!x.started&&x.loop)).toBe(true);
});
test.describe('painted asset network fallback',()=>{
 test.use({serviceWorkers:'block'});
 test('painted relics appear on both illustrated offers and equipped slot; fallback preserves play',async({page})=>{
 const s=start(2,19),opened=transition(s,policy(s)).state;
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v19'))localStorage.setItem('mordrix-save-v19',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(opened));
 await page.goto('/?rules=19');
 const dialog=page.locator('.reward-scene');await expect(dialog).toBeVisible();
 await expect(dialog.locator('.offer-illustration img[src*="/painted/"]')).toHaveCount(2);
 const cmd=legal(opened).find(c=>c.action==='reward-choose'&&c.offer===opened.reward!.offers[0].id)!;
 await dialog.locator('[data-offer]').first().click();
 await expect(page.locator('.inventory-bar img[data-relic-art="rapier"]')).toHaveAttribute('src',/painted\/relics\/rapier\.webp/);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v19')!))).toEqual(JSON.parse(JSON.stringify(transition(opened,cmd).state)));
 await page.route('**/art/painted/relics/rapier.webp',route=>route.abort());await page.reload();
 await expect(page.locator('.inventory-bar img[data-relic-art="rapier"]')).toHaveAttribute('src',/art\/relics\/rapier\.svg/);
});
});

test.describe('breed-specific artwork',()=>{
 test.use({serviceWorkers:'block'});
 test('current breed portrait is inspected and falls back to base family without mutation',async({page})=>{
  const s=start(1,19),idx=s.ring.findIndex(c=>c.breed==='hound');
  await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v19'))localStorage.setItem('mordrix-save-v19',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(s));
  await page.goto('/?rules=19');
  await page.locator('.ringlist button').nth(idx).click();
  await page.getByRole('button',{name:'Inspect card',exact:true}).click();
  const dialog=page.locator('.inspect-scene');
  await expect(dialog.locator('.inspect-portrait img')).toHaveAttribute('src',/painted\/breeds\/hound\.webp/);
  await page.keyboard.press('Escape');
  await page.route('**/art/painted/breeds/hound.webp',route=>route.abort());
  await page.reload();
  await page.locator('.ringlist button').nth(idx).click();
  await page.getByRole('button',{name:'Inspect card',exact:true}).click();
  await expect(dialog.locator('.inspect-portrait img')).toHaveAttribute('src',/painted\/enemies\/grave-hound\.webp/);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v19')!))).toEqual(JSON.parse(JSON.stringify(s)));
 });
 test('3D ring requests the distinct portrait',async({page},info)=>{
  test.skip(!['chromium','mobile'].includes(info.project.name),'Supported WebGL profiles');
  const s=start(1,19);
  await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v19',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(s));
  const portrait=page.waitForResponse(r=>r.url().endsWith('/art/painted/breeds/hound.webp')&&r.ok(),{timeout:20000});
  await page.goto('/?rules=19&renderDiagnostics=1');
  await portrait;
  await expect(page.locator('canvas[data-renderer="three-webgl"]')).toBeVisible();
 });
});

test('painted encounters and side-route inspection are informative and read-only',async({page})=>{
 const s=start(1,19),idx=s.ring.findIndex(c=>c.kind==='exit'&&c.ref!==undefined),gate=s.ring[idx];
 expect(gate).toBeDefined();
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v19',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(s));
 await page.goto('/?rules=19');
 await page.locator('.ringlist button').nth(idx).click();
 await page.getByRole('button',{name:'Inspect card',exact:true}).click();
 const dialog=page.locator('.inspect-scene');
 await expect(dialog.locator('.inspect-portrait img')).toHaveAttribute('src',/painted\/encounters\/exit\.webp/);
 await expect(dialog.locator('.inspect-special-mark')).toBeVisible();
 await expect(dialog.locator('.inspect-intent')).not.toBeEmpty();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v19')!))).toEqual(JSON.parse(JSON.stringify(s)));
});

test('flat startup defers the renderer and the precached renderer opens for the first time offline',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL renderer verification');
 test.setTimeout(120000);
 const {origin,stop}=await isolatedOrigin();
 try{
  await page.addInitScript(()=>{if(!localStorage.getItem('mordrix-display-v1'))localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,reduced:true,large:false}))});
  await page.goto(origin+'?rules=30&renderDiagnostics=1');
  await expect(page.locator('main')).toHaveClass(/flat-mode/);
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  const cached=await page.evaluate(async()=>{const names=await caches.keys();const cache=await caches.open(names.find(n=>n.startsWith('mordrix-v65-'))!);return (await cache.keys()).some(r=>/\/assets\/Ring-.*\.js$/.test(r.url))});
  expect(cached).toBe(true);
  // Worker precaches bytes but the document must not request/execute the renderer.
  expect(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>/\/assets\/Ring-.*\.js$/.test(e.name)))).toBe(false);
  await stop();await page.reload();
  await page.getByRole('button',{name:/Settings/}).first().click();
  await page.getByLabel('Disable 3D').uncheck();
  await page.getByRole('button',{name:'Close settings'}).click();
  const canvas=page.locator('canvas[data-renderer="three-webgl"]');
  await expect(canvas).toBeVisible({timeout:30000});
  await expect(canvas).toHaveAttribute('data-environment-ready','true',{timeout:30000});
  await expect.poll(async()=>Number(await canvas.getAttribute('data-artwork-count'))).toBeGreaterThan(0);
 }finally{await stop()}
});

test('current veiled cards do not request concealed artwork and the decoded image cache stays bounded',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL artwork diagnostics');
 let s=start(1,30);for(let i=0;i<434;i++)s=transition(s,dungeonPolicy(s)).state;
 expect(s.ring.find(c=>c.id==='v26-3')?.obscured).toBe(true);
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v30',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(s));
 const requests:string[]=[];page.on('request',r=>{if(r.resourceType()==='image')requests.push(r.url())});
 await page.goto('/?renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');
 await expect(canvas).toHaveAttribute('data-artwork-count',String(s.ring.filter(c=>!c.obscured).length),{timeout:30000});
 await expect(canvas).toHaveAttribute('data-decoded-image-bytes',/^[0-9]+$/);
 expect(Number(await canvas.getAttribute('data-decoded-image-bytes'))).toBeLessThanOrEqual(16*1024*1024);
 expect(Number(await canvas.getAttribute('data-image-load-peak'))).toBeLessThanOrEqual(6);
 expect(requests.some(url=>url.includes('/breeds/phaser.webp'))).toBe(false);
});
