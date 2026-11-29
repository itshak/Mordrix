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
