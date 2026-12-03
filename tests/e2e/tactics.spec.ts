import {test,expect} from '@playwright/test';
import {start,transition,legal,policy,label,dungeonPolicy,type State} from '../../packages/engine/index.ts';
import {phaseShielded} from '../../packages/engine/encounters.ts';
const initial=start(1,20);
test('latest tactical rules default, explicit historical save, read-only enemy inspection',async({page})=>{
 const old=start(42,19);
 await page.addInitScript(({current,old})=>{if(!localStorage.getItem('mordrix-save-v20'))localStorage.setItem('mordrix-save-v20',current);if(!localStorage.getItem('mordrix-save-v19'))localStorage.setItem('mordrix-save-v19',old);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},{current:JSON.stringify(initial),old:JSON.stringify(old)});
 await page.goto('/?rules=20');
 await expect(page.getByText('TACTICAL RULES 20',{exact:true})).toBeVisible();
 const idx=initial.ring.findIndex(c=>c.breed==='bead');
 await page.locator('.ringlist button').nth(idx).click();
 await page.getByRole('button',{name:'Inspect card',exact:true}).click();
 const dialog=page.locator('.inspect-scene');await expect(dialog).toBeVisible();
 await expect(dialog.locator('.inspect-portrait img')).toHaveAttribute('src',/breeds\/bead\.webp/);
 await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(initial)));
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v19')!))).toEqual(JSON.parse(JSON.stringify(old)));
});
for(const reduced of [false,true])test('reward entrance motion is optional and transaction remains immediate: reduced='+reduced,async({page})=>{
 const opened=transition(initial,policy(initial)).state;
 await page.addInitScript(({raw,reduced})=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced}))},{raw:JSON.stringify(opened),reduced});
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
 await page.goto('/?rules=20');
 const dialog=page.locator('.reward-scene');await expect(dialog).toBeVisible();
 const pair=dialog.locator('.reward-pair').first();
 expect(await pair.evaluate(el=>getComputedStyle(el).animationName)).toBe(reduced?'none':'reveal-relic');
 const choose=legal(opened).find(c=>c.action==='reward-choose')!;
 await dialog.locator('[data-offer="'+choose.offer+'"]').click();await expect(dialog).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(transition(opened,choose).state)));
});

for(const reduced of [false,true])test('real explosion outcome effect settles without changing gameplay: reduced='+reduced,async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL diagnostic workload');
 test.setTimeout(60000);
 let state=initial;for(let i=0;i<2;i++)state=transition(state,policy(state)).state;
 const cmd=legal(state).find(c=>c.action==='attack'&&state.ring.find(x=>x.id===c.id)?.breed==='bead')!;
 expect(cmd).toBeDefined();
 const expected=transition(state,cmd);expect(expected.outcomes.some(e=>e.type==='damage'&&e.kind==='explosion')).toBe(true);
 await page.addInitScript(({raw,reduced})=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced}))},{raw:JSON.stringify(state),reduced});
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
 await page.goto('/?rules=20&renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');
 await expect(canvas).toHaveAttribute('data-artwork-count',String(state.ring.length),{timeout:30000});
 await page.getByRole('button',{name:'Show detailed action controls'}).click();
 const list=page.locator('.encounter-list');if(await list.getAttribute('open')===null)await list.locator('summary').click();
 await list.locator('.ringlist button').nth(state.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.getByRole('button',{name:/^Attack /i}).click();
 await expect(canvas).toHaveAttribute('data-rendered-turn',String(expected.state.turn),{timeout:30000});
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(expected.state)));
 if(!reduced)await expect.poll(async()=>Number(await canvas.getAttribute('data-peak-effects')),{timeout:10000}).toBeGreaterThan(0);
 else await expect(canvas).toHaveAttribute('data-peak-effects','0');
 await expect(canvas).toHaveAttribute('data-active-effects','0',{timeout:10000});
 await expect(page.locator('canvas')).toHaveCount(1);
});

test('tactical HUD remains within viewport with separate mobile controls and one visible location',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Visual layout check');
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(initial));
 await page.goto('/?rules=20&renderDiagnostics=1');
 await expect(page.locator('canvas')).toBeVisible();
 await expect(page.locator('.arena-preview')).toBeVisible();
 const geometry=await page.evaluate(()=>{const box=(s:string)=>{const r=document.querySelector(s)!.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
 return {viewport:{width:innerWidth,height:innerHeight},header:box('.arena-hint'),duplicate:box('.ring-meta'),controls:box('.arena-preview'),left:box('.move.left'),right:box('.move.right'),inventory:box('.inventory-bar'),health:box('.health-stat'),status:box('.status-stat')}});
 expect(geometry.duplicate.width).toBeLessThanOrEqual(1);
 expect(geometry.inventory.bottom).toBeLessThanOrEqual(geometry.viewport.height+1);
 expect(geometry.controls.x).toBeGreaterThanOrEqual(0);
 expect(geometry.controls.right).toBeLessThanOrEqual(geometry.viewport.width+1);
 if(geometry.viewport.width<=760){expect(geometry.left.right).toBeLessThanOrEqual(geometry.controls.x+1);expect(geometry.right.x).toBeGreaterThanOrEqual(geometry.controls.right-1);expect(geometry.health.height).toBeGreaterThanOrEqual(34);expect(geometry.status.height).toBeLessThanOrEqual(30);expect(geometry.health.y-geometry.status.bottom).toBeLessThanOrEqual(12);}
 await page.screenshot({path:info.outputPath('tactical-hud.png')});
});

