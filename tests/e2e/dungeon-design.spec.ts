import {test,expect} from '@playwright/test';
import {start,legal,transition,equipmentHealth} from '../../packages/engine/index.ts';
import {items} from '../../packages/content/index.ts';
test('dense dungeon loads all encounters and omits irrelevant equipment HP comparisons',async({page})=>{
 const s=start(42,18),weapon=s.ring[0],command=legal(s).find(c=>c.id===weapon.id&&c.action==='reward-open')!;
 const opened=transition(s,command).state,item=items.find(i=>i.id===opened.reward!.offers[0].item)!;
 expect(equipmentHealth(s,item).delta).toBe(0);
 await page.addInitScript(raw=>{if(!localStorage.getItem('mordrix-save-v18'))localStorage.setItem('mordrix-save-v18',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:false,reduced:true}))},JSON.stringify(s));
 await page.goto('/?rules=18');
 await expect(page.getByText('DUNGEON RULES 18',{exact:true})).toBeVisible();
 const cards=page.locator('.ringlist button');
 await expect(cards).toHaveCount(s.ring.length);
 for(let i=0;i<s.ring.length;i++){if(s.ring[i].kind==='enemy')await expect(cards.nth(i)).toContainText(' HP');else await expect(cards.nth(i)).not.toContainText(/\b\d+ HP\b/)}
 await page.locator('.neighbors button').nth(1).click();
 await page.getByRole('button',{name:/^Open reward/}).click();
 const dialog=page.getByRole('dialog',{name:'Stray Relic'});
 await expect(dialog).toBeVisible();await expect(dialog.locator('[data-health-comparison]')).toHaveCount(0);
 await expect(dialog.locator('.relic-heading + p')).toContainText('Health 16 / 16');
 await dialog.locator('[data-offer]').click();await expect(dialog).toHaveCount(0);
 const chosen=legal(opened).find(c=>c.action==='reward-choose')!;
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v18')!))).toEqual(JSON.parse(JSON.stringify(transition(opened,chosen).state)));
});
test('dense room renders its original creature and loot artwork in 3D',async({page},info)=>{
 test.skip(!['chromium','mobile'].includes(info.project.name),'WebGL artwork check; flat interaction covered separately');
 const s=start(42,18);
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v18',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:false,large:false,reduced:true}))},JSON.stringify(s));
 await page.goto('/?rules=18&renderDiagnostics=1');
 const canvas=page.locator('canvas[data-renderer="three-webgl"]');await expect(canvas).toBeVisible();
 await expect.poll(async()=>Number(await canvas.getAttribute('data-artwork-count')),{timeout:30000}).toBeGreaterThanOrEqual(s.ring.length);
});
