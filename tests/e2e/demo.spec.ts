import {test,expect,type Page} from '@playwright/test';
async function openSettings(page:Page){const toggle=page.getByRole('button',{name:'Settings',exact:false}).filter({hasNotText:'Close'});if(await page.locator('#game-settings').count()===0)await toggle.first().click()}
import {items} from '../../packages/content/index.ts';
import AxeBuilder from '@axe-core/playwright';import {start,simulate,policy,transition,label} from '../../packages/engine/index.ts';
test('complete run, keyboard, reload and accessible controls',async({page})=>{await page.goto('/');await expect(page.getByRole('heading',{name:'MORDRIX'})).toBeVisible();await openSettings(page);await page.getByLabel('Disable 3D').check();await openSettings(page);await page.getByLabel('Reduced motion').check();const win=Array.from({length:100},(_,i)=>simulate(i)).find(s=>s.status==='won')!;await openSettings(page);await page.getByLabel('Run seed').fill(String(win.seed));await openSettings(page);await page.getByRole('button',{name:'New run'}).click();await page.keyboard.press('ArrowRight');let s=start(win.seed);for(let i=0;i<win.turn;i++){const cmd=policy(s);const card=s.ring.find(c=>c.id===cmd.id)!;await page.getByRole('button',{name:new RegExp('^[←→] '+label(card)+'$')}).first().click();await page.getByRole('button',{name:new RegExp('^'+cmd.action+' '+(cmd.item?items.find(i=>i.id===cmd.item)!.name:'') ,'i')}).click();s=transition(s,cmd).state;if(i===2){await page.reload();await openSettings(page);await page.getByLabel('Disable 3D').check();await page.getByRole('button',{name:'Close settings'}).click();await expect(page.getByText('THE RING · TURN '+s.turn,{exact:true})).toBeVisible()}}await expect(page.getByRole('heading',{name:'VICTORY'})).toBeVisible();const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(result.violations).toEqual([])});
test('offline and narrow layout',async({page,context})=>{await page.goto('/');await openSettings(page);await page.getByLabel('Disable 3D').check();await page.evaluate(async()=>{await navigator.serviceWorker.ready});await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);await context.setOffline(true);await page.reload();await expect(page.getByRole('heading',{name:'MORDRIX'})).toBeVisible();await openSettings(page);await page.getByLabel('Disable 3D').check();await openSettings(page);await page.getByRole('button',{name:'New run'}).click();await expect(page.getByText('THE RING · TURN 0',{exact:true})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)});


test('rule v6 save preserves legacy key and announces typed combat feedback',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('mordrix-save-v5','legacy-run-preserved'));
 await page.goto('/');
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