test('actual ranged action plays the distinct tactical cue only after input',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Web Audio instrumentation');
 let state=initial;for(let i=0;i<56;i++)state=transition(state,dungeonPolicy(state)).state;
 const cmd=legal(state).find(c=>c.id==='v3-9'&&c.action==='pass')!;
 expect(cmd).toBeDefined();const expected=transition(state,cmd);
 expect(expected.outcomes.some(e=>e.type==='damage'&&e.kind==='ranged'&&e.hpAfter<e.hpBefore)).toBe(true);
 await page.addInitScript(raw=>{
  localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}));localStorage.setItem('mordrix-audio-v1',JSON.stringify({effects:true,ambience:false,effectsVolume:.65,ambienceVolume:.28}));
  const durations:number[]=[];(window as unknown as {durations:number[]}).durations=durations;const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args:Parameters<typeof start>){start.apply(this,args);durations.push(this.buffer?.duration??0)};
 },JSON.stringify(state));
 await page.goto('/?rules=20');
 const durations=()=>page.evaluate(()=>(window as unknown as {durations:number[]}).durations);
 expect(await durations()).toEqual([]);
 await page.locator('.ringlist button').nth(state.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.locator('.detail button').filter({hasText:/^Pass/i}).first().click();
 await expect.poll(async()=>(await durations()).some(d=>Math.abs(d-.28)<.005)).toBe(true);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(expected.state)));
});

test.describe('special interaction paintings',()=>{
 test.use({serviceWorkers:'block'});
 test('large healing flask uses its own illustration and safe fallback',async({page})=>{
  const state=start(1,20),idx=state.ring.findIndex(c=>c.kind==='heal'&&c.potionSize===10);
  expect(idx).toBeGreaterThanOrEqual(0);
  await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(state));
  const inspect=async()=>{await page.locator('.ringlist button').nth(idx).click();await page.getByRole('button',{name:'Inspect card',exact:true}).click()};
  await page.goto('/?rules=20');await inspect();
  await expect(page.locator('.inspect-portrait img')).toHaveAttribute('src',/painted\/specials\/large-heal\.webp/);
  await page.keyboard.press('Escape');
  await page.route('**/art/painted/specials/large-heal.webp',r=>r.abort());
  await page.reload();await inspect();
  await expect(page.locator('.inspect-portrait img')).toHaveAttribute('src',/painted\/encounters\/heal\.webp/);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(state)));
 });
 test('3D ring requests the real special painting',async({page},info)=>{
  test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL profile');
  await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(initial));
  const loaded=page.waitForResponse(r=>r.url().endsWith('/art/painted/specials/large-heal.webp')&&r.ok(),{timeout:30000});
  await page.goto('/?rules=20&renderDiagnostics=1');await loaded;
  await expect(page.locator('canvas[data-renderer="three-webgl"]')).toHaveAttribute('data-artwork-count',String(initial.ring.length),{timeout:30000});
 });
});

test.describe('painted side-route gates',()=>{
 test.use({serviceWorkers:'block'});
 test('pilgrim gate uses unique art and correct description with family fallback',async({page})=>{
  const idx=initial.ring.findIndex(c=>c.kind==='exit'&&c.ref==='pilgrim');
  expect(idx).toBeGreaterThanOrEqual(0);
  await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(initial));
  const inspect=async()=>{await page.locator('.ringlist button').nth(idx).click();await page.getByRole('button',{name:'Inspect card',exact:true}).click()};
  await page.goto('/?rules=20');await inspect();
  const dialog=page.locator('.inspect-scene');
  await expect(dialog.locator('.inspect-portrait img')).toHaveAttribute('src',/painted\/specials\/gate-pilgrim\.webp/);
  await expect(dialog).toContainText('neutral blessing');
  await page.keyboard.press('Escape');
  await page.route('**/art/painted/specials/gate-pilgrim.webp',r=>r.abort());
  await page.reload();await inspect();
  await expect(dialog.locator('.inspect-portrait img')).toHaveAttribute('src',/painted\/encounters\/exit\.webp/);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(initial)));
 });
 test('3D ring loads the route-specific gate painting',async({page},info)=>{
  test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL profile');
  await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(initial));
  const loaded=page.waitForResponse(r=>r.url().endsWith('/art/painted/specials/gate-pilgrim.webp')&&r.ok(),{timeout:30000});
  await page.goto('/?rules=20&renderDiagnostics=1');await loaded;
  await expect(page.locator('canvas[data-renderer="three-webgl"]')).toHaveAttribute('data-artwork-count',String(initial.ring.length),{timeout:30000});
 });
});

