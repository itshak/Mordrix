import {test,expect} from '@playwright/test';
import {start,policy,transition,restore,equipmentHealth} from '../../packages/engine/index.ts';
import {items} from '../../packages/content/index.ts';
import {lethalReward} from '../fixtures/lethal-reward.ts';
test('reward preview shows actual health, never raw health bonus',async({page})=>{
 const initial=start(42,16);const opened=transition(initial,policy(initial)).state;
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v16',raw)},JSON.stringify(opened));
 await page.goto('/?rules=16');
 const dialog=page.getByRole('dialog',{name:'Stray Relic'});await expect(dialog).toBeVisible();
 const offer=opened.reward!.offers[0],item=items.find(i=>i.id===offer.item)!;
 const h=equipmentHealth(opened,item);
 const comparison=dialog.locator('[data-health-comparison="'+item.id+'"]');
 if(h.delta===0){await expect(comparison).toHaveCount(0);await expect(dialog.locator('.relic-heading + p')).toContainText('Health '+opened.hp+' / '+opened.maxHp)}else{await expect(comparison).toContainText('Current HP '+opened.hp+' / '+opened.maxHp);await expect(comparison).toContainText('After equipping '+h.hp+' / '+h.maxHp)}
 await expect(comparison.locator('.lethal-warning')).toHaveCount(0);
 await dialog.locator('[data-offer]').click();await expect(dialog).toHaveCount(0);
});
test('lethal equipment is explicitly warned, can be accepted and cannot trap the reward window',async({page})=>{
 const {state,command}=lethalReward();const expected=transition(state,command).state;
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v16'))localStorage.setItem('mordrix-save-v16',raw)},JSON.stringify(restore(JSON.stringify(state))));
 await page.goto('/?rules=16');
 const dialog=page.locator('dialog');await expect(dialog).toBeVisible();
 const offer=dialog.locator('[data-offer="'+command.offer+'"]');
 await expect(offer).toBeEnabled();await expect(offer).toContainText('Current HP 2 / 16');
 await expect(offer).toContainText('After equipping 0 / 13');await expect(offer).toContainText('FATAL');
 await offer.click();await expect(dialog).toHaveCount(0);
 await expect(page.locator('.health-stat strong')).toContainText('0 / 13');
 await expect(page.getByRole('heading',{name:'YOU FELL',exact:true}).first()).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v16')!))).toEqual(JSON.parse(JSON.stringify(expected)));
 await page.reload();await expect(page.locator('dialog')).toHaveCount(0);
 await expect(page.locator('.health-stat strong')).toContainText('0 / 13');
 await expect(page.getByRole('heading',{name:'YOU FELL',exact:true}).first()).toBeVisible();
});
