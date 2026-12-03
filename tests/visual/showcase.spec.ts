import {CURRENT_RULES} from '../../packages/engine/release.ts';
import {test,expect,type Page} from '@playwright/test';
import {start,transition,dungeonPolicy,legal,type State} from '../../packages/engine/index.ts';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
function walk(seed:number,steps:number,ending:'dawn'|'dusk'='dawn',rules:State['rules']=20){
 let s=start(seed,rules);
 for(let i=0;i<steps&&s.status==='playing';i++){const r=transition(s,dungeonPolicy(s,false,ending));if(!r.accepted)throw Error('Fixture policy rejected at '+i);s=r.state}
 return s;
}
function fuseLesson(){
 let s=start(1,CURRENT_RULES);s=transition(s,{id:s.ring[0].id,action:'reward-open'}).state;
 s=transition(s,legal(s).find(c=>c.action==='reward-choose')!).state;
 return transition(s,legal(s).find(c=>c.action==='pass'&&c.id==='v0-4')!).state;
}
function routeLesson(){
 let s=start(1,26);
 for(let i=0;i<93;i++)s=transition(s,dungeonPolicy(s,true)).state;
 return s;
}
function finaleLesson(ending:'dawn'|'dusk'){
 let s=start(1,CURRENT_RULES);
 for(let i=0;i<500&&s.status==='playing'&&s.campaign!.visit.type!==ending;i++)s=transition(s,dungeonPolicy(s,false,ending)).state;
 if(s.campaign!.visit.type!==ending)throw Error('Finale fixture unreachable');
 return s;
}
function sideRoom(seed:number,steps:number){
 let s=start(seed,CURRENT_RULES);
 for(let i=0;i<steps;i++)s=transition(s,dungeonPolicy(s,true)).state;
 return s;
}
const fixtures=[
 {name:'01-opening-ring',state:walk(1,0),kind:'ring'},
 {name:'10-gradual-opening',state:start(1,CURRENT_RULES),kind:'ring'},
 {name:'12-fuse-escape',state:fuseLesson(),kind:'ring'},
 {name:'13-route-choice',state:routeLesson(),kind:'route'},
 {name:'14-dawn-counterplay',state:finaleLesson('dawn'),kind:'ring'},
 {name:'15-dusk-counterplay',state:finaleLesson('dusk'),kind:'ring'},
 {name:'16-current-legendary',state:walk(1,328,'dawn',CURRENT_RULES),kind:'reward'},
 {name:'17-current-victory',state:walk(3,900,'dawn',CURRENT_RULES),kind:'summary'},
 {name:'18-current-defeat',state:walk(2,900,'dawn',CURRENT_RULES),kind:'summary'},
 {name:'19-refuge-lighting',state:sideRoom(2,19),kind:'ring'},
 {name:'20-trial-lighting',state:sideRoom(1,108),kind:'ring'},
 {name:'11-starter-weapon-choice',state:transition(start(1,CURRENT_RULES),{id:start(1,CURRENT_RULES).ring[0].id,action:'reward-open'}).state,kind:'reward'},
 {name:'02-first-reward',state:walk(1,1),kind:'reward'},
 {name:'03-tactical-ring',state:walk(1,80),kind:'ring'},
 {name:'04-legendary-merchant',state:walk(1,272),kind:'reward'},
 {name:'05-dawn-arena',state:walk(3668339987,357,'dawn'),kind:'ring'},
 {name:'06-dusk-arena',state:walk(3668339987,371,'dusk'),kind:'ring'},
 {name:'07-victory',state:walk(1,1000),kind:'summary'},
 {name:'08-defeat',state:walk(2,1000),kind:'summary'},
 {name:'09-enemy-inspection',state:walk(1,80),kind:'inspect'},
] as const;
async function visibleArt(page:Page){
 await expect.poll(()=>page.evaluate(()=>Array.from(document.querySelectorAll('img.artifact-art,.summary-portrait,.inspect-portrait img')).filter(el=>el.getBoundingClientRect().width>0).every(el=>(el as HTMLImageElement).complete&&(el as HTMLImageElement).naturalWidth>0)),{timeout:20000}).toBe(true);
}
for(const fixture of fixtures)test(fixture.name,async({page},info)=>{
 // Compact viewport is a stress case, not a second copy of the full gallery.
 test.skip(info.project.name==='compact'&&!['10-gradual-opening','16-current-legendary','17-current-victory','18-current-defeat'].includes(fixture.name));
 const state:State=fixture.state;
 if(fixture.kind==='summary')expect(state.status).toBe(fixture.name.includes('victory')?'won':'lost');
 if(fixture.kind==='reward')expect(state.reward&&!state.reward.closed).toBeTruthy();
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v'+JSON.parse(raw).rules,raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:false}));localStorage.setItem('mordrix-audio-v1',JSON.stringify({effects:false,ambience:false,effectsVolume:.65,ambienceVolume:.28}))},JSON.stringify(state));
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('/?rules='+fixture.state.rules+'&renderDiagnostics=1');
 if(fixture.kind==='ring'||fixture.kind==='inspect'||fixture.kind==='route'){
  const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute('data-artwork-count',String(state.ring.length),{timeout:30000});
  await expect(canvas).toHaveAttribute('data-environment-ready','true',{timeout:30000});
 }
 if(fixture.kind==='route'){
  await page.getByRole('button',{name:'Show detailed action controls'}).click();
  const list=page.locator('.encounter-list');if(await list.getAttribute('open')===null)await list.locator('summary').click();
  await list.locator('.ringlist button').nth(state.ring.findIndex(c=>c.id==='v7-16')).click();
  await page.getByRole('button',{name:'Hide detailed action controls'}).click();
  await expect(page.locator('[data-route-kind=combat]')).toBeVisible();
 }
 if(fixture.kind==='inspect'){
  await page.getByRole('button',{name:'Show detailed action controls'}).click();
  const list=page.locator('.encounter-list');if(await list.getAttribute('open')===null)await list.locator('summary').click();
  await list.locator('.ringlist button').nth(state.ring.findIndex(c=>c.kind==='enemy'&&!c.obscured)).click();
  await page.getByRole('button',{name:'Inspect card',exact:true}).click();
  await expect(page.locator('.inspect-scene')).toBeVisible();
  const forecast=page.locator('.forecast-explanation').first();
  if(await forecast.count()){await expect(forecast).not.toHaveAttribute('open','');await forecast.locator('summary').click();await expect(forecast.locator('small')).toBeVisible();await forecast.locator('summary').click();}
 }
 if(fixture.kind==='reward'){
  const dialog=page.locator('.reward-scene');await expect(dialog).toBeVisible();
  await expect(dialog.locator('.offer-illustration img')).toHaveCount(state.reward!.offers.length);
  await expect(dialog.locator('[data-offer]')).toHaveCount(state.reward!.offers.length);
 }
 if(fixture.kind==='summary'){
  await expect(page.locator('.run-summary')).toBeVisible();
  await expect(page.locator('.summary-portrait')).toBeVisible();
  if(fixture.name==='08-defeat')await expect(page.locator('.summary-portrait')).toHaveAttribute('src',/grave-hound\.webp$/);
 }
 await visibleArt(page);
 // Wait for finite motion and the initial camera/texture update, not an
 // arbitrarily selected blank or transition frame. Screenshots use CSS pixels.
 await page.waitForTimeout(1400);
 const output=join('reports','visual',info.project.name);await mkdir(output,{recursive:true});
 const diagnostics=await page.evaluate(()=>{
  const rect=(el:Element)=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}};
  const selectors=['.arena','.canvas-stage','.arena-preview','.hud','.stat-strip','.inventory-bar','.move.left','.move.right','.reward-scene','.reward-offers','.offer-card','.scene-inventory','.summary-header','.summary-overview','.inspect-scene'];
  return {viewport:{width:innerWidth,height:innerHeight},document:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight},boxes:selectors.flatMap(selector=>Array.from(document.querySelectorAll(selector)).filter(el=>el.getBoundingClientRect().width>0).map(el=>({selector,...rect(el)}))),renderer:document.querySelector('canvas')?.dataset?{...document.querySelector('canvas')!.dataset}:null};
 });
 await page.screenshot({path:join(output,fixture.name+'.png'),scale:'css',animations:'disabled'});
 await writeFile(join(output,fixture.name+'.json'),JSON.stringify({scene:fixture.name,rules:state.rules,seed:state.seed,turn:state.turn,status:state.status,visit:state.campaign?.visit.type,actions:state.log.length,...diagnostics},null,2));
 expect(diagnostics.document.width).toBeLessThanOrEqual(diagnostics.viewport.width+1);
 if(fixture.kind==='ring'){
  for(const box of diagnostics.boxes.filter(b=>['.hud','.inventory-bar','.arena-preview','.move.left','.move.right'].includes(b.selector))){
   expect(box.x,box.selector).toBeGreaterThanOrEqual(-1);expect(box.right,box.selector).toBeLessThanOrEqual(diagnostics.viewport.width+1);expect(box.bottom,box.selector).toBeLessThanOrEqual(diagnostics.viewport.height+1);
  }
 }
 if(fixture.kind==='reward'){
  const cards=diagnostics.boxes.filter(b=>b.selector==='.offer-card');
  for(const card of cards){expect(card.x).toBeGreaterThanOrEqual(-1);expect(card.right).toBeLessThanOrEqual(diagnostics.viewport.width+1);expect(card.height).toBeGreaterThan(150)}
  if(cards.length===2){expect(Math.abs(cards[0].y-cards[1].y)).toBeLessThanOrEqual(2);expect(Math.abs(cards[0].height-cards[1].height)).toBeLessThanOrEqual(3);}
  const inventory=diagnostics.boxes.find(b=>b.selector==='.scene-inventory');
  expect(inventory).toBeDefined();expect(inventory!.bottom).toBeLessThanOrEqual(diagnostics.viewport.height+1);
  const chosen=legal(state).find(c=>c.action==='reward-choose');expect(chosen).toBeDefined();
 }
 expect(errors).toEqual([]);
 expect(await page.evaluate(rules=>JSON.parse(localStorage.getItem('mordrix-save-v'+rules)!),state.rules)).toEqual(JSON.parse(JSON.stringify(state)));
});