for(const ending of ['dawn','dusk'] as const)test('actual finale has distinct arena theme: '+ending,async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL diagnostic workload');
 let state=start(3668339987,20);
 for(let i=0;i<600&&state.status==='playing'&&state.campaign?.visit.type!==ending;i++)state=transition(state,dungeonPolicy(state,false,ending)).state;
 expect(state.campaign?.visit.type).toBe(ending);
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(state));
 await page.goto('/?rules=20&renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');
 await expect(canvas).toHaveAttribute('data-scene-theme',ending);
 await expect(canvas).toHaveAttribute('data-finale-architecture',ending);
 await expect(canvas).toHaveAttribute('data-environment-ready','true',{timeout:30000});
 await expect(canvas).toHaveAttribute('data-artwork-count',String(state.ring.length),{timeout:30000});
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(state)));
 await page.screenshot({path:info.outputPath(ending+'-arena.png')});
});

for(const reduced of [false,true])test('Oracle phase animation and exact marked positions: reduced='+reduced,async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL diagnostic workload');
 let state=start(3816266512,20);
 for(let i=0;i<386;i++)state=transition(state,dungeonPolicy(state,false,'dusk')).state;
 const cmd=dungeonPolicy(state,false,'dusk'),expected=transition(state,cmd);
 const boss=expected.state.ring.find(c=>c.ref==='dusk-oracle')!;
 expect(boss.bossCharge).toBe(2);
 await page.addInitScript(({raw,reduced})=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced}))},{raw:JSON.stringify(state),reduced});
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
 await page.goto('/?rules=20&renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');
 await expect(canvas).toHaveAttribute('data-artwork-count',String(state.ring.length),{timeout:30000});
 await page.getByRole('button',{name:'Show detailed action controls'}).click();
 const list=page.locator('.encounter-list');if(await list.getAttribute('open')===null)await list.locator('summary').click();
 await list.locator('.ringlist button').nth(state.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.getByRole('button',{name:/^Attack /i}).click();
 await expect(canvas).toHaveAttribute('data-rendered-turn',String(expected.state.turn),{timeout:30000});
 await expect(list.locator('.ringlist button').filter({hasText:'Oracle marked · 2 turns'})).toHaveCount(boss.bossMarks!.length);
 if(!reduced)await expect.poll(async()=>Number(await canvas.getAttribute('data-peak-oracle-effects'))).toBe(1);
 else await expect(canvas).toHaveAttribute('data-peak-oracle-effects','0');
 await expect(canvas).toHaveAttribute('data-active-effects','0',{timeout:10000});
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(expected.state)));
});

for(const [kind,step] of [['heal',5],['critical',46],['guard',181],['summon',126]] as const)test('resolved '+kind+' motion is finite and nonblocking',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL motion workload');
 let state=start(1,20);for(let i=0;i<step;i++)state=transition(state,dungeonPolicy(state)).state;
 const cmd=dungeonPolicy(state),expected=transition(state,cmd);
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:false}))},JSON.stringify(state));
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('/?rules=20&renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');
 await expect(canvas).toHaveAttribute('data-artwork-count',String(state.ring.length),{timeout:30000});
 await page.getByRole('button',{name:'Show detailed action controls'}).click();
 const list=page.locator('.encounter-list');if(await list.getAttribute('open')===null)await list.locator('summary').click();
 await list.locator('.ringlist button').nth(state.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.locator('.detail button').filter({hasText:cmd.action==='attack'?/^Attack/i:/^Take/i}).first().click();
 await expect(canvas).toHaveAttribute('data-rendered-turn',String(expected.state.turn),{timeout:30000});
 await expect.poll(async()=>(await canvas.getAttribute('data-seen-effects'))?.split(' ').includes(kind)).toBe(true);
 await expect(canvas).toHaveAttribute('data-active-effects','0',{timeout:10000});
 const count=async()=>Number(await canvas.getAttribute('data-render-frames')??0);
 await expect.poll(async()=>{const before=await count();await page.waitForTimeout(1100);return (await count())-before},{timeout:15000}).toBe(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(expected.state)));
});

for(const reduced of [false,true])test('room arrival does not delay legal actions: reduced='+reduced,async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Room transition workload');
 let state=start(1,20);for(let i=0;i<19;i++)state=transition(state,dungeonPolicy(state)).state;
 const cmd=dungeonPolicy(state),expected=transition(state,cmd);
 expect(cmd.action).toBe('exit');
 await page.addInitScript(({raw,reduced})=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced}))},{raw:JSON.stringify(state),reduced});
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
 await page.goto('/?rules=20');
 await page.getByRole('button',{name:'Show detailed action controls'}).click();
 const list=page.locator('.encounter-list');if(await list.getAttribute('open')===null)await list.locator('summary').click();
 await list.locator('.ringlist button').nth(state.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.locator('.detail button').filter({hasText:/^Exit/i}).first().click();
 const arrival=page.locator('.room-arrival');
 expect(await arrival.evaluate(el=>getComputedStyle(el).pointerEvents)).toBe('none');
 if(reduced)await expect(arrival).toBeHidden();
 else expect(await arrival.evaluate(el=>getComputedStyle(el).animationName)).toBe('room-arrival');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(expected.state)));
});

