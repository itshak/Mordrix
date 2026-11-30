import {test,expect} from '@playwright/test';
import {mkdirSync,writeFileSync,readdirSync,readFileSync,statSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import {start,policy,transition,legal} from '../../packages/engine/index.ts';
const quant=(values:number[])=>{const a=[...values].sort((x,y)=>x-y);return {samples:values,p50:a[Math.floor(a.length/2)],p95:a[Math.ceil(a.length*.95)-1]}};
test('asset-backed campaign production measurements',async({page,browser},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Instrumented WebGL asset-backed workload');
 test.setTimeout(240000);
 const startup:number[]=[],interaction:number[]=[],frames:number[]=[],textures:number[]=[],geometries:number[]=[],canvases:number[]=[],calls:number[]=[];
 for(let i=0;i<6;i++){
  const t=performance.now();await page.goto('/?rules=16&renderDiagnostics=1');
  const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute('data-artwork-count',String(start(42,16).ring.length),{timeout:30000});
  if(i)startup.push(performance.now()-t);
  await page.getByRole('button',{name:/Settings/}).first().click();await page.getByLabel('Run seed').fill('42');
  await page.getByRole('button',{name:'New run',exact:true}).click();
  if(await page.getByRole('button',{name:'Show detailed action controls'}).count())await page.getByRole('button',{name:'Show detailed action controls'}).click();
  const tick=performance.now();await page.getByRole('button',{name:/^Open reward/}).click();
  await page.getByRole('dialog',{name:'Stray Relic'}).locator('[data-offer]').click();
  await expect(canvas).toHaveAttribute('data-rendered-turn','1',{timeout:30000});
  if(i)interaction.push(performance.now()-tick);
  const f=await page.evaluate(()=>new Promise<number[]>(resolve=>{let prior=performance.now();const a:number[]=[];function frame(t:number){a.push(t-prior);prior=t;if(a.length<20)requestAnimationFrame(frame);else resolve(a.slice(1))}requestAnimationFrame(frame)}));
  if(i)frames.push(...f);
  await expect.poll(async()=>Number(await canvas.getAttribute('data-textures')??0)).toBeGreaterThan(0);
  textures.push(Number(await canvas.getAttribute('data-textures')));geometries.push(Number(await canvas.getAttribute('data-geometries')));calls.push(Number(await canvas.getAttribute('data-draw-calls')));canvases.push(await page.locator('canvas').count());
  await page.getByRole('button',{name:'Close detailed action controls'}).click();
  await page.getByRole('button',{name:/Settings/}).first().click();await page.getByRole('button',{name:'New run',exact:true}).click();
 }
 const bundle=readdirSync('dist/assets').map(f=>readFileSync('dist/assets/'+f));
 const manifest=JSON.parse(readFileSync('dist/art/manifest.json','utf8')) as {entries:Record<string,{path:string}>};
 const assetBytes=Object.values(manifest.entries).reduce((n,e)=>n+statSync('dist/'+e.path).size,0);
 const report={version:2,workload:'asset-backed-browser-v1',rules:16,commit:process.env.GITHUB_SHA??'local',os:process.platform,cpu:os.cpus()[0]?.model,browser:browser.version(),profile:info.project.name,seed:42,startup:quant(startup),interaction:quant(interaction),frames:quant(frames),textures,geometries,canvases,calls,assets:{count:Object.keys(manifest.entries).length,bytes:assetBytes},bundle:{raw:bundle.reduce((s,b)=>s+b.length,0),gzip:bundle.reduce((s,b)=>s+gzipSync(b).length,0)},rendering:'virtual/software GPU; not physical certification'};
 mkdirSync('reports',{recursive:true});writeFileSync('reports/asset-browser-'+info.project.name+'.json',JSON.stringify(report,null,2));
 expect(Math.max(...canvases)).toBe(1);expect(report.bundle.gzip).toBeLessThan(600000);expect(assetBytes).toBeLessThanOrEqual(7500000);
 const budgets=JSON.parse(readFileSync('dist/art/manifest.json','utf8')).budgets;expect(budgets.coreBytes).toBeLessThan(6000000);expect(budgets.supplementalBytes).toBeLessThanOrEqual(1500000);expect(assetBytes).toBe(budgets.coreBytes+budgets.supplementalBytes);
 expect(textures.at(-1)!).toBeLessThanOrEqual(Math.max(...textures.slice(0,3))+4);expect(geometries.at(-1)!).toBeLessThanOrEqual(Math.max(...geometries.slice(0,3))+4);
});


test('default rules 20 production measurements',async({page,browser},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Instrumented WebGL asset-backed workload');
 test.setTimeout(240000);
 const initial=start(1,20),open=policy(initial),opened=transition(initial,open).state;
 const choose=legal(opened).find(c=>c.action==='reward-choose')!,expected=transition(opened,choose).state;
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(initial));
 const startup:number[]=[],interaction:number[]=[],frames:number[]=[],textures:number[]=[],geometries:number[]=[],calls:number[]=[];
 for(let i=0;i<6;i++){
  const begin=performance.now();await page.goto('/?rules=20&renderDiagnostics=1');
  const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute('data-artwork-count',String(initial.ring.length),{timeout:30000});if(i)startup.push(performance.now()-begin);
  await page.getByRole('button',{name:'Show detailed action controls'}).click();
  const list=page.locator('.encounter-list');if(!(await list.getAttribute('open')!==null))await list.locator('summary').click();
  await list.locator('.ringlist button').nth(initial.ring.findIndex(c=>c.id===open.id)).click();
  const tick=performance.now();
  await page.getByRole('button',{name:/^Open reward/}).first().click();
  const dialog=page.locator('.reward-scene');await expect(dialog).toBeVisible();
  await dialog.locator('[data-offer="'+choose.offer+'"]').click();await expect(dialog).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!)),{timeout:30000}).toEqual(JSON.parse(JSON.stringify(expected)));
  await expect(canvas).toHaveAttribute('data-artwork-count',String(expected.ring.length),{timeout:30000});
  if(i)interaction.push(performance.now()-tick);
  const f=await page.evaluate(()=>new Promise<number[]>(resolve=>{let prior=performance.now();const a:number[]=[];function frame(t:number){a.push(t-prior);prior=t;if(a.length<20)requestAnimationFrame(frame);else resolve(a.slice(1))}requestAnimationFrame(frame)}));if(i)frames.push(...f);
  await expect.poll(async()=>Number(await canvas.getAttribute('data-textures')??0)).toBeGreaterThan(0);
  textures.push(Number(await canvas.getAttribute('data-textures')));geometries.push(Number(await canvas.getAttribute('data-geometries')));calls.push(Number(await canvas.getAttribute('data-draw-calls')));
  expect(await page.locator('canvas').count()).toBe(1);
 }
 const bundle=readdirSync('dist/assets').map(f=>readFileSync('dist/assets/'+f));
 const assetBytes=Object.values(JSON.parse(readFileSync('dist/art/manifest.json','utf8')).entries as Record<string,{path:string}>).reduce((n,e)=>n+statSync('dist/'+e.path).size,0);
 const report={version:3,workload:'default-rules20-browser-v1',rules:20,commit:process.env.GITHUB_SHA??'local',os:process.platform,cpu:os.cpus()[0]?.model,browser:browser.version(),profile:info.project.name,seed:1,startup:quant(startup),interaction:quant(interaction),frames:quant(frames),textures,geometries,calls,assets:{bytes:assetBytes},bundle:{raw:bundle.reduce((s,b)=>s+b.length,0),gzip:bundle.reduce((s,b)=>s+gzipSync(b).length,0)},rendering:'virtual/software GPU; new baseline, not physical certification'};
 mkdirSync('reports',{recursive:true});writeFileSync('reports/default-browser-'+info.project.name+'.json',JSON.stringify(report,null,2));
 expect(report.bundle.gzip).toBeLessThan(600000);expect(assetBytes).toBeLessThanOrEqual(7500000);
 const budgets=JSON.parse(readFileSync('dist/art/manifest.json','utf8')).budgets;expect(budgets.coreBytes).toBeLessThan(6000000);expect(budgets.supplementalBytes).toBeLessThanOrEqual(1500000);expect(assetBytes).toBe(budgets.coreBytes+budgets.supplementalBytes);
 expect(textures.at(-1)!).toBeLessThanOrEqual(Math.max(...textures.slice(0,3))+4);expect(geometries.at(-1)!).toBeLessThanOrEqual(Math.max(...geometries.slice(0,3))+4);
});
