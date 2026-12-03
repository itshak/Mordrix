import {test,expect} from '@playwright/test';
import {reachableReward} from '../fixtures/reward-run.ts';
import {transition,legal} from '../../packages/engine/index.ts';
test('v7 paid treasure persists across reload and stale choice cannot double-equip',async({page})=>{
 const {state,command}=reachableReward('treasure');
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v7'))localStorage.setItem('mordrix-save-v7',raw);localStorage.setItem('mordrix-save-v6','preserved-v6')},JSON.stringify(state));
 await page.goto('/?rules=7');
 await page.getByRole('button',{name:/Settings/}).first().click();
 await page.getByLabel('Disable 3D').check();await page.getByRole('button',{name:'Close settings'}).click();
 await page.getByRole('button',{name:/^[←→] Relic Cache$/}).first().click();
 await page.getByRole('button',{name:/^Open reward/}).click();
 const opened=transition(state,command).state;
 const dialog=page.getByRole('dialog',{name:'Relic Treasure'});
 await expect(dialog).toBeVisible();await expect(dialog.locator('[data-offer]')).toHaveCount(2);
 await expect(dialog).toContainText('4 souls paid to open');
 const ids=await dialog.locator('[data-offer]').evaluateAll(xs=>xs.map(x=>x.getAttribute('data-offer')));
 await dialog.getByRole('button',{name:'Return to ring'}).click();
 await page.getByRole('button',{name:'Resume reward'}).click();
 await expect(dialog).toBeVisible();
 await page.reload();await expect(dialog).toBeVisible();
 expect(await dialog.locator('[data-offer]').evaluateAll(xs=>xs.map(x=>x.getAttribute('data-offer')))).toEqual(ids);
 await dialog.getByRole('button',{name:'Reroll · 0 souls'}).click();
 await expect(dialog.getByRole('button',{name:'Reroll · 1 souls'})).toBeVisible();
 const rerolled=transition(opened,legal(opened).find(c=>c.action==='reward-reroll')!).state;
 const chosen=legal(rerolled).find(c=>c.action==='reward-choose')!;
 await dialog.locator('[data-offer="'+chosen.offer+'"]').evaluate((button:HTMLButtonElement)=>{button.click();button.click()});
 await expect(dialog).toHaveCount(0);
 await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN '+(state.turn+1));
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v7')!));
 expect(saved).toEqual(JSON.parse(JSON.stringify(transition(rerolled,chosen).state)));
 expect(await page.evaluate(()=>localStorage.getItem('mordrix-save-v6'))).toBe('preserved-v6');
});

test('v8 15-slot equipment HUD fits the viewport',async({page})=>{
 await page.goto('/?rules=8');
 await expect(page.getByText('V0.12 PREVIEW',{exact:true})).toBeVisible();
 const slots=page.locator('.expanded-inventory .artifact-slot');
 await expect(slots).toHaveCount(15);
 await expect(page.getByRole('button',{name:'Jar: Empty'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Gem: Empty'})).toBeVisible();
 for(const size of [{width:1440,height:900},{width:1024,height:768},{width:390,height:844},{width:844,height:390}]){
  await page.setViewportSize(size);
  const boxes=await slots.evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}}));
  for(const b of boxes){expect(b.left).toBeGreaterThanOrEqual(-1);expect(b.right).toBeLessThanOrEqual(size.width+1);expect(b.top).toBeGreaterThanOrEqual(-1);expect(b.bottom).toBeLessThanOrEqual(size.height+1)}
 }
});

import {reachableBuild} from '../fixtures/build-run.ts';
import {artifactActions,label} from '../../packages/engine/index.ts';
test('v9 permanent altar and spell target choices are accessible, cancellable and journaled',async({page})=>{
 const altar=reachableBuild('altar');
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v9'))localStorage.setItem('mordrix-save-v9',raw)},JSON.stringify(altar));
 await page.goto('/?rules=9');
 await expect(page.getByText('V0.13 PREVIEW',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:/Settings/}).first().click();
 await page.getByLabel('Disable 3D').check();await page.getByRole('button',{name:'Close settings'}).click();
 const choice=legal(altar).find(c=>c.action==='stat-choose'&&c.item==='attack')!;
 const altarCard=altar.ring.find(c=>c.id===choice.id)!;
 await page.getByRole('button',{name:new RegExp('^[←→] '+label(altarCard)+'$')}).first().click();
 await page.getByRole('button',{name:/^Choose attack/}).click();
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v9')!));
 expect(await saved()).toEqual(JSON.parse(JSON.stringify(transition(altar,choice).state)));
 const spell=reachableBuild('spell');
 await page.evaluate(raw=>localStorage.setItem('mordrix-save-v9',raw),JSON.stringify(spell));
 await page.reload();
 const book=page.getByRole('button',{name:/^Spellbook: Tome of Embers/});
 await book.click();const dialog=page.getByRole('dialog',{name:'Choose spell target'});
 await expect(dialog).toBeVisible();await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
 await expect(dialog).toHaveCount(0);expect(await saved()).toEqual(JSON.parse(JSON.stringify(spell)));
 await book.click();const cmd=artifactActions(spell).find(c=>c.action==='cast')!;
 await dialog.getByRole('button',{name:new RegExp('^Cast on '+label(spell.ring.find(c=>c.id===cmd.target)!))}).first().click();
 await expect(dialog).toHaveCount(0);expect(await saved()).toEqual(JSON.parse(JSON.stringify(transition(spell,cmd).state)));
 await expect(book).toContainText('Charge 0/3');
});

test('v10 stray relic opens without spending and keyboard cancellation restores focus',async({page},info)=>{
 const {start,policy}=await import('../../packages/engine/index.ts');
 const initial=start(42,10),open=policy(initial);
 await page.goto('/?rules=10');
 await expect(page.getByText('V0.14 PREVIEW',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:/Settings/}).first().click();
 await page.getByLabel('Disable 3D').check();await page.getByRole('button',{name:'Close settings'}).click();
 const action=page.getByRole('button',{name:/^Open reward/});
 await expect(action).toBeVisible();
 await action.focus();await page.keyboard.press('Enter');
 const dialog=page.getByRole('dialog',{name:'Stray Relic'});await expect(dialog).toBeVisible();
 await expect(dialog.locator('[data-offer]')).toHaveCount(1);
 await expect(dialog).toContainText('0 souls paid to open');await expect(dialog.getByRole('button',{name:/Reroll/})).toHaveCount(0);
 const opened=transition(initial,open).state;
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v10')!));
 expect(await saved()).toEqual(JSON.parse(JSON.stringify(opened)));
 await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);
 const resume=page.getByRole('button',{name:'Resume reward'});
 await expect(resume).toBeVisible();await expect(resume).toBeFocused();expect(await saved()).toEqual(JSON.parse(JSON.stringify(opened)));
 await resume.focus();await page.keyboard.press('Enter');await expect(dialog).toBeVisible();
 await dialog.getByRole('button',{name:'Return to ring'}).click();await expect(resume).toBeFocused();
 await resume.click();
 const choice=legal(opened).find(c=>c.action==='reward-choose')!;
 const offer=dialog.locator('[data-offer]');
 if(info.project.name==='mobile')await offer.tap();else{await offer.focus();await page.keyboard.press('Enter')}
 await expect(dialog).toHaveCount(0);await expect(page.locator('.ringlabel')).toHaveText('THE RING · TURN 1');
 expect(await saved()).toEqual(JSON.parse(JSON.stringify(transition(opened,choice).state)));
});