for(const [kind,step,reduced] of [['lunge',4,false],['advance',12,false],['arm',80,false],['blink',147,false],['fire',240,false],['arm',80,true]] as const)test('enemy acting: '+kind+' reduced='+reduced,async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Actual 3D actor motion workload');
 let state=start(1,20);for(let i=0;i<step;i++)state=transition(state,dungeonPolicy(state)).state;
 const cmd=dungeonPolicy(state),expected=transition(state,cmd);
 await page.addInitScript(({raw,reduced})=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced}))},{raw:JSON.stringify(state),reduced});
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
 await page.goto('/?rules=20&renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');
 await expect(canvas).toHaveAttribute('data-artwork-count',String(state.ring.length),{timeout:30000});
 await page.getByRole('button',{name:'Show detailed action controls'}).click();
 const list=page.locator('.encounter-list');if(await list.getAttribute('open')===null)await list.locator('summary').click();
 await list.locator('.ringlist button').nth(state.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.locator('.detail button').filter({hasText:new RegExp('^'+cmd.action,'i')}).first().click();
 await expect(canvas).toHaveAttribute('data-rendered-turn',String(expected.state.turn),{timeout:30000});
 if(reduced)await expect(canvas).toHaveAttribute('data-seen-actors','');
 else await expect.poll(async()=>(await canvas.getAttribute('data-seen-actors'))?.split(' ').includes(kind)).toBe(true);
 await expect(canvas).toHaveAttribute('data-active-actors','0',{timeout:10000});
 await expect(canvas).toHaveAttribute('data-active-effects','0',{timeout:10000});
 await expect(canvas).toHaveAttribute('data-artwork-count',String(expected.state.ring.length),{timeout:30000});
 // The idle workload must not have the pointer over a moving card.
 const heading=await page.getByRole('heading',{name:'MORDRIX'}).boundingBox();
 if(heading)await page.mouse.move(heading.x+heading.width/2,heading.y+heading.height/2);
 const count=async()=>Number(await canvas.getAttribute('data-render-frames')??0);
 await expect.poll(async()=>{const before=await count();await page.waitForTimeout(1100);return (await count())-before},{timeout:15000}).toBe(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(expected.state)));
});

for(const reduced of [false,true])test('legendary discovery is immediately actionable: reduced='+reduced,async({page})=>{
 let s=start(1,20);for(let i=0;i<271;i++)s=transition(s,dungeonPolicy(s)).state;
 const opened=transition(s,dungeonPolicy(s)).state;expect(opened.reward?.rarity).toBe('legendary');
 await page.addInitScript(({raw,reduced})=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced}))},{raw:JSON.stringify(opened),reduced});
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
 await page.goto('/?rules=20');
 const dialog=page.locator('.reward-scene.discovery-legendary');await expect(dialog).toBeVisible();
 const halo=dialog.locator('.discovery-halo');expect(await halo.evaluate(el=>getComputedStyle(el).pointerEvents)).toBe('none');
 if(reduced)await expect(halo).toBeHidden();
 else expect(await halo.evaluate(el=>getComputedStyle(el).animationName)).toBe('discovery-light');
 const choose=legal(opened).find(c=>c.action==='reward-choose')!;
 expect(choose).toBeDefined();
 await dialog.locator('[data-offer="'+choose.offer+'"]').click();await expect(dialog).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(transition(opened,choose).state)));
});

test('regional ambience switches on a resolved exit and mute stops both loops',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Web Audio instrumentation');
 let s=start(1,20);for(let i=0;i<77;i++)s=transition(s,dungeonPolicy(s)).state;
 const cmd=dungeonPolicy(s),expected=transition(s,cmd);expect(cmd.action).toBe('exit');
 await page.addInitScript(raw=>{
  localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}));localStorage.setItem('mordrix-audio-v1',JSON.stringify({effects:false,ambience:false,effectsVolume:.65,ambienceVolume:.28}));
  const log:{starts:number[];stops:number}={starts:[],stops:0};
  (window as unknown as {ambientLog:typeof log}).ambientLog=log;
  const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.start=function(...args:Parameters<typeof start>){if(this.loop)log.starts.push(this.buffer?.getChannelData(0)[1234]??0);start.apply(this,args)};
  AudioBufferSourceNode.prototype.stop=function(...args:Parameters<typeof stop>){if(this.loop)log.stops++;stop.apply(this,args)};
 },JSON.stringify(s));
 await page.goto('/?rules=20');
 const log=()=>page.evaluate(()=>(window as unknown as {ambientLog:{starts:number[];stops:number}}).ambientLog);
 expect((await log()).starts).toEqual([]);
 await page.getByRole('button',{name:/Settings/}).click();
 const ambient=page.getByRole('checkbox',{name:'Ambient sound',exact:true});await ambient.check();
 await expect.poll(async()=>(await log()).starts.length).toBe(1);
 await page.getByRole('button',{name:'Close settings',exact:true}).click();
 await page.locator('.ringlist button').nth(s.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.locator('.detail button').filter({hasText:/^Exit/i}).first().click();
 await expect.poll(async()=>(await log()).starts.length).toBe(2);
 expect(new Set((await log()).starts).size).toBe(2);
 await expect.poll(async()=>(await log()).stops).toBeGreaterThanOrEqual(1);
 await page.getByRole('button',{name:/Settings/}).first().click();
 await ambient.uncheck();
 await expect.poll(async()=>(await log()).stops).toBeGreaterThanOrEqual(2);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(expected.state)));
});


