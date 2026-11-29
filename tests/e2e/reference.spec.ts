import {test,expect} from '@playwright/test';
import {start,simulate,policy,transition,legal} from '../../packages/engine/index.ts';
test('reference profile is playable and persists separate seeded saves',async({page})=>{
 const initial=start(42,17),legacy=start(42,16);
 await page.addInitScript(({initial,legacy})=>{if(!localStorage.getItem('mordrix-save-v17'))localStorage.setItem('mordrix-save-v17',initial);if(!localStorage.getItem('mordrix-save-v16'))localStorage.setItem('mordrix-save-v16',legacy);},{initial:JSON.stringify(initial),legacy:JSON.stringify(legacy)});
 await page.goto('/?rules=17');
 await expect(page.getByText('REFERENCE RULES 17',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:/Settings/}).first().click();
 await page.getByLabel('Disable 3D').check();
 await page.getByRole('button',{name:'Close settings'}).click();
 const open=policy(initial),opened=transition(initial,open).state,choose=legal(opened).find(c=>c.action==='reward-choose')!;
 await page.getByRole('button',{name:/^Open reward/}).click();
 await page.getByRole('dialog',{name:'Stray Relic'}).locator('[data-offer]').click();
 await page.reload();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v17')!))).toEqual(JSON.parse(JSON.stringify(transition(opened,choose).state)));
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mordrix-save-v16')!))).toEqual(JSON.parse(JSON.stringify(legacy)));
});
test('fresh reference seed survives reload and five-stage victory shows summary',async({page})=>{
 await page.goto('/?rules=17');
 const first=await page.evaluate(()=>localStorage.getItem('mordrix-save-v17'));
 expect(first).toBeTruthy();
 await page.reload();
 expect(await page.evaluate(()=>localStorage.getItem('mordrix-save-v17'))).toBe(first);
 const terminal=Array.from({length:12},(_,i)=>simulate(i,17)).find(s=>s.status==='won')!;
 await page.evaluate(raw=>localStorage.setItem('mordrix-save-v17',raw),JSON.stringify(terminal));
 await page.reload();
 await expect(page.getByRole('heading',{name:'DAWN VICTORY'})).toBeVisible();
 await expect(page.getByText(/RUN SUMMARY/)).toBeVisible();
});
