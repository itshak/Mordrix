import {test,expect,type Page} from '@playwright/test';
async function openSettings(page:Page){const toggle=page.getByRole('button',{name:'Settings',exact:false}).filter({hasNotText:'Close'});if(await page.locator('#game-settings').count()===0)await toggle.first().click()}

import {mkdirSync,writeFileSync} from 'node:fs';import os from 'node:os';import {readdirSync,readFileSync} from 'node:fs';import {gzipSync} from 'node:zlib';
test('production measurements',async({page,browser},info)=>{test.setTimeout(180000);const startup:number[]=[],interaction:number[]=[],panel:number[]=[],equip:number[]=[],feedback:number[]=[],frames:number[]=[],canvases:number[]=[];for(let i=0;i<7;i++){let t=Date.now();await page.goto('/?rules=6');await page.getByRole('heading',{name:'MORDRIX'}).waitFor();if(i>0)startup.push(Date.now()-t);await openSettings(page);await page.getByRole('button',{name:'New run'}).click();t=Date.now();await page.getByRole('button',{name:'Show detailed action controls'}).click();const panelDone=Date.now();await page.getByRole('button',{name:/^equip /i}).click();const equipDone=Date.now();await expect(page.getByText('THE RING · TURN 1',{exact:true})).toBeVisible();const turnDone=Date.now();if(i>0){interaction.push(turnDone-t);panel.push(panelDone-t);equip.push(equipDone-panelDone);feedback.push(turnDone-equipDone)}const f=await page.evaluate(()=>new Promise<number[]>(resolve=>{const samples:number[]=[];let prior=performance.now();function frame(t:number){samples.push(t-prior);prior=t;if(samples.length<20)requestAnimationFrame(frame);else resolve(samples.slice(1))}requestAnimationFrame(frame)}));if(i>0)frames.push(...f);canvases.push(await page.locator('canvas').count())}const bundle=readdirSync('dist/assets').map(f=>readFileSync('dist/assets/'+f));const quant=(values:number[])=>{const a=[...values].sort((x,y)=>x-y);return {samples:values,p50:a[Math.floor(a.length/2)],p95:a[Math.ceil(a.length*.95)-1]}};const report={version:1,commit:process.env.GITHUB_SHA??'local',os:process.platform,cpu:os.cpus()[0]?.model,browser:browser.version(),profile:info.project.name,seed:42,rendering:'hosted or virtual GPU; not physical certification',startup:quant(startup),interaction:quant(interaction),phases:{panel:quant(panel),equip:quant(equip),feedback:quant(feedback)},frames:quant(frames),canvases,bundle:{raw:bundle.reduce((s,b)=>s+b.length,0),gzip:bundle.reduce((s,b)=>s+gzipSync(b).length,0)}};mkdirSync('reports',{recursive:true});writeFileSync('reports/browser-'+info.project.name+'.json',JSON.stringify(report,null,2));expect(Math.max(...canvases)).toBeLessThanOrEqual(1);expect(report.bundle.gzip).toBeLessThan(600000)});

test('static dungeon draw-call budget in the real WebGL renderer',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Draw-call instrumentation on the existing required Chromium WebGL profiles');
 const {start,legal,neighbors,transition,dungeonPolicy}=await import('../../packages/engine/index.ts');
 let seeded=start(1,20);for(let i=0;i<10&&!legal(seeded).some(c=>c.action==='attack');i++)seeded=transition(seeded,dungeonPolicy(seeded)).state;
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(seeded));
 await page.goto('/?rules=20&renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');
 await expect(canvas).toBeVisible();
 await expect.poll(async()=>Number(await canvas.getAttribute('data-draw-calls')??0)).toBeGreaterThan(0);
 const calls=Number(await canvas.getAttribute('data-draw-calls'));
 const triangles=Number(await canvas.getAttribute('data-triangles'));
 expect(calls).toBeLessThanOrEqual(45);
 expect(triangles).toBeGreaterThan(1000);
 if(info.project.name==='mobile'){
  const ratio=await canvas.evaluate((el:HTMLCanvasElement)=>el.width/el.getBoundingClientRect().width);
  expect(ratio).toBeLessThanOrEqual(1.01);
 }
 mkdirSync('reports',{recursive:true});
 writeFileSync('reports/draw-calls-'+info.project.name+'.json',JSON.stringify({commit:process.env.GITHUB_SHA??'local',profile:info.project.name,calls,triangles,viewport:page.viewportSize()},null,2));
});

test('stationary dungeon stops drawing and interaction wakes the renderer',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Actual WebGL renderer gate on required Chromium profiles');
 const {start,legal,neighbors,transition,dungeonPolicy}=await import('../../packages/engine/index.ts');
 let seeded=start(1,20);for(let i=0;i<10&&!legal(seeded).some(c=>c.action==='attack');i++)seeded=transition(seeded,dungeonPolicy(seeded)).state;
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(seeded));
 // Simulate a slow background asset on a fresh browser context. No
 // change to measured idle interval or zero-extra-frame requirement.
 await page.route('**/art/rendered/scenes/ashen.webp',async route=>{await new Promise(resolve=>setTimeout(resolve,1500));await route.continue()});
 await page.goto('/?rules=20&renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');
 await expect(canvas).toBeVisible();
 const count=async()=>Number(await canvas.getAttribute('data-render-frames')??0);
 await expect.poll(count).toBeGreaterThan(0);
 // Initial texture uploads can invalidate the demand-rendered scene even
 // without user input. Require the actual rendered artwork and environment
 // before measuring a DOM-only interaction, not just an arbitrary delay.
 await expect(canvas).toHaveAttribute('data-artwork-count',String(seeded.ring.length),{timeout:30000});
 await expect(canvas).toHaveAttribute('data-environment-ready','true',{timeout:30000});
 // Wait for initial springs to settle, then require a genuinely idle interval.
 await expect.poll(async()=>{const before=await count();await page.waitForTimeout(1100);return (await count())-before},{timeout:15000}).toBe(0);
 const idle=await count();
 await page.getByRole('button',{name:'Show detailed action controls'}).click();
 // DOM-only panel updates must not invalidate the stationary WebGL scene.
 await page.waitForTimeout(1100);
 expect(await count()).toBe(idle);
 // Select the exact legal attack target from the seeded state, then commit a real turn.
 const attack=legal(seeded).find(c=>c.action==='attack')!;
 const targetIndex=neighbors(seeded).findIndex(c=>c.id===attack.id);
 expect(targetIndex).toBeGreaterThanOrEqual(0);
 await page.locator('.neighbors button').nth(targetIndex).click();
 await page.getByRole('button',{name:/^attack /i}).click();
 await expect(page.getByText('THE RING · TURN '+(seeded.turn+1),{exact:true})).toBeVisible();
 await expect.poll(count).toBeGreaterThan(idle);
 await expect.poll(async()=>{const before=await count();await page.waitForTimeout(1100);return (await count())-before},{timeout:15000}).toBe(0);
 mkdirSync('reports',{recursive:true});writeFileSync('reports/demand-rendering-'+info.project.name+'.json',JSON.stringify({profile:info.project.name,idleFramesPer1100ms:0,initialFrames:idle,afterInteraction:await count()},null,2));
});