test('visual-first HUD and persistent detailed labels preserve the run',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL visual interface');
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v20'))localStorage.setItem('mordrix-save-v20',raw);if(!localStorage.getItem('mordrix-display-v1'))localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(initial));
 await page.goto('/?rules=20');
 await expect(page.locator('main.visual-first')).toBeVisible();
 await expect(page.locator('.stat-token small').first()).toBeHidden();
 await expect(page.locator('.status-glyphs .visual-glyph')).toHaveCount(3);
 await page.getByRole('button',{name:/Settings/}).click();
 await page.getByRole('checkbox',{name:'Detailed visual labels'}).check();
 await page.getByRole('button',{name:'Close settings'}).click();
 await expect(page.locator('main.visual-first')).toHaveCount(0);
 await expect(page.locator('.arena-hint')).toContainText('DEPTH');
 await page.reload();await expect(page.locator('main.visual-first')).toHaveCount(0);
 await page.getByRole('button',{name:/Settings/}).click();
 await page.getByRole('checkbox',{name:'Detailed visual labels'}).uncheck();
 await page.getByRole('button',{name:'Close settings'}).click();
 await expect(page.locator('main.visual-first')).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(initial)));
});

test('visual relic inspection is independent of purchase and accessible for unavailable offers',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Visual interface');
 let state=start(1,20);for(let i=0;i<272;i++)state=transition(state,dungeonPolicy(state)).state;
 expect(state.reward?.rarity).toBe('legendary');
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(state));
 await page.goto('/?rules=20');
 const dialog=page.locator('.visual-first-reward');await expect(dialog).toBeVisible();
 await expect(dialog.getByRole('button',{name:'Buy Eclipse Lamp',exact:true})).toBeDisabled();
 await dialog.getByRole('button',{name:'Inspect Eclipse Lamp',exact:true}).click();
 const inspection=page.getByRole('dialog',{name:'Details for Eclipse Lamp'});await expect(inspection).toBeVisible();
 await inspection.getByRole('button',{name:'Close relic details'}).click();await expect(inspection).toHaveCount(0);
 await dialog.getByRole('button',{name:'Inspect Spore Weave',exact:true}).click();
 const spore=page.getByRole('dialog',{name:'Details for Spore Weave'});await expect(spore).toContainText('poison both adjacent hostiles by 2');
 await page.keyboard.press('Escape');await expect(spore).toHaveCount(0);
 await expect(dialog).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(state)));
 const command=legal(state).find(c=>c.action==='reward-choose')!;
 await dialog.locator('[data-offer="'+command.offer+'"]').click();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(transition(state,command).state)));
});

test('visual ending keeps full statistics on demand',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Visual interface');
 let state=start(1,20);for(let i=0;i<1000&&state.status==='playing';i++)state=transition(state,dungeonPolicy(state)).state;
 expect(state.status).toBe('won');
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v20',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(state));
 await page.goto('/?rules=20');
 await expect(page.locator('.visual-first-summary')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Run statistics'})).toBeHidden();
 await expect(page.locator('.summary-equipment .summary-slot')).toHaveCount(15);
 await page.locator('.summary-more>summary').click();
 await expect(page.getByRole('heading',{name:'Run statistics'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Final characteristics'})).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v20')!))).toEqual(JSON.parse(JSON.stringify(state)));
});


for(const reduced of [false,true])test('rules 22 real chain explosion and collateral death choreography: reduced='+reduced,async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL diagnostic workload');
 let state=start(2,22);for(let i=0;i<42;i++)state=transition(state,dungeonPolicy(state)).state;
 const cmd=dungeonPolicy(state),expected=transition(state,cmd);
 expect(expected.outcomes.filter(e=>e.type==='death'&&e.target!=='player')).toHaveLength(3);
 await page.addInitScript(({raw,reduced})=>{localStorage.setItem('mordrix-save-v22',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced}))},{raw:JSON.stringify(state),reduced});
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
 await page.goto('/?rules=22&renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');
 await expect(canvas).toHaveAttribute('data-artwork-count',String(state.ring.length),{timeout:30000});
 // Record the actual DOM batch at insertion rather than racing the expiry
 // timer on a slow software WebGL frame or a busy CI worker.
 await page.evaluate(()=>{
  const history:string[][]=[];
  const observer=new MutationObserver(()=>{
   const positions=Array.from(document.querySelectorAll<HTMLElement>('.impact-number[data-kind=explosion]')).map(el=>el.style.left);
   if(positions.length)history.push(positions);
  });
  observer.observe(document.body,{childList:true,subtree:true});
  (window as any).__explosionLabels=history;
 });
 await page.getByRole('button',{name:'Move left',exact:true}).click();
 await expect.poll(async()=>page.evaluate(()=>((window as any).__explosionLabels as string[][]).some(p=>p.length===4&&new Set(p).size>2))).toBe(true);
 await expect(canvas).toHaveAttribute('data-rendered-turn',String(expected.state.turn),{timeout:30000});
 if(reduced)await expect(canvas).toHaveAttribute('data-peak-effects','0');
 else {await expect.poll(async()=>Number(await canvas.getAttribute('data-peak-effects'))).toBeGreaterThanOrEqual(6);await expect.poll(async()=>await canvas.getAttribute('data-seen-effects')).toContain('explosion');await expect.poll(async()=>await canvas.getAttribute('data-seen-effects')).toContain('defeat');await page.screenshot({path:info.outputPath('chain-explosion.png')});}
 await expect(canvas).toHaveAttribute('data-active-effects','0',{timeout:10000});
 await expect(canvas).toHaveAttribute('data-artwork-count',String(expected.state.ring.length),{timeout:30000});
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v22')!))).toEqual(JSON.parse(JSON.stringify(expected.state)));
});


