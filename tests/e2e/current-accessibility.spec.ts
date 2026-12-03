import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {start} from '../../packages/engine/index.ts';
test('current opening and starter choice meet automated accessibility checks',async({page})=>{
 const s=start(1,30);
 await page.addInitScript(raw=>{localStorage.setItem('mordrix-save-v30',raw);localStorage.setItem('mordrix-display-v1',JSON.stringify({flat:true,large:true,reduced:true}))},JSON.stringify(s));
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'MORDRIX'})).toBeVisible();
 const audit=async()=>{const {violations}=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();return violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))};
 expect(await audit()).toEqual([]);
 await page.locator('.ringlist button').first().click();
 await page.getByRole('button',{name:/^Open reward/}).first().click();
 await expect(page.locator('.reward-scene')).toBeVisible();
 const inventory=page.getByRole('group',{name:'Current inventory',exact:true});
 await expect(inventory.getByRole('img')).toHaveCount(15);
 await expect(inventory.getByRole('img',{name:'Light: Ember Lantern',exact:true})).toBeVisible();
 await expect(inventory.getByRole('img',{name:/Weapon: Empty.*Replacement slot/})).toBeVisible();
 expect(await audit()).toEqual([]);
});
