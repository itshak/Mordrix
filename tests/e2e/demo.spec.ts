import {test,expect,type Page} from '@playwright/test';
import {isolatedOrigin} from './isolated-origin.ts';
async function openSettings(page:Page){const toggle=page.getByRole('button',{name:'Settings',exact:false}).filter({hasNotText:'Close'});if(await page.locator('#game-settings').count()===0)await toggle.first().click()}
import {items} from '../../packages/content/index.ts';
import AxeBuilder from '@axe-core/playwright';import {start,simulate,policy,transition,label} from '../../packages/engine/index.ts';
test('complete run, keyboard, reload and accessible controls',async({page})=>{await page.goto('/?rules=6');await expect(page.getByRole('heading',{name:'MORDRIX'})).toBeVisible();await openSettings(page);await page.getByLabel('Disable 3D').check();await openSettings(page);await page.getByLabel('Reduced motion').check();const win=Array.from({length:100},(_,i)=>simulate(i)).find(s=>s.status==='won')!;await openSettings(page);await page.getByLabel('Run seed').fill(String(win.seed));await openSettings(page);await page.getByRole('button',{name:'New run'}).click();await page.keyboard.press('ArrowRight');let s=start(win.seed);for(let i=0;i<win.turn;i++){const cmd=policy(s);const card=s.ring.find(c=>c.id===cmd.id)!;await page.getByRole('button',{name:new RegExp('^[←→] '+label(card)+'$')}).first().click();await page.getByRole('button',{name:new RegExp('^'+cmd.action+' '+(cmd.item?items.find(i=>i.id===cmd.item)!.name:'') ,'i')}).click();s=transition(s,cmd).state;if(i===2){await page.reload();await openSettings(page);await page.getByLabel('Disable 3D').check();await page.getByRole('button',{name:'Close settings'}).click();await expect(page.getByText('THE RING · TURN '+s.turn,{exact:true})).toBeVisible()}}await expect(page.getByRole('heading',{name:'VICTORY'})).toBeVisible();const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(result.violations).toEqual([])});
// A genuine origin outage avoids WebKit's broken setOffline navigation emulation
// (Playwright #42775). Keep the offline requirement on every browser.
test('offline and narrow layout',async({page})=>{
 const {origin,stop}=await isolatedOrigin();
 try{
  await page.goto(origin+'?rules=6');
  await expect(page.getByRole('heading',{name:'MORDRIX'})).toBeVisible();
  await openSettings(page);await page.getByLabel('Disable 3D').check();
  await openSettings(page);await page.getByRole('button',{name:'Close settings'}).click();
  await page.getByRole('button',{name:/^equip /i}).click();
  await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 1');
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  await stop();
  // Negative control: no reachable network origin; HTTP cache disabled by origin headers.
  await expect(fetch(origin,{cache:'no-store'})).rejects.toThrow();
  await page.reload();
  await expect(page.getByRole('heading',{name:'MORDRIX'})).toBeVisible();
  await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 1');
  await openSettings(page);await page.getByLabel('Disable 3D').check();
  await openSettings(page);await page.getByRole('button',{name:'Close settings'}).click();
  await page.getByRole('button',{name:/^attack /i}).click();
  await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 2');
  await page.reload();
  await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 2');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }finally{await stop()}
});


test('rule v6 save preserves legacy key and announces typed combat feedback',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('mordrix-save-v5','legacy-run-preserved'));
 await page.goto('/?rules=6');
 await expect(page.getByText('V0.10',{exact:true})).toBeAttached();
 await openSettings(page);await page.getByLabel('Reduced motion').check();
 await page.getByRole('button',{name:'Close settings'}).click();
 await page.getByRole('button',{name:'Show detailed action controls'}).click();
 let s=start(42),observed=false;
 for(let i=0;i<12&&s.status==='playing';i++){
  const cmd=policy(s),card=s.ring.find(c=>c.id===cmd.id)!;
  await page.getByRole('button',{name:new RegExp('^[←→] '+label(card)+'$')}).first().click();
  await page.getByRole('button',{name:new RegExp('^'+cmd.action+' '+(cmd.item?items.find(i=>i.id===cmd.item)!.name:'') ,'i')}).click();
  const r=transition(s,cmd);s=r.state;
  if(r.outcomes.some(e=>e.type==='damage')){
   await expect(page.locator('[data-outcome="damage"]').first()).toBeAttached();
   observed=true;break;
  }
 }
 expect(observed).toBe(true);
 expect(await page.evaluate(()=>localStorage.getItem('mordrix-save-v5'))).toBe('legacy-run-preserved');
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v6')!));expect(saved.rules).toBe(6);expect(saved.turn).toBe(s.turn);
});

test('rapid repeated input keeps stable target and independent reduced-motion outcomes',async({page})=>{
 await page.goto('/?rules=6');
 await openSettings(page);await page.getByLabel('Reduced motion').check();
 await openSettings(page);await page.getByRole('button',{name:'Close settings'}).click();
 await page.getByRole('button',{name:'Show detailed action controls'}).click();
 const seed=start(42),equip=policy(seed),afterEquip=transition(seed,equip).state;
 await page.getByRole('button',{name:/^equip /i}).click();
 const attack=policy(afterEquip);expect(attack.action).toBe('attack');
 const foe=afterEquip.ring.find(c=>c.id===attack.id)!;
 await page.getByRole('button',{name:new RegExp('^[←→] '+label(foe)+'$')}).first().click();
 // Two dispatches against the same stale, removed encounter must not retarget.
 await page.getByRole('button',{name:/^attack /i}).evaluate((button:HTMLButtonElement)=>{button.click();button.click()});
 await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 2');
 const afterAttack=transition(afterEquip,attack).state;
 const heal=policy(afterAttack);expect(heal.action).toBe('take');
 const flask=afterAttack.ring.find(c=>c.id===heal.id)!;
 await page.getByRole('button',{name:new RegExp('^[←→] '+label(flask)+'$')}).first().click();
 await page.getByRole('button',{name:/^take /i}).click();
 await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 3');
 const hit=page.locator('[data-outcome="damage"][data-target="'+attack.id+'"]');
 await expect(hit).toHaveCount(1);
 await expect(page.locator('[data-outcome="heal"][data-target="player"]')).toHaveCount(1);
 expect(await hit.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
 // Reduced-motion users can read at their own pace, even on slow hardware.
 await page.waitForTimeout(3000);
 await expect(hit).toHaveCount(1);
 await expect(page.locator('[data-outcome="heal"][data-turn="3"]')).toHaveCount(1);
 const afterHeal=transition(afterAttack,heal).state;
 const fourth=policy(afterHeal);expect(fourth.action).toBe('equip');
 await page.getByRole('button',{name:new RegExp('^[←→] '+label(afterHeal.ring.find(c=>c.id===fourth.id)!)+'$')}).first().click();
 await page.getByRole('button',{name:/^equip /i}).click();
 await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 4');
 await expect(hit).toHaveCount(0);
 await expect(page.locator('[data-outcome="heal"][data-turn="3"]')).toHaveCount(1);
});