for(const reduced of [false,true])test('rules 22 heavy hit feedback is bounded and optional: reduced='+reduced,async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL diagnostic workload');
 let state=start(3,22);for(let i=0;i<166;i++)state=transition(state,dungeonPolicy(state)).state;
 const cmd=dungeonPolicy(state),expected=transition(state,cmd);
 expect(expected.outcomes.reduce((n,e)=>n+(e.type==='damage'&&e.target==='player'?e.hpBefore-e.hpAfter:0),0)).toBe(7);
 expect(state.hp-expected.state.hp).toBe(6); // A simultaneous heal offsets one point.
 await page.addInitScript(({raw,reduced})=>{localStorage.setItem('mordrix-save-v22',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced}))},{raw:JSON.stringify(state),reduced});
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});await page.goto('/?rules=22&renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toHaveAttribute('data-artwork-count',String(state.ring.length),{timeout:30000});
 await page.getByRole('button',{name:'Move right',exact:true}).click();
 const pulse=page.locator('.player-hit-vignette.heavy');await expect(pulse).toHaveCount(reduced?0:1);
 await expect(page.locator('.impact-number[data-target=player][data-outcome=damage]').first()).toBeAttached();
 if(!reduced)await expect.poll(async()=>await pulse.evaluate(el=>getComputedStyle(el).opacity)).toBe('0');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v22')!))).toEqual(JSON.parse(JSON.stringify(expected.state)));
});


test('rules 23 default multi-hit combat persists and inspection shows the basic strike count',async({page})=>{
 let state=start(1,23);for(let i=0;i<8;i++)state=transition(state,dungeonPolicy(state)).state;
 const cmd=dungeonPolicy(state),expected=transition(state,cmd);
 expect(state.ring.find(c=>c.id===cmd.id)?.hp).toBe(9);
 expect(expected.state.ring.find(c=>c.id===cmd.id)?.hp).toBe(2);
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v23'))localStorage.setItem('mordrix-save-v23',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(state));
 await page.goto('/?rules=23');
 await expect(page.getByText('COMBAT RULES 23',{exact:true})).toBeVisible();
 await page.locator('.ringlist button').nth(state.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.getByRole('button',{name:'Inspect card',exact:true}).click();
 await expect(page.locator('[data-basic-strikes="2"]')).toBeVisible();
 await page.keyboard.press('Escape');
 await page.locator('.detail button').filter({hasText:/^attack/i}).first().click();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v23')!))).toEqual(JSON.parse(JSON.stringify(expected.state)));
 await page.reload();await expect(page.locator('.ringlist button').filter({hasText:'Grave Husk · 2 HP'})).toBeVisible();
});


test('rules 24 opening choice is free, shows contrasting weapons and no meaningless health deltas',async({page})=>{
 const state=start(1,24),opened=transition(state,{id:state.ring[0].id,action:'reward-open'}).state;
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v24'))localStorage.setItem('mordrix-save-v24',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(opened));
 await page.goto('/?rules=24');const dialog=page.locator('.reward-scene');
 await expect(dialog.getByRole('heading',{name:'Choose your weapon'})).toBeVisible();
 await expect(dialog.locator('[data-offer]')).toHaveCount(2);
 await expect(dialog.locator('.scene-reroll')).toHaveCount(0);
 await expect(dialog.locator('[data-health-comparison]')).toHaveCount(0);
 const chosen=legal(opened).find(c=>c.action==='reward-choose'&&['rust-hook','rapier'].includes(c.item!))!;
 await dialog.locator('[data-offer="'+chosen.offer+'"]').click();
 const expected=transition(opened,chosen).state;
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v24')!))).toEqual(JSON.parse(JSON.stringify(expected)));
 await page.reload();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v24')!))).toEqual(JSON.parse(JSON.stringify(expected)));
});
test('rules 24 compatible relic offer exposes the real partner without changing game state',async({page})=>{
 let state=start(1,24);for(let i=0;i<220;i++)state=transition(state,dungeonPolicy(state)).state;
 expect(state.reward?.offers.some(o=>o.item==='quiet-idol')).toBeTruthy();
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v24',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(state));
 await page.goto('/?rules=24');const dialog=page.locator('.reward-scene');
 await expect(dialog.locator('[data-synergy="quiet-idol"]')).toBeVisible();
 await dialog.getByRole('button',{name:'Inspect Quiet Idol',exact:true}).click();
 const details=page.locator('.relic-info-dialog');await expect(details.locator('.synergy-detail')).toHaveCount(1);await expect(details.locator('.synergy-detail')).toContainText('Tome of Embers');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v24')!))).toEqual(JSON.parse(JSON.stringify(state)));
});


test('rules 25 visible directional risk guides a real safe escape from the opening fuse',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL diagnostic workload');
 let s=start(1,25);s=transition(s,{id:s.ring[0].id,action:'reward-open'}).state;
 s=transition(s,legal(s).find(c=>c.action==='reward-choose')!).state;
 const moth=s.ring.find(c=>c.breed==='bead')!,husk=s.ring.find(c=>c.id==='v0-0')!;
 s=transition(s,legal(s).find(c=>c.action==='pass'&&c.id==='v0-4')!).state;
 const expected=transition(s,legal(s).find(c=>c.action==='pass'&&c.id==='v0-12')!).state;
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v25',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(s));
 await page.goto('/?rules=25&renderDiagnostics=1');
 const left=page.getByRole('button',{name:'Move left',exact:true}),right=page.getByRole('button',{name:'Move right',exact:true});
 await expect(left.locator('[data-risk=safe]')).toBeVisible();await expect(right.locator('[data-risk=harm]')).toHaveText('−5');
 await expect(right).toHaveAccessibleDescription('Possible HP loss: 5');
 await left.click();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v25')!))).toEqual(JSON.parse(JSON.stringify(expected)));
 expect(expected.hp).toBe(s.hp);expect(expected.ring.find(c=>c.id===husk.id)?.hp).toBe(4);expect(expected.ring.some(c=>c.id===moth.id)).toBeFalsy();
});


test('rules 26 optional gate explains its real reward and enters the advertised room',async({page})=>{
 let state=start(1,26);for(let i=0;i<93;i++)state=transition(state,dungeonPolicy(state,true)).state;
 const cmd=legal(state).find(c=>c.action==='exit'&&c.id==='v7-16')!;
 expect(cmd).toBeDefined();expect(state.ring.find(c=>c.id===cmd.id)?.ref).toBe('curse');
 const expected=transition(state,cmd).state;
 expect(expected.campaign?.visit.type).toBe('curse');
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v26',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(state));
 await page.goto('/?rules=26');
 await expect(page.getByText('ROUTE RULES 26',{exact:true})).toBeVisible();
 await page.locator('.ringlist button').nth(state.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.getByRole('button',{name:'Inspect card',exact:true}).click();
 await expect(page.locator('.inspect-scene')).toContainText('Buried offerings and hostiles');
 await expect(page.locator('.inspect-scene')).toContainText('Free cache; optional risky offerings');
 await page.keyboard.press('Escape');
 await page.locator('.detail button').filter({hasText:/^exit/i}).first().click();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v26')!))).toEqual(JSON.parse(JSON.stringify(expected)));
});

test('current boss entrance is decorative and never blocks the next action',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL diagnostic workload');
 let s=start(1,30);for(let i=0;i<381;i++)s=transition(s,dungeonPolicy(s,false,'dusk')).state;
 const cmd=dungeonPolicy(s,false,'dusk'),expected=transition(s,cmd).state;
 expect(expected.campaign?.visit.type).toBe('dusk');
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v30'))localStorage.setItem('mordrix-save-v30',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:false}))},JSON.stringify(s));
 await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/');
 await page.getByRole('button',{name:'Show detailed action controls'}).click();
 const list=page.locator('.encounter-list');if(await list.getAttribute('open')===null)await list.locator('summary').click();
 await list.locator('.ringlist button').nth(s.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.locator('.detail button').filter({hasText:/^exit/i}).first().click();
 const overlay=page.locator('.room-arrival-current.arrival-dusk');
 await expect(overlay).toBeAttached();await expect(overlay).toHaveAttribute('aria-hidden','true');
 expect(await overlay.evaluate(el=>getComputedStyle(el).pointerEvents)).toBe('none');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v30')!))).toEqual(JSON.parse(JSON.stringify(expected)));
 await page.getByRole('button',{name:'Hide detailed action controls'}).click();
 await expect(page.getByRole('button',{name:'Move left',exact:true})).toBeEnabled();
 await expect.poll(async()=>overlay.evaluate(el=>getComputedStyle(el).opacity)).toBe('0');
});

test('current pickup animates separately from defeat and preserves the actual heal',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL diagnostic workload');
 let s=start(1,30);for(let i=0;i<6;i++)s=transition(s,dungeonPolicy(s)).state;
 const cmd=dungeonPolicy(s),r=transition(s,cmd);expect(cmd.action).toBe('take');expect(r.state.hp-s.hp).toBe(5);
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v30',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:false}))},JSON.stringify(s));
 await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/?renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toHaveAttribute('data-artwork-count',String(s.ring.length),{timeout:30000});
 await page.getByRole('button',{name:'Show detailed action controls'}).click();
 const list=page.locator('.encounter-list');if(await list.getAttribute('open')===null)await list.locator('summary').click();
 await list.locator('.ringlist button').nth(s.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.locator('.detail button').filter({hasText:/^take/i}).first().click();
 await expect.poll(async()=>await canvas.getAttribute('data-seen-effects')).toContain('pickup');
 await expect(canvas).toHaveAttribute('data-active-effects','0',{timeout:10000});
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v30')!))).toEqual(JSON.parse(JSON.stringify(r.state)));
});
test('unchanged card faces do not rebuild textures during an ordinary move',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL diagnostic workload');
 let s=start(1,30);for(let i=0;i<15;i++)s=transition(s,dungeonPolicy(s)).state;
 const cmd=legal(s).find(c=>c.action==='pass'&&c.id==='v0-11')!,r=transition(s,cmd);
 expect(r.state.ring).toEqual(s.ring);
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v30',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(s));
 await page.goto('/?renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toHaveAttribute('data-artwork-count',String(s.ring.length),{timeout:30000});
 await expect(canvas).toHaveAttribute('data-texture-builds',/^[0-9]+$/);
 // The diagnostic samples at 250 ms; allow the last artwork-load sample to arrive.
 await page.waitForTimeout(400);
 const count=await canvas.getAttribute('data-texture-builds');
 await page.getByRole('button',{name:'Move left',exact:true}).click();
 await expect(canvas).toHaveAttribute('data-rendered-turn',String(r.state.turn));
 await page.waitForTimeout(400);
 expect(await canvas.getAttribute('data-texture-builds')).toBe(count);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v30')!))).toEqual(JSON.parse(JSON.stringify(r.state)));
});

for(const reduced of [false,true])test('current starter equips immediately with optional slot animation: reduced='+reduced,async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Desktop/mobile UI check');
 const s=start(1,30),opened=transition(s,{id:s.ring[0].id,action:'reward-open'}).state;
 const cmd=legal(opened).find(c=>c.action==='reward-choose')!,expected=transition(opened,cmd).state;
 await page.addInitScript(({raw,reduced})=>{localStorage.setItem('mordrix-save-v30',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced}))},{raw:JSON.stringify(opened),reduced});
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});await page.goto('/');
 const dialog=page.locator('.reward-scene');
 await page.evaluate(()=>{(window as any).__equipAnimation=false;document.addEventListener('animationstart',e=>{if(e.animationName==='equip-pulse')(window as any).__equipAnimation=true})});
 await dialog.locator('[data-offer="'+cmd.offer+'"]').click();
 const slot=page.getByRole('button',{name:/^Weapon:/});
 await expect(slot).toHaveClass(/filled/);
 if(!reduced)await expect.poll(async()=>page.evaluate(()=>(window as any).__equipAnimation)).toBe(true);
 await expect(slot.locator('.equip-pulse')).toHaveCount(0,{timeout:4000});
 if(reduced)expect(await page.evaluate(()=>(window as any).__equipAnimation)).toBe(false);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v30')!))).toEqual(JSON.parse(JSON.stringify(expected)));
});

test('current visible hound counterattack plays its unique sound after input',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'Web Audio instrumentation');
 let s=start(1,30);for(let i=0;i<20;i++)s=transition(s,dungeonPolicy(s,true)).state;
 const cmd=dungeonPolicy(s,true),r=transition(s,cmd);expect(cmd.action).toBe('attack');
 await page.addInitScript(raw=>{
  localStorage.setItem('mordrix-save-v30',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}));localStorage.setItem('mordrix-audio-v1',JSON.stringify({effects:true,ambience:false,effectsVolume:.65,ambienceVolume:.28}));
  const durations:number[]=[];(window as any).__houndDurations=durations;const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args:Parameters<typeof start>){start.apply(this,args);durations.push(this.buffer?.duration??0)};
 },JSON.stringify(s));
 await page.goto('/');
 expect(await page.evaluate(()=>(window as any).__houndDurations)).toEqual([]);
 await page.locator('.ringlist button').nth(s.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.locator('.detail button').filter({hasText:/^attack/i}).first().click();
 await expect.poll(async()=>page.evaluate(()=>((window as any).__houndDurations as number[]).some(d=>Math.abs(d-.39)<.005))).toBe(true);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v30')!))).toEqual(JSON.parse(JSON.stringify(r.state)));
});

for(const [kind,step] of [['parry',80],['critical',124]] as const)test('current '+kind+' flourish completes without changing the resolved action',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL motion workload');
 let s=start(1,30);for(let i=0;i<step;i++)s=transition(s,dungeonPolicy(s,true)).state;
 const cmd=dungeonPolicy(s,true),r=transition(s,cmd);expect(cmd.action).toBe('attack');
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v30',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:false}))},JSON.stringify(s));
 await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/?renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toHaveAttribute('data-artwork-count',String(s.ring.length),{timeout:30000});
 await page.getByRole('button',{name:'Show detailed action controls'}).click();
 const list=page.locator('.encounter-list');if(await list.getAttribute('open')===null)await list.locator('summary').click();
 await list.locator('.ringlist button').nth(s.ring.findIndex(c=>c.id===cmd.id)).click();
 await page.locator('.detail button').filter({hasText:/^attack/i}).first().click();
 await expect.poll(async()=>(await canvas.getAttribute('data-seen-effects'))?.split(' ').includes(kind)).toBe(true);
 await expect(canvas).toHaveAttribute('data-active-effects','0',{timeout:10000});
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v30')!))).toEqual(JSON.parse(JSON.stringify(r.state)));
});
